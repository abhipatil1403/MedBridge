$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
function Invoke-MedBridgeGit {
  & git @args
  if ($LASTEXITCODE -ne 0) { throw 'Git failed. Check the output above.' }
}
if ((Invoke-MedBridgeGit branch --show-current) -ne 'main') { throw 'Run on main.' }
$sql = 'supabase/migrations/202612280001_capacity.sql'
$files = @(
  $sql
  'supabase/verify-free-operations.sql'
  'scripts/publish-capacity.ps1'
  'scripts/check-dispatch-browser.mjs'
  'scripts/intelligence.test.ts'
  'scripts/test-partner-schedule.mjs'
  'src/app/api/operations/route.ts'
  'src/app/globals.css'
  'src/app/hospitals/hospitals-client.tsx'
  'src/app/workspace/care-services/page.tsx'
  'src/app/workspace/journey/page.tsx'
  'src/components/driver-ledger.tsx'
  'src/components/operation-form.tsx'
  'src/components/portal-shell.tsx'
  'src/components/care-calendar.tsx'
  'src/components/capacity-board.tsx'
  'src/data/interface-strings.json'
  'src/lib/journey-intelligence.ts'
)
$files += 'ar bn de es fr ha hi ig ky pt ru sv sw uz yo'.Split(' ') | ForEach-Object { "public/locales/$_.json" }
$files += 'CHANGELOG DEPLOYMENT-GUIDE FEATURE-INVENTORY IMPLEMENTATION-STATUS PROJECT-ARCHITECTURE REMAINING-WORK ROLE-PERMISSIONS'.Split(' ') | ForEach-Object { "docs/$_.md" }
$extra = Invoke-MedBridgeGit diff --cached --name-only | Where-Object { $_ -notin $files }
if ($extra) { throw "Unrelated staged files found. Review $extra" }
Invoke-MedBridgeGit add -- @files
Invoke-MedBridgeGit diff --cached --check
Invoke-MedBridgeGit diff --cached --stat
Get-Content -LiteralPath $sql -Raw | Set-Clipboard
Write-Host 'Migration copied. Paste into Supabase SQL Editor and run once. If already applied, run only the final SELECT.'
if ((Read-Host 'After reviewing the files and confirming all four SQL values are true, type PUSH') -cne 'PUSH') { return }
Invoke-MedBridgeGit commit -m 'feat: add hospital capacity, care calendars, directory views and role navigation search' -- @files
Invoke-MedBridgeGit push origin main
Invoke-MedBridgeGit status --short --branch
