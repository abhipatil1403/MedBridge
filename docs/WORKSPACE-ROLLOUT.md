# Workspace rollout and scope

Baseline 3d56190. Run scripts/publish-workspace.ps1 from Windows PowerShell. Apply supabase/migrations/202701020001_workspace.sql once after 202701010001_care_tools.sql. Verify with supabase/verify-workspace.sql. Expect worker, isolated, rotating true and protected_tables 2. Stop before publishing if a check fails. Deploy both the website and separate agent dashboard from the release commit. If deployment fails, revert both application releases to the preceding build. Preserve the additive schema and apply a forward correction. The cron rotation uses the existing authenticated reminder job.

## Scope of the 48 requests

“Added” describes local functionality. “Existing” describes a previous workflow reused here. “Partial” identifies limitations or remaining implementation work. None indicates production verification.

| # | Area | Actual scope |
|---|---|---|
|1|Roadmap|Existing milestone links and next action, extended with a dated itinerary. Explicit blocked status is incomplete.|
|2|Costs|Added USD scenario editor. Choose a current offer and change nightly price, rooms, nights, transfers, flights and travellers.|
|3|Quote matrix|Existing coverage comparison and clarification workflow. Unlisted charges cannot be inferred.|
|4|Readiness|Partial. Six travel checks plus existing case progress. No legal or medical clearance.|
|5|Itinerary|Partial. Hospital events and loaded timeline records. Independent flight and accommodation confirmations are not imported.|
|6|Expiry|Added manual dates checked against planned return. No background expiry notification.|
|7|Family|Added a scoped task progress view grouped by upcoming and closed work. Emergency contacts are outside existing grants.|
|8|Offline|Partial. Explicit selection and private text download. The file is unencrypted and must be protected by the patient.|
|9|AI actions|Existing plan review with persisted step state, confirmations and retries. No consolidated cross-session view.|
|10|Disruptions|Partial. Day-shift preview plus bulk requests for existing dependent partner sessions after a procedure move. Each request validates separately and retains original bookings until approval. No external flight changes.|
|11|Analytics questions|Partial. English keyword matching on the listed metrics only. Global revenue and conversion are independent of branch filters.|
|12|Document extraction|Partial. Local English OCR and literal labelled text fields. No bounding boxes or automatic approval.|
|13|Preferences|Added explicit save, load and delete. Values are inserted into the editable composer on request.|
|14|Agent outputs|Partial. Run history groups the current page by agent and opens existing outputs.|
|15|Feedback|Partial. Review status totals for the current page. No longitudinal correction analysis.|
|16|Hospital command centre|Existing occupancy, admissions and scheduling. Consolidated quote and appointment totals remain open.|
|17|Floor planner|Existing ward and bed grid. No editable floor geometry.|
|18|Queue|Partial. Ordered appointment numbers per selected day. No check-in tokens or predicted wait.|
|19|Templates|Added one private reusable set of quote terms per provider owner and hospital. Review prices and remove patient details before saving.|
|20|Discharge|Added checklist for accepted, verified hospital cases with patient acknowledgement and notifications.|
|21|Specialist workload|Partial. Scheduled minutes and queue. No consolidated cancellation analysis.|
|22|Handover|Partial. Checklist receipt and existing assignment tasks. Clinical responsibility transfer remains open.|
|23|Occupancy|Added two-week room grid of loaded sessions, exclusive checkout and room filtering. No independent maintenance inventory.|
|24|Dispatch|Added grouped transfer links opening existing controls and separate completion history.|
|25|Partner earnings|Added CSV fee statements and completed partner order quote totals by currency. Quote amounts are separate from collected payments.|
|26|Performance|Existing per-business completion and cancellation scorecard. Cross-partner response times, punctuality and complaint metrics remain open.|
|27|Replacement|Existing shift eligibility and room conflict checks. Automatic cross-category replacement suggestions remain open.|
|28|Proof|Existing pickup OTP and completion history. General partner service confirmation remains open.|
|29|Geography|Partial. Clickable scaled latitude/longitude bubbles for cities with verified pins. No administrative boundary layer.|
|30|Conversion|Partial. Cases, verified offers, acceptance and separate latest hospital stages. No end-to-end cohort funnel.|
|31|Bottlenecks|Partial. Unquoted cases and stage counts. No dwell-time attribution.|
|32|Leaderboard|Partial. Hospitals ordered by verified offers with accepted counts. No response-time ranking.|
|33|Verification|Partial. Missing pins and older retrieval dates plus existing review tools. Authoritative coverage and deduplication remain open.|
|34|Reports|Partial. Current filtered CSV and print to PDF. Monthly financial records remain separate.|
|35|Replay|Partial. Existing journey history in chronological preview. Full actor-level replay remains open.|
|36|Health|Added running, queued and failed jobs and push acceptance and failure counts. Database quotas and external API diagnostics remain open.|
|37|Palette|Existing Ctrl+K navigation extended with pins. Full record search remains open.|
|38|Personalisation|Partial. Saved shortcuts and display settings in this browser. No dashboard layout builder.|
|39|Recent pages|Opt-in per tab on supported public listing routes. Clear before sharing the device.|
|40|Notifications|Existing contextual links plus discharge checklist updates. Inline decisions remain open.|
|41|Bulk administration|Patient booking requests support batching. Privileged bulk moderation remains open.|
|42|Skeletons|Added workspace loading boundary. Other routes retain their existing loaders.|
|43|Empty states|Partial. Existing messages and new handoff and output states. Site-wide review pending.|
|44|Undo|Added previous pin-set restoration. No reversal of submitted business transactions.|
|45|Installability|Added manifest and application icons with existing push worker. No private page caching. Device verification pending.|
|46|Onboarding|Partial. Role navigation guide. No interactive full tour.|
|47|Accessibility|Added larger text, stronger borders and focus controls. A full accessibility audit remains open.|
|48|Sessions|Added sign-out of other sessions plus existing global sign-out. No individual device list. Current tokens may remain active until expiry.|

## Verification and remaining dependencies

Run npm test, python scripts/test-coordination.py, node scripts/check-coordination-browser.mjs, node --test agent-ops/test/dashboard.test.mjs and npm run build. For live verification follow scripts/check-roles-browser.mjs with isolated disposable accounts. Check the patient journey against a second patient, hospital changes against a revoked assignment and admin insights against a non-admin. Confirm prompts cannot silently send messages, and test each agent using docs/VERIFY-SEVEN-AGENTS-LIVE.md. Verify real device push, installation and native-language rendering separately.

New rotation prioritises unscanned entries at each bounded cron tick. This is not a strict global FIFO guarantee. Keep verified provider evidence separate from discovery samples. After three consecutive standard map failures the next quota-permitted request narrows to one named facility category within 3.5 km. This remains a sample. Provider source reliability and nationwide coverage, localisation gaps, financial reconciliation and clinical milestone review remain outstanding.

## Workspace follow-up

The follow-up supersedes the earlier session, schedule, service receipt, bed layout and financial correction limitations where described. See [deployment and role checks](FOLLOWTHROUGH.md).
