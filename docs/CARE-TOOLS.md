# Care tools rollout

Apply `supabase/migrations/202701010001_care_tools.sql` once after the dispatch, care records, capacity and coordination migrations. Run `supabase/verify-care-tools.sql`. Expect worker and isolated true, four protected tables and dependencies true. Use `scripts/publish-care-tools.ps1 -Preview` to see the release manifest. Run without Preview to copy each SQL file to the clipboard and inspect staged paths before publishing. If already applied, verify the existing migration before continuing. Do not replay it. Deploy the website and the agent dashboard from the same revision. Check that the existing authenticated consultation reminder job is enabled. No new external account or cron is required.

## Staging walkthrough

Use two synthetic patients, an approved provider owner, a specialist with an active account, approved transport and accommodation partners, an assigned driver and an administrator. Test with the correct session and again after changing role, revoking access or reassigning the task.

1. Journey → Build a care package. Choose a verified unexpired offer, add service quantities, save, reload and delete. Another patient must not see it. Totals use current listed prices by currency. Missing prices remain unknown. The service link opens an enquiry with the quantity and case prefilled in the same tab. Confirm consent separately.
2. Change city and budget. Review explanations for quote fit. The sort is logistical and financial. It cannot judge clinical suitability.
3. Journey → Communication history. Search recent messages, hide previews, filter by source and open the original thread. Only the latest 25 combined previews are searchable.
4. Report vault → Review report text. Use synthetic English text or an image. Clear excerpts before leaving a shared device. Extraction is local, rule based and incomplete.
5. In a patient video booking for an onboarded doctor, join the alert list. Add an available interval and run the existing reminder job. Check notifications and load the opening. Offers expire in 30 minutes. Joining lasts up to 30 days. Taking an offer only fills the proposed start. Check availability again at checkout. Hospital bed demand comes from active admission events without allocations.
6. Care services → Capacity. Inspect pending cases, open the first free bed and confirm allocation. Check maintenance and occupied beds stay unavailable.
7. Select a theatre entry to simulate delays. Only loaded room and team blocks are considered. Use the separate availability check and confirmation to move a booking.
8. AI workspace → Prepare my next step. A due check-in takes precedence over a pending coordinator request. Review the prompt before sending.
9. Inspect scheduled, admitted and treatment columns. The latest event drives the board. Clinical progression remains in the existing event workflow.
10. Filter the theatre calendar by room. Check an overlap and a valid reschedule.
11. Assigned transport partner → Pickup and destination. Save public meeting points and check the assigned driver's notification and chronological stop links. Releasing the assignment removes the stored stops. Never put personal addresses or medical information in these fields.
12. Accommodation inventory → select a date and nights. The conflict scan uses calendar days in the viewing browser and the loaded schedule. Check the actual start and end before confirming.
13. Rehabilitation service schedule → compare completed sessions, elapsed incomplete sessions and next appointment. Attendance does not measure clinical recovery.
14. Admin overview → Revenue, demand and catalogue quality. Inspect billing payments less refunds. An admin may record a single commission snapshot per closed month. Verify the agreed rate before confirming. Later net changes are flagged. No funds move.
15. Compare distinct quoted cases by city. Cases may appear in multiple cities.
16. Agent overview → Agent performance. The latest 20 runs are shared across agents. Positive counters are partial evidence. Check the run and underlying output separately.
17. Inspect missing or old retrieval dates and mapped branch counts. A fresh timestamp is not credential verification.
18. Check compact and wide screens, keyboard controls and the offline warning.
19. Hide the workspace during screen sharing. This visual curtain is dismissible. Sign out before leaving a device unattended.
20. Run `npm test`, `python scripts/test-coordination.py`, `node scripts/check-coordination-browser.mjs`, `node --test agent-ops/test/dashboard.test.mjs` and `npm run build`. The synthetic scheduler comparison uses 200 deterministic minute-grid scenarios with a fixed duration, naive delayed start and exhaustive first-gap oracle. Browser fixtures mock network responses. Neither test proves deployment or real-world outcomes.

## Recovery

If verification fails, stop before publishing. If application checks fail, restore the preceding web and agent releases. Leave the additive tables in place, preserve recorded history and repair with a forward migration. Keep real financial data out of staging.
