#!/usr/bin/env bash
set -euo pipefail

PACKAGE_DIR="$(cd "$(dirname "$0")" && pwd)"
SKILL_DIR="$HOME/.codex/skills/claude-lane-coding"

if [ "${1:-}" = "--help" ] || [ "${1:-}" = "-h" ]; then
  echo "Usage: ./install.sh"
  exit 0
elif [ -n "${1:-}" ]; then
  echo "Unknown option: $1"
  echo "Usage: ./install.sh"
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Missing prerequisite: node"
  echo "Install Node.js first: https://nodejs.org/"
  exit 1
fi

if [ ! -f "$PACKAGE_DIR/SKILL.md" ]; then
  echo "Error: SKILL.md not found. Run this installer from the claude-lane-coding package directory."
  exit 1
fi

if [ ! -f "$PACKAGE_DIR/scripts/ask-claude.mjs" ]; then
  echo "Error: scripts/ask-claude.mjs not found. Package is incomplete."
  exit 1
fi

rm -rf "$SKILL_DIR"
mkdir -p "$SKILL_DIR"
cp "$PACKAGE_DIR/SKILL.md" "$SKILL_DIR/SKILL.md"
cp -R "$PACKAGE_DIR/scripts" "$SKILL_DIR/scripts"

if [ -d "$PACKAGE_DIR/agents" ]; then
  cp -R "$PACKAGE_DIR/agents" "$SKILL_DIR/agents"
fi

node "$SKILL_DIR/scripts/ask-claude.mjs" --help >/dev/null

echo "Installed claude-lane-coding to $SKILL_DIR"

if ! command -v claude >/dev/null 2>&1; then
  echo "Note: Claude CLI was not found. Request-only mode works; --send requires Claude Code CLI."
fi

echo "Done. Restart Codex or open a new Codex session to load the skill."
