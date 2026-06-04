# claude-lane-coding
Claude Lane Coding 是一个面向 Codex 的 Claude Code 协作 companion skill。它让 Codex 可以通过共享的 .agent-handoff/ 目录请求 Claude 进行方案设计、代码审查、合并、验证，或承担独立实现分支。默认支持 request-only 文件交接，也支持可选的 Claude CLI 调用、limit/error 检测、AGENT_HEALTH 状态记录和 STATE 流程更新，让 Codex 能在没有隐藏共享上下文的情况下与 Claude 协作。
