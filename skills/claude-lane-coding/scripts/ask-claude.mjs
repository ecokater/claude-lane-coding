#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join, resolve } from "path";
import { spawnSync } from "child_process";

function parseArgs(argv) {
  const opts = {
    dir: process.cwd(),
    mode: "review",
    prompt: "",
    send: false,
    claudeCmd: process.env.CLAUDE_CMD || "claude",
    timeoutSec: Number(process.env.CLAUDE_LANE_TIMEOUT_SEC || 1200),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-d" || arg === "--dir") opts.dir = argv[++i];
    else if (arg === "--mode") opts.mode = argv[++i];
    else if (arg === "--prompt") opts.prompt = argv[++i];
    else if (arg === "--send") opts.send = true;
    else if (arg === "--claude-cmd") opts.claudeCmd = argv[++i];
    else if (arg === "--timeout") opts.timeoutSec = Number(argv[++i]);
    else if (arg === "-h" || arg === "--help") {
      console.log("Usage: ask-claude.mjs [--dir path] --mode design|review|merge|verify|custom [--prompt text] [--send] [--claude-cmd claude] [--timeout seconds]");
      process.exit(0);
    } else {
      console.error(`Unknown option: ${arg}`);
      process.exit(1);
    }
  }

  if (!["design", "review", "merge", "verify", "custom"].includes(opts.mode)) {
    console.error(`Invalid mode: ${opts.mode}`);
    process.exit(1);
  }
  if (!Number.isFinite(opts.timeoutSec) || opts.timeoutSec <= 0) {
    console.error(`Invalid timeout: ${opts.timeoutSec}`);
    process.exit(1);
  }
  return opts;
}

function readIfExists(path) {
  return existsSync(path) ? readFileSync(path, "utf8").trim() : "";
}

function writeHandoff(handoff, file, content) {
  mkdirSync(handoff, { recursive: true });
  writeFileSync(join(handoff, file), content, { encoding: "utf8", mode: 0o600 });
}

function classify({ exitCode, stdout, stderr }) {
  const text = `${stdout}\n${stderr}`.toLowerCase();
  if ([
    /usage limit/,
    /message limit/,
    /rate limit/,
    /limit reached/,
    /quota exceeded/,
    /\bquota\b/,
    /\b429\b/,
    /too many requests/,
    /insufficient_quota/,
    /resets? in/,
    /reset at/,
    /try again later/,
  ].some((re) => re.test(text))) return "LIMIT_ERROR";
  if (/context length|maximum context|context window/.test(text)) return "CONTEXT_ERROR";
  if (/timed out|timeout/.test(text)) return "TIMEOUT";
  return exitCode === 0 ? "OK" : "OTHER_ERROR";
}

function buildPrompt(mode, handoff, customPrompt) {
  const task = readIfExists(join(handoff, "00-task.md"));
  const design = readIfExists(join(handoff, "01-design.md"));
  const ownerMap = readIfExists(join(handoff, "OWNER_MAP.md"));
  const codexLane = readIfExists(join(handoff, "02-codex-lane.md"));
  const implLog = readIfExists(join(handoff, "03-implementation-log.md"));
  const review = readIfExists(join(handoff, "04-review.md"));
  const verification = readIfExists(join(handoff, "06-verification.md"));
  const state = readIfExists(join(handoff, "STATE"));

  if (mode === "custom") {
    return `${customPrompt}

Shared handoff folder: .agent-handoff/
Current STATE: ${state || "(missing)"}

Use .agent-handoff files as the source of truth.`;
  }

  const common = `You are Claude Code collaborating with Codex through .agent-handoff/.

Rules:
- Treat .agent-handoff as the source of truth.
- Write durable outputs back to .agent-handoff files.
- Do not overwrite Codex-owned work.
- If blocked, write .agent-handoff/BLOCKERS.md and update STATE.

Current STATE:
${state || "(missing)"}

Task:
${task || "(missing)"}
`;

  if (mode === "design") {
    return `${common}

Please produce the design and lane split.

Write or update:
- .agent-handoff/01-design.md
- .agent-handoff/OWNER_MAP.md
- .agent-handoff/02-claude-lane.md
- .agent-handoff/02-codex-lane.md
- .agent-handoff/05-integration-plan.md

End by setting STATE=HYBRID_IMPLEMENT_READY if implementation can be split, otherwise CODEX_IMPLEMENT_READY.`;
  }

  if (mode === "review") {
    return `${common}

Design:
${design || "(missing)"}

Owner map:
${ownerMap || "(missing)"}

Codex lane:
${codexLane || "(missing)"}

Implementation log:
${implLog || "(missing)"}

Verification:
${verification || "(missing)"}

Please review the current repository diff and handoff files.

Write .agent-handoff/04-review.md with BLOCKER/MAJOR/MINOR findings only.
Set STATE to CODEX_REPAIR_READY, CLAUDE_VERIFY_READY, DONE, or FAILED as appropriate.`;
  }

  if (mode === "merge") {
    return `${common}

Design:
${design || "(missing)"}

Owner map:
${ownerMap || "(missing)"}

Review:
${review || "(missing)"}

Please perform Claude-led integration.

Read .agent-handoff/MERGE_PLAN.md if present.
Run merge checks before applying merges.
If conflicts exist, write .agent-handoff/CONFLICTS.md and set STATE=MERGE_CONFLICT_REVIEW.
If merge succeeds, run verification and update .agent-handoff/06-verification.md.
Only set STATE=DONE after verification passes.`;
  }

  return `${common}

Design:
${design || "(missing)"}

Implementation log:
${implLog || "(missing)"}

Review:
${review || "(missing)"}

Verification so far:
${verification || "(missing)"}

Please verify the final state.
Run appropriate checks, update .agent-handoff/06-verification.md, and set STATE=DONE only if acceptance criteria are met.`;
}

function updateHealth(handoff, patch) {
  const path = join(handoff, "AGENT_HEALTH.json");
  let current = {};
  if (existsSync(path)) {
    try {
      current = JSON.parse(readFileSync(path, "utf8"));
    } catch {
      current = {};
    }
  }
  const next = {
    claude: {
      status: "unknown",
      last_error: null,
      updated_at: null,
      ...(current.claude || {}),
      ...patch,
    },
    codex: current.codex || { status: "unknown", last_error: null, updated_at: null },
  };
  writeHandoff(handoff, "AGENT_HEALTH.json", JSON.stringify(next, null, 2) + "\n");
}

const opts = parseArgs(process.argv.slice(2));
const root = resolve(opts.dir);
const handoff = join(root, ".agent-handoff");
mkdirSync(handoff, { recursive: true });

const prompt = buildPrompt(opts.mode, handoff, opts.prompt);
writeHandoff(handoff, "CLAUDE_REQUEST.md", `# Claude Request

Mode: ${opts.mode}

\`\`\`text
${prompt}
\`\`\`
`);

if (!opts.send) {
  writeHandoff(handoff, "STATE", "CLAUDE_REQUEST_READY\n");
  console.log(`Wrote ${join(handoff, "CLAUDE_REQUEST.md")}`);
  console.log(`Wrote ${join(handoff, "STATE")} = CLAUDE_REQUEST_READY`);
  console.log("Not sent. Re-run with --send to call Claude Code.");
  process.exit(0);
}

const result = spawnSync(opts.claudeCmd, [
  "-p",
  prompt,
  "--add-dir",
  root,
  "--permission-mode",
  "acceptEdits",
], {
  cwd: root,
  encoding: "utf8",
  timeout: opts.timeoutSec * 1000,
  shell: false,
});

const stdout = result.stdout || "";
const stderr = result.stderr || "";
const exitCode = result.status ?? (result.error ? 1 : 0);
const kind = result.error?.code === "ETIMEDOUT"
  ? "TIMEOUT"
  : classify({ exitCode, stdout, stderr });
const now = new Date().toISOString();

writeHandoff(handoff, "CLAUDE_RESPONSE.md", `# Claude Response

Mode: ${opts.mode}
Status: ${kind}
Exit code: ${exitCode}
Detected at: ${now}

## stdout

\`\`\`text
${stdout.trim()}
\`\`\`

## stderr

\`\`\`text
${stderr.trim()}
\`\`\`
`);

if (kind === "OK") {
  updateHealth(handoff, { status: "available", last_error: null, updated_at: now });
  console.log(stdout.trim());
  process.exit(0);
}

updateHealth(handoff, {
  status: kind === "LIMIT_ERROR" ? "limited" : "error",
  last_error: `${kind}: ${(stderr || stdout || result.error?.message || "").trim()}`.slice(0, 1000),
  updated_at: now,
});

if (kind === "LIMIT_ERROR") {
  writeHandoff(handoff, "LIMITS.md", `# Limits

Claude appears limited.

- Detected at: ${now}
- Mode: ${opts.mode}
- Exit code: ${exitCode}

\`\`\`text
${(stderr || stdout || "").trim()}
\`\`\`
`);
  writeHandoff(handoff, "STATE", "PAUSED_LIMIT_CLAUDE\n");
} else {
  writeHandoff(handoff, "STATE", "CLAUDE_REQUEST_FAILED\n");
}

console.error(stderr.trim() || stdout.trim() || result.error?.message || kind);
process.exit(exitCode === 0 ? 1 : exitCode);
