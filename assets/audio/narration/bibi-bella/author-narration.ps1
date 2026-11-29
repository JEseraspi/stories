param([string]$ScriptPath = (Join-Path $PSScriptRoot 'script.json'))

$ErrorActionPreference = 'Stop'
# Authoring dependencies live under .artifacts; the app only bundles the WAVs.
& node (Join-Path $PSScriptRoot 'author-narration.cjs') $ScriptPath
if ($LASTEXITCODE -ne 0) { throw 'Narration authoring failed.' }
