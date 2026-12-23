param([switch]$Preview)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
function Invoke-CareToolsGit {
  & git --no-pager --literal-pathspecs @args
  if ($LASTEXITCODE -ne 0) { throw 'Git command failed' }
}
$files = @(
 'agent-ops/public/app.js',
 'docs/AI-CAPABILITIES.md',
 'docs/CARE-TOOLS.md',
 'docs/CHANGELOG.md',
 'docs/DEPLOYMENT-GUIDE.md',
 'docs/FEATURE-INVENTORY.md',
 'docs/IMPLEMENTATION-STATUS.md',
 'docs/PROJECT-ARCHITECTURE.md',
 'docs/REMAINING-WORK.md',
 'docs/ROLE-PERMISSIONS.md',
 'scripts/care-tools-checks.sql',
 'scripts/care-tools-fixture.sql',
 'scripts/care-tools.test.ts',
 'scripts/check-coordination-browser.mjs',
 'scripts/publish-care-tools.ps1',
 'scripts/test-coordination.py',
 'src/app/api/consultations/reminders/route.ts',
 'src/app/api/coordination/route.ts',
 'src/app/driver/page.tsx',
 'src/app/workspace/care-services/page.tsx',
 'src/app/workspace/journey/page.tsx',
 'src/components/ai-workspace.tsx',
 'src/components/capacity-board.tsx',
 'src/components/care-tools.tsx',
 'src/components/consult-booking-modal.tsx',
 'src/components/dispatch-controls.tsx',
 'src/components/operations-insights.tsx',
 'src/components/portal-shell.tsx',
 'src/components/public-partner-services.tsx',
 'src/components/report-vault.tsx',
 'src/components/service-schedule.tsx',
 'src/lib/care-tools.ts',
 'supabase/migrations/202701010001_care_tools.sql',
 'supabase/verify-care-tools.sql'
)
if (Invoke-CareToolsGit diff --cached --name-only | Where-Object { $_ -notin $files }) { throw 'Unrelated changes already staged' }
if ($Preview) {
  Invoke-CareToolsGit add --dry-run -- @files
  return
}
Get-Content -Raw -Encoding UTF8 -LiteralPath 'supabase/migrations/202701010001_care_tools.sql' | Set-Clipboard
Write-Host 'Migration copied. Run once in the target Supabase SQL Editor after the coordination migration.'
if ((Read-Host 'Type APPLIED once the migration succeeds') -ne 'APPLIED') { return }
Get-Content -Raw -Encoding UTF8 -LiteralPath 'supabase/verify-care-tools.sql' | Set-Clipboard
Write-Host 'Verification copied. Run in SQL Editor. Check worker=true, isolated=true, protected_tables=4 and dependencies=true.'
if ((Read-Host 'Type VERIFIED once the checks pass') -ne 'VERIFIED') { return }
Invoke-CareToolsGit add -- @files
Invoke-CareToolsGit diff --cached --check
Invoke-CareToolsGit diff --cached --stat
Invoke-CareToolsGit log --oneline '@{upstream}..HEAD'
if ((Read-Host 'Review staged paths and any earlier outgoing commits. Type PUSH to publish') -ne 'PUSH') { return }
Invoke-CareToolsGit commit -m 'Add patient care packages, opening alerts, schedule tools, dispatch routes and reporting'
Invoke-CareToolsGit push origin HEAD
Invoke-CareToolsGit status --short --branch
