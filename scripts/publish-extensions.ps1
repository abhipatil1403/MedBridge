$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
function Invoke-MedBridgeGit {
  & git --no-pager @args
  if ($LASTEXITCODE -ne 0) { throw 'Git failed. Check the output above.' }
}
if ((Invoke-MedBridgeGit branch --show-current) -ne 'main') { throw 'Run on main.' }
$env:GIT_PAGER = ''
$env:GIT_LITERAL_PATHSPECS = '1'
$sql = 'supabase/migrations/202612300001_extensions.sql'
$files = @(
  $sql
  'scripts/publish-extensions.ps1'
  'scripts/check-dispatch-browser.mjs'
  'scripts/test-partner-schedule.mjs'
  'src/app/api/caregiver/route.ts'
  'src/app/api/operations/route.ts'
  'src/app/api/workspace/route.ts'
  'src/app/workspace/care-services/page.tsx'
  'src/components/ai-action-cards.tsx'
  'src/components/operation-form.tsx'
  'src/components/readiness-workspace.tsx'
  'src/components/extensions.tsx'
  'src/data/interface-strings.json'
  'src/data/operation-commands.json'
  'src/lib/ai-engine.ts'
)
$files += 'ar bn de es fr ha hi ig ky pt ru sv sw uz yo'.Split(' ') | ForEach-Object { "public/locales/$_.json" }
$files += 'docs/AI-CAPABILITIES.md'
$files += 'CHANGELOG DEPLOYMENT-GUIDE FEATURE-INVENTORY IMPLEMENTATION-STATUS PROJECT-ARCHITECTURE REMAINING-WORK ROLE-PERMISSIONS'.Split(' ') | ForEach-Object { "docs/$_.md" }
$extra = Invoke-MedBridgeGit diff --cached --name-only | Where-Object { $_ -notin $files }
if ($extra) { throw "Unrelated staged files found. Review $extra" }
Invoke-MedBridgeGit add -- @files
Invoke-MedBridgeGit diff --cached --check
Invoke-MedBridgeGit diff --cached --stat
$reviewed = Invoke-MedBridgeGit write-tree
Get-Content -LiteralPath $sql -Raw | Set-Clipboard
Write-Host 'Migration copied. Paste into Supabase SQL Editor and run once. If already applied, run only the final SELECT.'
if ((Read-Host 'After reviewing the files and confirming all five SQL values are true, type PUSH') -cne 'PUSH') { return }
if ((Invoke-MedBridgeGit write-tree) -ne $reviewed -or (Invoke-MedBridgeGit branch --show-current) -ne 'main') { throw 'Staging changed. Review again.' }
Invoke-MedBridgeGit commit -m 'feat: add family recovery permissions, specialist statements, provider reviews, action selection and restore checks'
Invoke-MedBridgeGit push origin main
Invoke-MedBridgeGit status --short --branch
