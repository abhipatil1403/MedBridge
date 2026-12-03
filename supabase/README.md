# Realtime workflow activation

Apply `migrations/202612030001_realtime_workflow.sql` to the existing Supabase project before deploying this source revision. The migration runs in one transaction. The REST service key cannot execute schema migrations; use the project's SQL Editor or an authorized database connection.

The migration adds quote verification and RFQ linkage, visa letters, transport fields, sequence-based case numbers, audit triggers, and server-only workflow functions. `compliance_reviews` remains the canonical queue; `compliance_queue` is its compatibility view. It preserves the database's numbered case stages and publishes the underlying tables to Supabase Realtime.

Private records are server mediated. Realtime events go through `/api/realtime`, which sends table invalidations without row contents. Guest access uses an HTTP-only opaque case session. Production ignores unsigned demo identity cookies unless `MEDBRIDGE_ENABLE_DEMO_AUTH=true` is deliberately configured. Signed-in accounts use Supabase Auth and database profile roles.

## Verification status

TypeScript and production builds passed during implementation. The migration has **not** been applied or executed in this session. Starting an isolated PostgreSQL test server and accessing the browser preview were declined. Live multi-tab behavior and visual layouts therefore remain unverified.

## Live acceptance checks

Use test accounts and synthetic records in the project's test environment.

1. Submit a public quote with a new name, email, phone and report. Open its tracker. Check `cases`, its initial `case_messages` row, the Storage object, and `case_documents`. A second guest must not open this case. A failed upload must retain the real case and offer a retry.
2. Keep the coordinator Kanban open. Create another inquiry and confirm it appears without a manual refresh. From Phone Copilot or the case agent, dispatch RFQs. Check their case/hospital links and stage `4_quote_requested`.
3. Keep the provider desk open for the linked hospital. Auto-draft a quote: a `provider_draft` quote should persist. Submit it: the same linked quote becomes `draft` and its RFQ becomes `submitted`. Refreshing must not create sample cases, accounts or consultations.
4. Verify and release the quote. Check `is_verified=true`, status `sent`, and case stage `5_quote_sent`. The patient must not receive unreleased quotes. Accept the verified quote and check `accepted`, stage `6_booking_confirmed`, and one airport pickup plus one interpreter task. Retry acceptance and dispatch: neither should duplicate tasks. Visa status must remain requested until the hospital issues its letter.
5. Confirm a consultation with an actual slot and HTTPS meeting link. Issue a visa letter with an actual document URL. Check the patient portal updates and the persisted `teleconsultations`/`visa_letters` records.
6. Update flight and hotel details. The assigned partner should receive only transport fields, a traveler reference and language. Change Assigned → En route → Completed and confirm the patient itinerary updates. A different partner must not update the task.
7. Approve or reject doctor and hospital compliance reviews. Confirm both directories update; blocked/disputed profiles must disappear. Check canonical audit events: `case_created`, `rfq_dispatched`, `quote_submitted`, `quote_verified`, `booking_confirmed`, `logistics_updated`, `compliance_reviewed`.
8. Interrupt and restore the realtime connection, then switch back to an inactive tab. Confirm state refreshes after reconnect/focus and no medical row payload appears in the event stream.

`node scripts/inspect-runtime-schema.mjs` reads schema metadata without printing credentials or patient records. Its optional `--fixture` writes an ignored schema-only fixture for local diagnostics; it does not reproduce all database constraints or substitute for these acceptance checks.

## Partner applications

Apply `migrations/202612040001_partner_applications.sql` after the workflow migration. The public `/ccp` form writes through `/api/partner-applications`; applicant details are server-only and the admin queue refreshes through the existing realtime invalidation stream. A failed insert returns HTTP 503 and never shows a confirmation. This migration has not been applied to the hosted project in this session.

Patient registration now uses Supabase Auth. Set the production Site URL and allow `https://<your-domain>/auth/callback` in Supabase Auth redirect URLs (and preview domains you explicitly use). Public sign-up always creates a patient profile; staff/provider roles must be provisioned by an administrator.

Care-plan requests save a message to the authorized case. They do not process a payment, issue a receipt, or mark a case paid. A payment gateway must confirm payments separately before activation.

## Auth signup trigger repair

`migrations/202612040002_auth_profile_trigger.sql` fixes PostgreSQL `42804` in the existing `on_auth_user_created` trigger: its metadata role expression returned `text`, while `user_profiles.role` requires `public.user_role`. The repaired function explicitly creates patients, ignores untrusted metadata roles, and preserves existing assigned roles on conflict.

This repair was applied to the hosted MedBridge project through the authenticated SQL Editor on December 4, 2026. A disposable registration against the deployed `/api/auth/signup` returned HTTP 200, created a patient profile, and successfully signed in. Both the test profile and Auth account were removed afterward. The workflow/partner tables from the earlier migrations were also observed in the hosted table editor; this does not verify the full cross-role workflow.

## Sign-in navigation

Password sign-in uses `/api/auth/login` to commit the Supabase session cookies and resolve the destination from the database profile in one request. The browser then performs a fresh document navigation, with a persistent success state and a continuation link while the workspace loads. Both `next` and the earlier `redirect` login parameter are supported; destinations outside the account's workspaces are rejected.

Protected routes verify JWT claims and read database roles, rather than trusting editable Auth metadata. Refreshed cookies are preserved on middleware redirects, and identity/profile reads are deduplicated only within a server render. Loading boundaries cover all six workspaces.

A disposable production-mode HTTP check verified the cookie handoff, authenticated profile, patient workspace rendering, anonymous redirect, and rejection of an external return URL. The fixture was removed after the check.

## Portal accounts

Use the normal `/login` form. An account's role comes from `public.user_profiles`, with `id` equal to its Supabase Authentication user UUID.

| Email                    | Database role       | Portal         |
| ------------------------ | ------------------- | -------------- |
| patient@medbridge.com    | patient             | /patient/cases |
| operations@medbridge.com | coordinator         | /ops/cases     |
| provider@medbridge.com   | provider_owner      | /provider      |
| compliance@medbridge.com | compliance_reviewer | /compliance    |
| partner@medbridge.com    | local_partner       | /partner       |
| admin@medbridge.com      | admin               | /admin         |

`npm run accounts:provision` prints a read-only plan. To create these email-confirmed accounts, set `MEDBRIDGE_ROLE_PASSWORD` in your shell, then run `node scripts/provision-role-accounts.mjs --apply`. Existing passwords are preserved unless `--reset-passwords` is also supplied. The script uses the local Supabase URL and service-role key; it never prints or stores the password in source. The provider account is affiliated with BLK-Max by default; `MEDBRIDGE_PROVIDER_HOSPITAL_ID` selects another existing hospital.

For manual setup in Supabase: create the email/password user in **Authentication → Users → Add user**, confirm its email, then set the matching `user_profiles` row's role to the value above in **Table Editor**. A provider also needs `affiliated_hospital_id`. Setting a role in editable Auth user metadata does not grant portal access. Public signup deliberately creates patients only.

## Portal action handoffs

Patient **Launch Care Assistant** opens the assistant drawer in place; **New Medical Inquiry** opens the existing persisted inquiry workflow. Both use the shared portal-action event contract instead of navigating to a fragment. Legacy `#ai-assistant` / `#care-assistant` and `#new-inquiry` / `#request-quote` deep links are consumed on load. Assistant conversations opened from a patient case retain that case's context, while switching cases resets the conversation context.

Desktop and mobile sidebars omit workspace destinations the signed-in role cannot open. Shared logout reports failures and performs a fresh navigation only after success. Notification read actions, operations stage updates and compliance approvals only show saved state after successful API responses. Companion access requests save a case message for care-team verification; they do not claim to send an invitation or grant access automatically.
