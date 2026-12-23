param([switch]$Preview)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
function Invoke-CoordinationGit {
  & git --no-pager --literal-pathspecs @args
  if ($LASTEXITCODE -ne 0) { throw 'Git command failed' }
}
$files = @(
 'package.json','package-lock.json',
 'src/app/api/coordination/route.ts','src/app/care-pass/page.tsx',
 'src/app/hospitals/page.tsx','src/app/workspace/journey/page.tsx',
 'src/components/admin-overview.tsx','src/components/ai-workspace.tsx',
 'src/components/capacity-board.tsx','src/components/catalogue-map.tsx',
 'src/components/coordination.tsx','src/components/operations-insights.tsx',
 'src/components/readiness-workspace.tsx','src/lib/coordination-client.ts','src/lib/plan-progress.ts',
 'scripts/check-roles-browser.mjs','scripts/check-coordination-browser.mjs',
 'scripts/coordination-checks.sql','scripts/coordination-fixture.sql','scripts/test-coordination.py',
 'scripts/plan-progress.test.ts','scripts/publish-coordination.ps1',
 'supabase/migrations/202612310001_coordination.sql','supabase/verify-coordination.sql',
 'docs/AI-CAPABILITIES.md','docs/CHANGELOG.md','docs/COORDINATION-ROLLOUT.md',
 'docs/DEPLOYMENT-GUIDE.md','docs/FEATURE-INVENTORY.md','docs/IMPLEMENTATION-STATUS.md',
 'docs/PROJECT-ARCHITECTURE.md','docs/REMAINING-WORK.md','docs/ROLE-PERMISSIONS.md'
)
if (Invoke-CoordinationGit diff --cached --name-only | Where-Object { $_ -notin $files }) { throw 'Unrelated changes already staged' }
if ($Preview) {
  Invoke-CoordinationGit add --dry-run -- @files
  return
}
Get-Content -Raw -LiteralPath 'supabase/migrations/202612310001_coordination.sql' | Set-Clipboard
Write-Host 'Migration copied. Run once in the target Supabase SQL Editor after the extensions migration.'
if ((Read-Host 'Type APPLIED once the migration succeeds') -ne 'APPLIED') { return }
Get-Content -Raw -LiteralPath 'supabase/verify-coordination.sql' | Set-Clipboard
Write-Host 'Verification copied. Run in SQL Editor. Check the function, worker=true, isolated=true and protected_tables=5. Review branch matches.'
if ((Read-Host 'Type VERIFIED once the checks pass') -ne 'VERIFIED') { return }
Invoke-CoordinationGit add -- @files
Invoke-CoordinationGit diff --cached --check
Invoke-CoordinationGit diff --cached --stat
Invoke-CoordinationGit log --oneline '@{upstream}..HEAD'
if ((Read-Host 'Review staged paths and any earlier outgoing commits. Type PUSH to publish') -ne 'PUSH') { return }
Invoke-CoordinationGit commit -m 'Coordinate procedure moves, booking approvals, AI plans, passport sharing, branch pins and reporting'
Invoke-CoordinationGit push origin HEAD
Invoke-CoordinationGit status --short --branch
