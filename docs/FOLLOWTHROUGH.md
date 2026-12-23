# Workspace follow-up

Local changes against 76081f1. This updates the corresponding entries in WORKSPACE-ROLLOUT.md. Unlisted limitations still apply.

## Deployment

Run scripts/publish-followthrough.ps1 from PowerShell on the intended branch. It copies 202701030001_followthrough.sql after 202701020001_workspace.sql. Apply the new migration once in Supabase SQL Editor before deploying the app. Enter APPLIED and run the copied supabase/verify-followthrough.sql. Require worker and isolated true and protected_tables 4. Enter VERIFIED and review all staged paths and outgoing commits before PUSH. Stop on a failed check. If the application fails, restore the prior application build and preserve the four tables. Correct the schema forward. The old build does not enforce per-session blocks. Use global sign-out if access is in doubt.

## Staging acceptance

Use isolated accounts with synthetic cases. Test each access denial directly as well as through the navigation.

- Account security. Open two sessions for one account. Block the other one. Refresh its protected workflow and assistant. A second owner cannot block the first owner’s session. This guard covers the shared actor paths only. It does not revoke Supabase refresh tokens globally.
- Patient journey. Move a test procedure with dependent partner bookings. Confirm overlapping resource bookings are flagged and require review. Recheck after the resource changes. Review case events against another patient and an unrelated hospital. No external bookings move automatically.
- Assistant. Create a plan, switch conversations and reopen it. Confirm another account and another role cannot see it. Only the latest 60 conversations are considered. Sending still requires confirmation.
- Hospital capacity. Swap bed positions in two tabs and confirm the stale tab cannot overwrite the new arrangement. Check another facility cannot edit it. Positions are a logical layout.
- Calendar. Compare two doctors with overlapping appointments, completed visits and cancellations. Estimates use loaded start times and durations. They do not measure a live waiting room.
- Service orders. Record receipt or dispute once for a completed order and verify the assigned partner view. Check alternatives for a cancelled order. Availability requires separate confirmation.
- Admin insights. Compare partner completion and dispute counts, monthly agent review totals and commission balances. Verify a stale balance, repeated reference and non-admin are denied. Adjustments record corrections only. They do not transfer money.

## Local checks

Run npm test, npx tsc --noEmit, python scripts/test-coordination.py, node scripts/check-coordination-browser.mjs, node --test agent-ops/test/dashboard.test.mjs and npm run build. Browser checks use fixtures. Production sources, real role sessions, provider coverage and native-language quality require independent verification.
