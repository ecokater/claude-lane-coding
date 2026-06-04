#Requires -Version 5.1
<#
.SYNOPSIS
    Install claude-lane-coding for Codex on Windows.
#>
param(
    [switch]$Help
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$PackageDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$SkillDir = Join-Path $env:USERPROFILE ".codex\skills\claude-lane-coding"

function Show-Usage {
    Write-Host "Usage: powershell -ExecutionPolicy Bypass -File install.ps1"
}

if ($Help) {
    Show-Usage
    exit 0
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Missing prerequisite: node"
    Write-Host "Install Node.js first: https://nodejs.org/"
    exit 1
}

if (-not (Test-Path (Join-Path $PackageDir "SKILL.md"))) {
    Write-Host "Error: SKILL.md not found. Run this installer from the claude-lane-coding package directory."
    exit 1
}

if (-not (Test-Path (Join-Path $PackageDir "scripts\ask-claude.mjs"))) {
    Write-Host "Error: scripts\ask-claude.mjs not found. Package is incomplete."
    exit 1
}

if (Test-Path $SkillDir) {
    Remove-Item $SkillDir -Recurse -Force
}

New-Item -ItemType Directory -Path (Split-Path $SkillDir) -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $SkillDir "scripts") -Force | Out-Null
Copy-Item (Join-Path $PackageDir "SKILL.md") (Join-Path $SkillDir "SKILL.md")
Copy-Item (Join-Path $PackageDir "scripts") $SkillDir -Recurse -Force

if (Test-Path (Join-Path $PackageDir "agents")) {
    Copy-Item (Join-Path $PackageDir "agents") $SkillDir -Recurse -Force
}

node (Join-Path $SkillDir "scripts\ask-claude.mjs") --help | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: ask-claude.mjs failed its help check."
    exit 1
}

Write-Host "Installed claude-lane-coding to $SkillDir"

if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
    Write-Host "Note: Claude CLI was not found. Request-only mode works; --send requires Claude Code CLI."
}

Write-Host "Done. Restart Codex or open a new Codex session to load the skill."
