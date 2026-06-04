# Claude Lane Coding

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Codex](https://img.shields.io/badge/Codex-skill-0A7CFF)](skills/claude-lane-coding)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-optional%20CLI-black)](skills/claude-lane-coding)

**Claude Lane Coding** 是 Codex 侧 skill：**Codex 调用 Claude**。它让 Codex 可以通过共享的 `.agent-handoff/` 目录请求 Claude 进行方案设计、代码审查、合并、验证，或承担独立实现分支。

[English README](README.md)

> 配套关系：`claude-lane-coding` 用于 **Codex -> Claude**；配套仓库 [dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill) 用于 **Claude -> Codex**。

## 两个 Skill 的区别

| 仓库 | 安装位置 | 调用方向 | 用途 |
| --- | --- | --- | --- |
| [dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill) | Claude Code | Claude -> Codex | Claude 设计、拆分任务、调用 Codex、审查并合并 |
| [claude-lane-coding](https://github.com/ecokater/claude-lane-coding) | Codex | Codex -> Claude | Codex 请求 Claude 设计、审查、合并、验证，或承担 Claude lane |

这个仓库只包含 Codex 侧的 `claude-lane-coding` skill。

## 亮点

- Codex 可以生成持久化 Claude 请求文件 `CLAUDE_REQUEST.md`。
- 默认是 request-only 模式，不会误消耗 Claude 用量。
- 用户批准后，Codex 可以通过 `ask-claude.mjs --send` 直接调用 Claude。
- `.agent-handoff/` 记录任务、设计、文件归属、审查、验证、状态和健康信息。
- limit/error 检测会写入 `AGENT_HEALTH.json`、`LIMITS.md` 和 `STATE`。
- 可与 [dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill) 配套使用。

## Codex 能自动调用 Claude 吗？

可以，前提是用户批准消耗 Claude 用量、Codex 有 shell 执行权限，并且本机 `claude -p` 可用。

Codex 没有原生内置的 “Claude tool”。这个 skill 提供的是命令行桥接：

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode design
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode review --send
```

Windows：

```powershell
node "$env:USERPROFILE\.codex\skills\claude-lane-coding\scripts\ask-claude.mjs" --mode design
node "$env:USERPROFILE\.codex\skills\claude-lane-coding\scripts\ask-claude.mjs" --mode review --send
```

不带 `--send` 时，helper 会写入：

```text
.agent-handoff/CLAUDE_REQUEST.md
.agent-handoff/STATE = CLAUDE_REQUEST_READY
```

带 `--send` 时，它会调用：

```bash
claude -p "<prompt>"
```

## 模式

| 模式 | 用途 |
| --- | --- |
| `design` | 请求 Claude 输出设计、文件归属、lane split 和集成计划 |
| `review` | 请求 Claude 审查 Codex 工作，并更新 findings/state |
| `merge` | 请求 Claude 检查 merge plan、处理冲突并验证集成 |
| `verify` | 请求 Claude 做最终验证，判断是否可以 `DONE` |
| `custom` | 携带 `.agent-handoff/` 上下文发送自定义 Claude 请求 |

## 交接文件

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

## 仓库结构

```text
skills/
  claude-lane-coding/
    SKILL.md
    install.ps1
    install.sh
    agents/openai.yaml
    scripts/ask-claude.mjs
```

## 安装

### 从 Releases 下载安装

下载：

- `claude-lane-coding-install.zip`

解压后，在目录里运行安装脚本。

Windows：

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

macOS/Linux：

```bash
./install.sh
```

### 从源码安装

```bash
git clone https://github.com/ecokater/claude-lane-coding.git
cd claude-lane-coding/skills/claude-lane-coding
```

Windows：

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

macOS/Linux：

```bash
./install.sh
```

安装后请重启 Codex，让它重新扫描 skills。

## 环境要求

- Node.js
- 支持 skill 的 Codex
- Claude CLI 只有在使用 `--send` 时才需要

## 快速开始

在 Codex 里说：

```text
Use claude-lane-coding to request Claude design through .agent-handoff. Use request-only mode unless I explicitly approve --send.
```

用户批准后直接调用 Claude：

```bash
node "$HOME/.codex/skills/claude-lane-coding/scripts/ask-claude.mjs" --mode review --send
```

## 相关项目

- Claude 侧 companion skill：[dual-lane-coding.skill](https://github.com/ecokater/dual-lane-coding.skill)

## License

MIT
