param([switch]$Preview)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
function Invoke-FollowthroughGit {
  & git --no-pager --literal-pathspecs @args
  if ($LASTEXITCODE -ne 0) { throw 'Git command failed' }
}
$files = @(
 'docs/AI-CAPABILITIES.md',
 'docs/CHANGELOG.md',
 'docs/DEPLOYMENT-GUIDE.md',
 'docs/FEATURE-INVENTORY.md',
 'docs/FOLLOWTHROUGH.md',
 'docs/IMPLEMENTATION-STATUS.md',
 'docs/PROJECT-ARCHITECTURE.md',
 'docs/REMAINING-WORK.md',
 'docs/ROLE-PERMISSIONS.md',
 'docs/WORKSPACE-ROLLOUT.md',
 'public/locales/ar.json',
 'public/locales/bn.json',
 'public/locales/de.json',
 'public/locales/es.json',
 'public/locales/fr.json',
 'public/locales/ha.json',
 'public/locales/hi.json',
 'public/locales/ig.json',
 'public/locales/ky.json',
 'public/locales/pt.json',
 'public/locales/ru.json',
 'public/locales/sv.json',
 'public/locales/sw.json',
 'public/locales/uz.json',
 'public/locales/yo.json',
 'scripts/arrival-estimates.test.ts',
 'scripts/check-coordination-browser.mjs',
 'scripts/followthrough-checks.sql',
 'scripts/followthrough-fixture.sql',
 'scripts/publish-followthrough.ps1',
 'scripts/test-coordination.py',
 'src/app/api/ai/sessions/route.ts',
 'src/app/api/coordination/route.ts',
 'src/app/workspace/journey/page.tsx',
 'src/components/account-security.tsx',
 'src/components/ai-workspace.tsx',
 'src/components/capacity-board.tsx',
 'src/components/consultation-calendar.tsx',
 'src/components/coordination.tsx',
 'src/components/followthrough.tsx',
 'src/components/operations-insights.tsx',
 'src/components/readiness-workspace.tsx',
 'src/data/interface-strings.json',
 'src/lib/ai-workspace.ts',
 'src/lib/arrival-estimates.ts',
 'src/lib/device-access.ts',
 'src/lib/workflow.ts',
 'supabase/migrations/202701030001_followthrough.sql',
 'supabase/verify-followthrough.sql'
)
if (Invoke-FollowthroughGit diff --cached --name-only | Where-Object { $_ -notin $files }) { throw 'Unrelated changes already staged' }
if ($Preview) {
  Invoke-FollowthroughGit add --dry-run -- @files
  return
}
Get-Content -Raw -Encoding UTF8 -LiteralPath 'supabase/migrations/202701030001_followthrough.sql' | Set-Clipboard
Write-Host 'Migration copied. Run once in the target Supabase SQL Editor after the 202701020001_workspace.sql migration.'
if ((Read-Host 'Type APPLIED once the migration succeeds') -ne 'APPLIED') { return }
Get-Content -Raw -Encoding UTF8 -LiteralPath 'supabase/verify-followthrough.sql' | Set-Clipboard
Write-Host 'Verification copied. Run in SQL Editor. Check worker=true, isolated=true, protected_tables=4.'
if ((Read-Host 'Type VERIFIED once the checks pass') -ne 'VERIFIED') { return }
Invoke-FollowthroughGit add -- @files
Invoke-FollowthroughGit diff --cached --check
Invoke-FollowthroughGit diff --cached --stat
Invoke-FollowthroughGit log --oneline '@{upstream}..HEAD'
if ((Read-Host 'Review staged paths and any earlier outgoing commits. Type PUSH to publish') -ne 'PUSH') { return }
Invoke-FollowthroughGit commit -m 'Extend scheduling, service proof, account controls and operational reporting'
Invoke-FollowthroughGit push origin HEAD
Invoke-FollowthroughGit status --short --branch
