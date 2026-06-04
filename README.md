# Claude Lane Coding

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Codex](https://img.shields.io/badge/Codex-skill-0A7CFF)](skills/claude-lane-coding)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-optional%20CLI-black)](skills/claude-lane-coding)

**Claude Lane Coding** is the Codex-side skill: **Codex calls Claude**. It lets Codex request Claude design, review, merge, verification, or a separate Claude implementation lane through a shared `.agent-handoff/` folder.

[中文说明](README.zh-CN.md)

> Pairing model: `claude-lane-coding` is for **Codex -> Claude**. The companion repository [dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill) is for **Claude -> Codex**.

## Two Skills, Two Directions

| Repository | Installed Into | Direction | Purpose |
| --- | --- | --- | --- |
| [dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill) | Claude Code | Claude -> Codex | Claude designs, splits lanes, calls Codex, reviews and merges |
| [claude-lane-coding](https://github.com/ecokater/claude-lane-coding) | Codex | Codex -> Claude | Codex requests Claude design, review, merge, verification, or a Claude lane |

This repository contains only the Codex-side `claude-lane-coding` skill.

## Highlights

- Codex can create durable Claude requests with `CLAUDE_REQUEST.md`.
- Request-only mode is the default, so Claude usage is not consumed accidentally.
- With user approval, Codex can call Claude directly using `ask-claude.mjs --send`.
- `.agent-handoff/` keeps task, design, owner map, review, verification, state, and health files.
- Limit/error detection writes `AGENT_HEALTH.json`, `LIMITS.md`, and `STATE`.
- Pairs cleanly with [dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill).

## Can Codex Call Claude?

Yes, when the user approves using Claude usage, shell execution is available, and `claude -p` works locally.

Codex does not have a native built-in "Claude tool". This skill provides a command-line bridge:

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode design
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode review --send
```

On Windows:

```powershell
node "$env:USERPROFILE\.codex\skills\claude-lane-coding\scripts\ask-claude.mjs" --mode design
node "$env:USERPROFILE\.codex\skills\claude-lane-coding\scripts\ask-claude.mjs" --mode review --send
```

Without `--send`, the helper writes:

```text
.agent-handoff/CLAUDE_REQUEST.md
.agent-handoff/STATE = CLAUDE_REQUEST_READY
```

With `--send`, it invokes:

```bash
claude -p "<prompt>"
```

## Modes

| Mode | Purpose |
| --- | --- |
| `design` | Ask Claude to produce design, owner map, lane split, and integration plan |
| `review` | Ask Claude to review Codex work and update findings/state |
| `merge` | Ask Claude to inspect merge plans, resolve conflicts, and verify integration |
| `verify` | Ask Claude to run final verification and decide whether `DONE` is justified |
| `custom` | Send a custom Claude request with `.agent-handoff/` context |

## Handoff Files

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

## Repository Layout

```text
skills/
  claude-lane-coding/
    SKILL.md
    install.ps1
    install.sh
    agents/openai.yaml
    scripts/ask-claude.mjs
```

## Install

### From Releases

Download:

- `claude-lane-coding-install.zip`

Unzip it and run the installer inside the package.

Windows:

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

macOS/Linux:

```bash
./install.sh
```

### From Source

```bash
git clone https://github.com/ecokater/claude-lane-coding.git
cd claude-lane-coding/skills/claude-lane-coding
```

Windows:

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

macOS/Linux:

```bash
./install.sh
```

Restart Codex after installation so it can rescan skills.

## Requirements

- Node.js
- Codex with skill support
- Claude CLI is optional unless you use `--send`

## Quick Start

From Codex, ask:

```text
Use claude-lane-coding to request Claude design through .agent-handoff. Use request-only mode unless I explicitly approve --send.
```

To directly call Claude after approval:

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode review --send
```

## Related Project

- Claude-side companion skill: [dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill)

## License

MIT
