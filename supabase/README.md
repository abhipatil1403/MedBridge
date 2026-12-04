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

## Private report uploads and production portal behavior

Report files (PDF, PNG, JPG, TXT; up to 20 MiB each) are uploaded directly from the browser to the private `case-vault` bucket using a path-specific signed upload token. `/api/quotes/free-quote` receives small JSON metadata and creates the real case first. Upload preparation authorizes access to that case, and completion verifies an expiring HMAC receipt and the stored object's actual size before adding a document. A report failure retains the case and displays an upload warning with a tracker link; resubmitting the inquiry is not necessary. Existing Supabase public URL/anon key and server-only service-role key are used. No new Vercel environment variable or beta body-limit opt-in is needed. Keep Storage's global/bucket file limit at least 20 MiB and keep the bucket private.

The live database accepts `medical_report`, `passport`, `visa_invitation`, `itemized_quote`, and `discharge_summary` as document categories. Imaging, lab, prescription and other report labels map to `medical_report`; they must not be inserted directly as unsupported categories. The deployed check constraint was inspected in SQL Editor. No category migration is required.

The patient vault contains saved case documents only. Passport, flights, arrival dates and budgets are not populated with demonstration data. `routine` is an administrative standard queue default, displayed as such; it is not a clinical assessment. New cases correctly begin with no visa invitation. Acceptance of a verified quote requests an invitation; only the booked hospital can issue it, and a downloadable invitation appears only after issuance. Clinical and admission statements must come from actual records.

Every authenticated role may subscribe to notification invalidations. Compliance and ground partner roles remain excluded from case subscriptions; their own dashboards subscribe to their permitted review/logistics tables. SSE sends table invalidations only, never clinical row data. Focus refresh and a 30-second foreground reconciliation recover missed updates. All six workspaces share retryable error boundaries, readable forms, file-picker buttons and editorial typography.

Regression checks: `npx tsx --test scripts/deployment-workflow.test.ts scripts/portal-actions.test.ts scripts/auth-navigation.test.ts scripts/signup-errors.test.ts scripts/editorial-ui.test.tsx`, then `npm run build`. Deployment verification should include a 6 MiB and 20 MiB direct upload, signed download, provider quote submission, coordinator verification, patient acceptance, partner status transition and a real realtime invalidation. Use clearly marked synthetic fixtures and remove them after testing.

## Workflow status alignment

`migrations/202612040003_workflow_status_alignment.sql` was applied to the hosted project on December 4, 2026. It repairs the atomic quote RPC to write `quote_submitted` (the live `quote_requests` constraint rejects `submitted`) and permits the RPC's private `provider_draft` state in `quotes`. The message check also retains all original sender kinds while allowing the application’s hospital-desk and assistant identifiers; this fixes quote and visa transactions that previously rolled back when writing their timeline messages. Existing function grants are preserved. Provider patient joins explicitly select the patient foreign key, rather than the ambiguous coordinator/case-manager relationships. Ground logistics uses the existing canonical `assigned` → `en_route` → `completed` statuses, with `delayed` for exceptions; the task route accepts the former `in_progress` input as an alias and stores `en_route`. No changes to existing case records are necessary.

For the cross-role integration check, set `VERIFY_BASE_URL` (defaults to `http://localhost:3100`) and `MEDBRIDGE_ROLE_PASSWORD` in your shell, then run `node scripts/verify-deployment-workflow.mjs`. It signs in the six existing role accounts, creates clearly marked synthetic case/file/task/notification fixtures, checks the real workflow and removes its fixtures in `finally`. It requires the existing server-only Supabase service key for fixture cleanup and must run from the repository root. `VERIFY_SKIP_UPLOADS=1` omits the two large transfers when only workflow transitions changed. Credentials are never printed or stored by the script.

## Account profile and navigation

`/profile` renders the authenticated account on the server, with the same editorial layout as the public pages. Personal details come from the saved profile and a provider's hospital name comes from its actual affiliation. The page does not invent companions, medical hubs, passport nationality, accreditations, availability or visa guarantees. Companion support links to the existing case-based Family Access request flow; it does not claim that access has been granted.

Authenticated accounts have a role-aware Dashboard shortcut between Compare and the account menu. It remains accessible as a labeled icon on small screens. Account menus omit workspaces rejected by the signed-in role.

Patient export and deletion-review routes resolve the account through verified session identity. They do not accept a user ID from demo cookies or fall back to another patient. Exports scope records to the account's own cases, exclude guest access tokens and unreleased quotes, and use private/no-store responses. A deletion review is confirmed only after its real audit entry is saved; submitting the request does not erase records or promise a completion deadline.

Account regression checks: `npx tsx --test scripts/profile-settings.test.tsx` (included alongside the existing portal test suite).

### Workspace navigation and review UX

All six role workspaces share the same responsive navigation, header, forms and type hierarchy. Sidebar directories and planning tools render as components under `/<workspace>/tools/*`; hospital and specialist detail links stay in that route. Admin case management, call intake, profile reviews and transport run under `/admin/*`, using the existing role checks and APIs. Patient and Operations case details include a scoped case list and an explicit “All cases” link.

Operations starts with the searchable case queue; stage grouping is optional. Follow-up tasks use actual quote requests and transport records. Duplicate inquiry checks require choosing a real case. Compliance uses a selectable review queue with editable, reviewer-approved wording; suggested text is previewed before it can be saved. Provider sections are addressable tabs backed by their existing hospital-scoped data and update APIs. Partner assignments use cards on narrower screens.

Run read-only workspace/session checks with `MEDBRIDGE_ROLE_PASSWORD` in the environment:

```powershell
node scripts/verify-workspaces.mjs
```

Set `VERIFY_BASE_URL` for a deployed environment. `scripts/workspace-navigation.test.ts` covers scoped destinations, admin detail routes and selected navigation. The existing deployment workflow verifier also checks case switching and admin case detail with disposable fixtures.

### Navigation without full-page loading screens

Route-level `loading.tsx` replacements have been removed across the app. During client navigation, the existing page remains visible while the next route is prepared; only the selected link shows pending feedback. Sign-in keeps its form visible and disables/spins the submit button until the authenticated navigation starts. Assistant requests and operations tools also keep progress on their action buttons and open results after successful completion.

Independent case, provider and compliance queries run concurrently after authorization, retaining the existing ownership/hospital filters. The public navigation component does not mount or fetch account state inside role workspaces.

Workspace tab buttons update the URL through Next-integrated browser history because their data is already present; tab changes do not refetch the server page.

### Role handoffs and review decisions

Apply `migrations/202612040004_role_workflows.sql` after the earlier workflow migrations. It adds specialist descriptions and review submission metadata, and installs service-role-only actions for assignment and review. Existing assignments are preserved.

Confirmed bookings create travel tasks awaiting staff assignment. Operations → Transport and Admin → Transport let staff choose an active ground partner, enter a real schedule and save travel instructions. Partner accounts see only their own assignments and can report progress. No partner, arrival date or payout is invented.

New specialists and edited profile information enter the compliance queue and are held from public listings pending a decision. A reviewer can approve, revise or block; revisions update the actual profile. Patient feedback is a separate submission kind and cannot change hospital verification or profile text. Account requests retain a review history and notify the patient; recording a decision does not silently delete an account.

Admin opens actual hospital workspaces by selecting a hospital, sees registered role profiles, and can decide partner applications. Application approval records a decision; a staff account still needs provisioning before it can receive assignments. Recovery check-ins are saved case messages visible to the treating hospital and care team, with provider replies returned to the patient.

The assistant keeps up to 20 conversations on the current browser, separated by account and case. Closing the drawer preserves the active conversation; New chat retains earlier conversations in History. Each conversation can be deleted from History.

`scripts/verify-deployment-workflow.mjs` exercises these handoffs through the real APIs with disposable fixtures, including assignment restrictions, profile revisions, recovery replies, feedback and account-request decisions. `scripts/search-history.test.ts` covers catalogue suggestions and conversation persistence.

### Expanded landing page and lifetime recovery

The landing page describes planning, treatment and lifetime recovery communication. The recovery endpoint accepts safe nonnegative day counts without a fixed ten-year expiry; the patient form also has no week-based upper limit. Closed cases remain available for check-ins, with the existing case ownership and treatment-stage checks. Clinical consultations and other provider services remain separately arranged and quoted.

The patient-journey examples in `src/data/landing-page.ts` are seeded editorial fixtures, visibly marked illustrative, and do not create patient accounts or medical records. Hospital counts, specialist cards and indicative procedure prices come from the visible public catalogue. There is no search-frequency ranking or invented patient review score.

Run `node scripts/verify-landing.mjs` for read-only section, catalogue-link and WebP checks. Set `VERIFY_BASE_URL` for production. The image filenames, ratios and prompts are documented in `public/images/ASSET-GUIDE.md`; the prebuild/predev asset scan picks up newly supplied destination and procedure artwork automatically.
