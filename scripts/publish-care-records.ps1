$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
function Invoke-MedBridgeGit {
  & git --no-pager @args
  if ($LASTEXITCODE -ne 0) { throw 'Git failed. Check the output above.' }
}
if ((Invoke-MedBridgeGit branch --show-current) -ne 'main') { throw 'Run on main.' }
$env:GIT_PAGER = ''
$env:GIT_LITERAL_PATHSPECS = '1'
$sql = 'supabase/migrations/202612290001_care_records.sql'
$files = @(
  $sql
  'scripts/publish-care-records.ps1'
  'scripts/check-dispatch-browser.mjs'
  'scripts/test-partner-schedule.mjs'
  'agent-ops/src/provider-discovery.mjs'
  'agent-ops/test/provider-discovery.test.mjs'
  'src/app/api/operations/route.ts'
  'src/app/conditions/[slug]/page.tsx'
  'src/app/workspace/care-services/page.tsx'
  'src/app/workspace/journey/page.tsx'
  'src/components/operation-form.tsx'
  'src/components/push-preferences.tsx'
  'src/components/quote-reader.tsx'
  'src/components/care-records.tsx'
  'src/lib/push-delivery.ts'
)
$files += 'CHANGELOG DEPLOYMENT-GUIDE FEATURE-INVENTORY IMPLEMENTATION-STATUS PROJECT-ARCHITECTURE REMAINING-WORK ROLE-PERMISSIONS'.Split(' ') | ForEach-Object { "docs/$_.md" }
$extra = Invoke-MedBridgeGit diff --cached --name-only | Where-Object { $_ -notin $files }
if ($extra) { throw "Unrelated staged files found. Review $extra" }
Invoke-MedBridgeGit add -- @files
Invoke-MedBridgeGit diff --cached --check
Invoke-MedBridgeGit diff --cached --stat
$reviewed = Invoke-MedBridgeGit write-tree
Get-Content -LiteralPath $sql -Raw | Set-Clipboard
Write-Host 'Migration copied. Paste into Supabase SQL Editor and run once. If already applied, run only the final SELECT.'
if ((Read-Host 'After reviewing the files and confirming all three SQL values are true, type PUSH') -cne 'PUSH') { return }
if ((Invoke-MedBridgeGit write-tree) -ne $reviewed -or (Invoke-MedBridgeGit branch --show-current) -ne 'main') { throw 'Staging changed. Review again.' }
Invoke-MedBridgeGit commit -m 'feat: add role-based statements, rehab attendance, push controls and catalogue improvements'
Invoke-MedBridgeGit push origin main
Invoke-MedBridgeGit status --short --branch
