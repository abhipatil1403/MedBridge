# MedBridge remaining work

Distinguished by what is free code work vs what requires curated data, disposable staging, external services, or paid infrastructure.

## A. Awaiting live / staging verification (no new code required)

1. Run `npm run build` in the target environment and confirm deployment succeeds with the configured VAPID variables.
2. Test actual browser Web Push receipt on a private device via `/workspace/care-services` and inspect `push.configured` / `push.sent` from the scheduled `/api/consultations/reminders` worker.
3. Run `node scripts/check-roles-browser.mjs` against a disposable staging HTTPS project using separate Playwright storage states for all roles (never production).
4. Execute the controlled 7-agent live walkthrough in [VERIFY-SEVEN-AGENTS-LIVE.md](VERIFY-SEVEN-AGENTS-LIVE.md) using genuine inputs (outreach requires authorised contacts + active campaign; finance requires real due obligations; `official_providers` requires allowlisted hostnames with structured JSON-LD).
5. Verify `pg_cron` schedules in Supabase SQL Editor (`mb-ephemeral`, `medbridge-task-reminders`, `medbridge-patient-reminders`, `medbridge-recovery-reminders`).

## B. Free product expansions still open for future iterations

1. **Disease & treatment intelligence**: Curated condition-to-specialty/procedure taxonomy backed by medically reviewed content, automated freshness alerts in admin, and richer hospital-specific procedure availability links (requires clinical editorial input; do not fabricate medical claims).
2. **Hospital & doctor coverage**: Add permitted official hospital roster URLs to `agent-ops` Source registry and expand city coordinates beyond the initial 12 cities (`osm_providers` remains a bounded 25-record sample per city; upstream Overpass 502s remain external). Track hospital closure, accreditation expiry dates, and consultation fee verification dates.
3. **Clinical & hospital inventory**: Extend the existing ward census and upcoming procedure list with department grouping, revised billing adjustment ledger, and structured printable discharge summary packet.
4. **Driver management**: Deploy and verify [driver shifts and payouts](DRIVER-DEPLOYMENT.md). Duration-aware routing, independent live driver GPS and automatic bank transfers are outside this ledger.
5. **Rehabilitation**: Clinical review of existing starters and thresholds, attendance calendar and caregiver-assisted entry. Score trend chart exists.
6. **Financial management**: Structured deposit & instalment schedule tracking, partial refund accounting, hospital/specialist settlement statement generation (separate from partner order settlements), and verified quotation OCR confirmation workflow that proposes structured draft fields without overwriting verified prices.
7. **Communication**: Add email and push delivery events to the existing case timeline, per-event notification preference toggles, push delivery history beyond the current device retry control, and digest emails (email sending requires SMTP configuration).
8. **Multilingual support**: Native-speaker review of the 15 non-English locale packs, full dashboard validation/error message coverage, translated emails/notifications, RTL visual audit (`ar`), and multilingual AI command parsing beyond English patterns.
9. **AI assistant**: Expanded structured multi-step action planner, entity disambiguation pickers directly in chat cards (instead of redirecting to workspace forms when >1 admission/programme/settlement matches), and automated cross-role permission test matrix covering every new tool.
10. **Privacy & security**: Full automated backup restoration drill, inactive account review workflow, consent withdrawal propagation report, malware scanning verification for uploaded vault files, and documented retention schedules across clinical/audit/financial tables and backups.

## C. External or paid dependencies (not enabled under ₹0 mode)

- Commercial airline/hotel inventory, live booking, and cancellations (external travel APIs / affiliate partnerships).
- Live payment settlement, transfers, tax invoicing, and automated bank statement reconciliation (Razorpay merchant onboarding + banking feeds).
- Production transactional SMTP/email delivery at scale (free mode disables `agent-ops` SMTP).
- Government e-Visa submission or official medical council registry API verification.
- Commercial OCR/LLM quotas beyond free tiers.
- Dedicated managed malware scanning service for uploaded medical documents.

## Capacity and calendar update

Verify capacity on staging and production. Check concurrent bookings from two sessions, hospital reassignment, mobile and language layouts. Clinical schedules use manually entered team codes, with no external hospital system sync. Agent provider discovery and zero-output runs require a separate live audit.

## Care records update

The care records update covers parts of B1–B3 and B5–B7. The new ledger records external events only. Rescheduling, clinician corrections and delegated caregiver entry still need work. Cross-role staging, verified source onboarding, provider lifecycle tracking, specialist settlement, email delivery, native review, assistant disambiguation, consent propagation, retention and restore drills remain open.

## Family access and operations extensions

Run the staging walkthrough in the deployment guide. Translation coverage checks apply to catalogued keys, not every literal, notification or clinical text. Native review and further extraction remain. Restore testing covers synthetic database data, not production Auth or object storage. Existing signed report links can last up to 60 seconds after withdrawal. Provider evidence needs staff review. Disputes require external resolution. Existing consultations are not cancelled by closing a listing.

## Interface languages and feedback

Review machine translations with native speakers, particularly clinical and permission wording. The static scan cannot establish coverage of dynamically composed messages. Check every role in staging.

## Care planning and operations update

Verify signed-in handoffs on disposable staging, push receipt, agent output and provider discovery on real sources. Complete translation gaps and native review. Scheduling previews need authoritative dependencies and availability before any automatic rebooking. The printed summary has no shared QR. City maps do not establish provider coordinates.

## Coordination release

The earlier notes about preview-only moves and absent QR access are superseded for the supported scope. Verify the isolated signed-in browser matrix, curate exact branch pins for the remaining hospitals and test notifications on real devices. See the [rollout guide](COORDINATION-ROLLOUT.md).

## [Care tools](CARE-TOOLS.md)

Verify staging accounts and cron delivery, translated copy and actual provider coverage. No automatic payouts, live traffic routing or autonomous clinical changes are included.

## [Workspace rollout](WORKSPACE-ROLLOUT.md)

See the per-item scope matrix. Pending work includes external data quality, localisation, clinical handoffs, live device and staging verification and cross-service integrations.

## Workspace follow-up

Check isolated role accounts, external booking confirmations, provider coverage and translations with native speakers. App session blocking does not globally invalidate authentication tokens. See [deployment and role checks](FOLLOWTHROUGH.md).
