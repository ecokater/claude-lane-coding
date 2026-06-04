---
name: claude-lane-coding
description: Let Codex collaborate with Claude Code through a shared .agent-handoff folder, including request-only handoff by default and optional direct Claude CLI invocation with ask-claude.mjs --send when the user approves using Claude usage. Use when Codex needs Claude to design, review, verify, merge, resolve conflicts, or take a separate Claude implementation lane in a multi-agent workflow.
---

# claude-lane-coding

Use this skill from Codex when Claude should contribute design, review, verification, merge decisions, or a separate implementation lane. The shared contract is `.agent-handoff/`, so Codex and Claude do not need hidden shared chat context.

This is the Codex-side companion to `dual-lane-coding`.

This is not a manual-only handoff skill. By default, Codex writes a durable request file for Claude. When the user has approved consuming Claude usage and the local Claude CLI is available, Codex can call Claude directly with `ask-claude.mjs --send`.

## Execution Model

Codex does not have a native built-in "Claude tool". This skill gives Codex a command-line bridge:

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode design
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode review --send
```

On Windows:

```powershell
node "$env:USERPROFILE\.codex\skills\claude-lane-coding\scripts\ask-claude.mjs" --mode design
node "$env:USERPROFILE\.codex\skills\claude-lane-coding\scripts\ask-claude.mjs" --mode review --send
```

Use request-only mode first unless the user has explicitly allowed Claude invocation. If `--send` is approved and `claude -p` is available, Codex should treat Claude as callable and should not tell the user to manually ask Claude unless shell execution is unavailable, Claude CLI is missing, or Claude is limited.

## Core Rules

1. Treat `.agent-handoff/` as the source of truth.
2. Do not assume Codex can read Claude's quota or current session state.
3. Do not call Claude automatically unless the user has asked for it or a workflow explicitly requires it.
4. Default to writing a Claude request file; use `--send` only when it is acceptable to consume Claude usage.
5. Keep Codex-owned implementation separate from Claude-owned design/review/merge work.
6. If Claude is limited, unavailable, or errors, write `AGENT_HEALTH.json`, `LIMITS.md`, and a paused state.
7. Before claiming Claude cannot be called, run the helper with `--help` and check whether `claude -p` is available.
8. Prefer `ask-claude.mjs --send` over asking the user to manually ask Claude when the user has approved Claude usage and the CLI is available.

## Handoff Files

Read and update:

```text
.agent-handoff/
  00-task.md
  01-design.md
  02-claude-lane.md
  02-codex-lane.md
  03-implementation-log.md
  04-review.md
  05-integration-plan.md
  06-verification.md
  CLAUDE_REQUEST.md
  CLAUDE_RESPONSE.md
  AGENT_HEALTH.json
  LIMITS.md
  STATE
```

## Request Claude

Use the helper to prepare a request:

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode design
```

By default, this writes `.agent-handoff/CLAUDE_REQUEST.md`, sets `STATE=CLAUDE_REQUEST_READY`, and does not call Claude.

To call Claude Code non-interactively after user approval:

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode review --send
```

The helper uses:

```bash
claude -p "<prompt>"
```

It captures output and writes:

- `.agent-handoff/CLAUDE_RESPONSE.md`
- `.agent-handoff/AGENT_HEALTH.json`
- `.agent-handoff/LIMITS.md` when a limit-like error is detected
- `.agent-handoff/STATE` updates for limit/failure cases

When a user asks whether Codex can call Claude, answer: "Yes, if the user approves using Claude usage, shell execution is allowed, and `claude -p` is available. Codex calls Claude by running `ask-claude.mjs --send`; otherwise it writes `CLAUDE_REQUEST.md` and `STATE=CLAUDE_REQUEST_READY`."

## Modes

### design

Ask Claude to read the task and write:

- `.agent-handoff/01-design.md`
- `.agent-handoff/OWNER_MAP.md`
- `.agent-handoff/02-claude-lane.md`
- `.agent-handoff/02-codex-lane.md`
- `.agent-handoff/05-integration-plan.md`

Use when Codex needs Claude to plan before implementation.

### review

Ask Claude to review Codex or lane diffs and write:

- `.agent-handoff/04-review.md`
- `STATE=CODEX_REPAIR_READY`, `CLAUDE_VERIFY_READY`, or `DONE`

Use after Codex implements or repairs.

### merge

Ask Claude to run final integration logic, inspect `.agent-handoff/MERGE_PLAN.md`, resolve conflicts if needed, and verify after merge.

Use when `STATE=MERGE_REVIEW_READY` or `MERGE_CONFLICT_REVIEW`.

### verify

Ask Claude to perform final verification and decide whether `STATE=DONE` is justified.

### custom

Pass a custom prompt:

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode custom --prompt "Review only security risks" --send
```

## Limit Handling

If Claude invocation output contains limit-like text such as `usage limit`, `rate limit`, `limit reached`, `quota`, `429`, or `try again later`, treat Claude as temporarily unavailable.

The helper writes:

```text
STATE=PAUSED_LIMIT_CLAUDE
```

Codex should then:

1. Continue only Codex-owned lane work that does not depend on Claude.
2. Avoid merge/review decisions that require Claude.
3. Record the paused state in `.agent-handoff/CODEX_STATUS.md`.
4. Ask the user whether to wait, continue with Codex-only work, or manually review.

## When Not To Call Claude

Do not call Claude when:

- The request is purely Codex-owned implementation.
- Claude lane is already marked limited.
- The user has not approved consuming Claude usage for this step.
- The task requires secrets or credentials that should not be sent to another process.

Write `CLAUDE_REQUEST.md` instead and let the user decide.
