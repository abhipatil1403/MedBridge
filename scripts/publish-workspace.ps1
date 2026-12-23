param([switch]$Preview)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
function Invoke-WorkspaceGit {
  & git --no-pager --literal-pathspecs @args
  if ($LASTEXITCODE -ne 0) { throw 'Git command failed' }
}
$files = @(
 'agent-ops/public/app.js',
 'agent-ops/src/provider-discovery.mjs',
 'agent-ops/test/provider-discovery.test.mjs',
 'docs/AI-CAPABILITIES.md',
 'docs/CHANGELOG.md',
 'docs/DEPLOYMENT-GUIDE.md',
 'docs/FEATURE-INVENTORY.md',
 'docs/IMPLEMENTATION-STATUS.md',
 'docs/PROJECT-ARCHITECTURE.md',
 'docs/REMAINING-WORK.md',
 'docs/ROLE-PERMISSIONS.md',
 'docs/WORKSPACE-ROLLOUT.md',
 'scripts/care-tools-fixture.sql',
 'scripts/check-coordination-browser.mjs',
 'scripts/publish-workspace.ps1',
 'scripts/test-coordination.py',
 'scripts/workspace-checks.sql',
 'scripts/workspace-extension.test.ts',
 'src/app/api/caregiver/route.ts',
 'src/app/api/coordination/route.ts',
 'src/app/app-icon/[size]/route.tsx',
 'src/app/globals.css',
 'src/app/layout.tsx',
 'src/app/manifest.ts',
 'src/app/partner/services/page.tsx',
 'src/app/provider/provider-client.tsx',
 'src/app/workspace/care-services/page.tsx',
 'src/app/workspace/journey/page.tsx',
 'src/app/workspace/loading.tsx',
 'src/components/account-security.tsx',
 'src/components/ai-workspace.tsx',
 'src/components/care-tools.tsx',
 'src/components/consultation-calendar.tsx',
 'src/components/coordination.tsx',
 'src/components/driver-ledger.tsx',
 'src/components/journey-extension.tsx',
 'src/components/operations-insights.tsx',
 'src/components/ops-extension.tsx',
 'src/components/portal-shell.tsx',
 'src/components/readiness-workspace.tsx',
 'src/components/service-schedule.tsx',
 'src/components/site-tools.tsx',
 'src/lib/workspace-extensions.ts',
 'supabase/migrations/202701020001_workspace.sql',
 'supabase/verify-workspace.sql'
)
if (Invoke-WorkspaceGit diff --cached --name-only | Where-Object { $_ -notin $files }) { throw 'Unrelated changes already staged' }
if ($Preview) {
  Invoke-WorkspaceGit add --dry-run -- @files
  return
}
Get-Content -Raw -Encoding UTF8 -LiteralPath 'supabase/migrations/202701020001_workspace.sql' | Set-Clipboard
Write-Host 'Migration copied. Run once in the target Supabase SQL Editor after the 202701010001_care_tools.sql migration.'
if ((Read-Host 'Type APPLIED once the migration succeeds') -ne 'APPLIED') { return }
Get-Content -Raw -Encoding UTF8 -LiteralPath 'supabase/verify-workspace.sql' | Set-Clipboard
Write-Host 'Verification copied. Run in SQL Editor. Check worker=true, isolated=true, rotating=true, protected_tables=2.'
if ((Read-Host 'Type VERIFIED once the checks pass') -ne 'VERIFIED') { return }
Invoke-WorkspaceGit add -- @files
Invoke-WorkspaceGit diff --cached --check
Invoke-WorkspaceGit diff --cached --stat
Invoke-WorkspaceGit log --oneline '@{upstream}..HEAD'
if ((Read-Host 'Review staged paths and any earlier outgoing commits. Type PUSH to publish') -ne 'PUSH') { return }
Invoke-WorkspaceGit commit -m 'Extend patient and partner workflows, scheduling, dashboards and workspace settings'
Invoke-WorkspaceGit push origin HEAD
Invoke-WorkspaceGit status --short --branch
