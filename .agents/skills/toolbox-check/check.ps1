param(
  [ValidateSet('hub','settings','prompt','mcp','recall','host','history','sidebar','workspace','all')]
  [string[]]$Area = @('all'),
  [switch]$Build,
  [switch]$Browser
)
$ErrorActionPreference = 'Stop'
$groups = @{
  hub = 'hub-page hub-experts-tab hub-skills-tab hub-experts hub-skills hub-status dialog copy-button'
  settings = 'client-ui retention-settings chat-zh slash-zh'
  prompt = 'enhancer/settings-ui enhancer/settings-extras enhancer/locale enhancer/profiles enhancer/models'
  mcp = 'mcp-page mcp-console mcp-draft mcp-service copy-button'
  recall = 'client-workflow recall-plan file-snapshots host-service workspace-baseline-store'
  host = 'merged-host host-service remote-schema-parity enhancer/host enhancer/remote enhancer/remote-info'
  history = 'enhancer/context enhancer/documents enhancer/host'
  sidebar = 'sidebar-entry client-ui'
  workspace = 'workspace-switcher workspace-baseline workspace-baseline-store'
}
function Invoke-ToolboxGate([string]$name) {
  if ($IsWindows -or $env:OS -eq 'Windows_NT') { npm.cmd run $name } else { npm run $name }
  if ($LASTEXITCODE) { throw "npm run $name failed with exit code $LASTEXITCODE" }
}
$all = $Area -contains 'all'
$vars = 'HOME','USERPROFILE','DSH_HOME','DSH_PROFILE_DIR','APPDATA','LOCALAPPDATA','TEMP','TMP','TMPDIR','npm_config_update_notifier'
$saved = @{}
foreach ($key in $vars) { $saved[$key] = [Environment]::GetEnvironmentVariable($key) }
$iso = (New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ("toolbox-check-" + [guid]::NewGuid().ToString('N')))).FullName
Write-Output "Isolated test root $iso"
Push-Location -LiteralPath (Join-Path $PSScriptRoot '../../..')
try {
  foreach ($key in $vars) { Set-Item -LiteralPath "Env:$key" -Value $iso }
  $env:DSH_HOME = Join-Path $iso '.dsh'
  $env:DSH_PROFILE_DIR = Join-Path $env:DSH_HOME 'profiles/web'
  $env:npm_config_update_notifier = 'false'
  if ($Build) { Invoke-ToolboxGate build }
  if ($all) {
    foreach ($step in 'check','lint','coverage') { Invoke-ToolboxGate $step }
  } else {
    $suites = foreach ($name in $Area) { $groups[$name] -split ' ' }
    if ($Build) { $suites = @($suites) + 'artifact' }
    $tests = $suites | Sort-Object -Unique | ForEach-Object { "tests/$_.test.js" }
    node --test @tests
    if ($LASTEXITCODE) { throw "Targeted tests failed with exit code $LASTEXITCODE" }
  }
  if ($Browser) {
    if ($all -or ($Area -match '^(hub|mcp|settings|prompt)$')) { Invoke-ToolboxGate 'test:e2e:hub' }
    if ($all -or $Area -contains 'workspace') { Invoke-ToolboxGate 'test:e2e:workspace' }
    if ($all -or $Area -contains 'sidebar') {
      Invoke-ToolboxGate 'test:e2e:sidebar-icons'
      Invoke-ToolboxGate 'test:e2e:sidebar-footer'
    }
  }
} finally {
  foreach ($key in $vars) { [Environment]::SetEnvironmentVariable($key, $saved[$key]) }
  Pop-Location
}
