# Care assistant workspace

`/ai` and every `/api/ai/*` endpoint require a real Supabase session and an active profile. Demo identity cookies do not grant AI access. Sign-in, signup and email confirmation preserve an authorised `/ai` destination.

The pop-up and full workspace share Supabase conversations. The account can rename or delete its conversations. Earlier browser chats for that account are imported idempotently; guest and other-account storage keys are ignored. Imported messages are marked as historical, with unknown original dates. Deleting a conversation retains any transcript already shared with the care team.

The model can call bounded tools for published treatments, hospitals, specialists, the account’s own case list, planning costs, the user's own case, released quotes and internal navigation. It cannot choose a different patient's identity, read staff contacts or access hospital margins. Clinical, urgent, legal-exception and human-help requests save real coordinator handoffs. Emergency responses direct the patient to local emergency services without waiting for a coordinator.

Operations and Admin receive handoffs through the existing Supabase-backed realtime invalidation stream. The desk displays the shared conversation, report text, request summary and pending/claimed/resolved status. Claiming and replying are transactional; another coordinator cannot silently take an already claimed request. Approved hospital dispatch uses the existing case workflow and provider queue.

PDF/JPG/PNG reports upload directly to the private `case-documents` storage bucket, up to 20 MB, using signed, case-bound receipts. PDF text extraction uses a packaged worker. English image OCR runs in the browser using Tesseract; its runtime is generated into ignored `public/ocr/` at build time. Unreadable scans remain available for human review. The assistant never infers findings from a filename or PDF binary fragments.

Provider draft assistance copies only the affiliated hospital's matching published package and real roster. Missing prices, stay lengths and exclusions require hospital input. Patient quote comparisons retain unpriced exclusions as unknown rather than inventing adjusted totals.

Recovery scheduling requires a patient-owned case after treatment starts and a patient-entered treatment date. Milestones are 7, 30, 90, 180 and 365 days, with a new annual milestone after each annual submission. Matching measurement names/units with changes of at least 20%, or an explicit patient review request, generate a care-team handoff. This is a review flag, not a diagnosis or a clinical normal range.

The `medbridge-recovery-reminders` Supabase Cron job runs daily at 08:00 UTC. It inserts reminders for due check-ins, at most once per seven days for an unanswered milestone. It requires no Vercel cron secret. Account exports include AI conversations, handoffs and recovery entries.

## Deployment

Apply the repository's existing schema migrations, followed by `202612050003_ai_workspace.sql` through `202612050006_ai_history_import.sql`, before deploying this code. These have been applied to the connected project. RLS restricts new private tables to their owners; authorised coordinators/admins can read the handoff desk through a narrow role-check function.

Existing Supabase URL/anon/service-role and `GROQ_API_KEY` settings are reused. Optional `NEXT_PUBLIC_CARE_WHATSAPP` must contain a verified public care-desk phone number with country code. Without it, the product uses working in-app case messages and does not show a dead WhatsApp action. Opening WhatsApp prepares a message; it does not send one automatically.

## Verification

`npm run build` prepares the OCR assets and builds all routes. Unit coverage is in `scripts/ai-workspace.test.ts`, alongside the existing test suite. With `MEDBRIDGE_ROLE_PASSWORD` set, `node scripts/verify-ai-system.mjs` exercises real sessions, two-account isolation, native RLS, streamed tools, historical chat import, coordinator replies, uploads, PDF extraction and recovery continuation. It creates only synthetic fixtures and removes them in `finally`. `VERIFY_BASE_URL` defaults to `http://localhost:3100` and can target the deployment.

Implementation references: [Supabase Cron](https://supabase.com/docs/guides/cron), [PDF worker packaging](https://github.com/mehmet-kozan/pdf-parse/blob/main/docs/troubleshooting.md), and [Tesseract worker configuration](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md).

## Search and response reliability

Hospital matching uses public hospital details, linked published specialist profiles and permitted package records. Clinical synonyms such as cardiac/cardio/heart and knee/orthopedics are matched against that evidence. A generic accreditation request accepts listed JCI/NABH/NABL; an explicit accreditation remains a filter. The server ignores an invented city and derives explicit spending limits from the patient’s request. A budget match requires a matching published package; missing prices do not establish affordability.

Common read requests are grounded in the catalogue before response generation. Case listing queries the authenticated owner even when the conversation has no selected case. Requested comparison countries are retained without adding unrelated destinations. Cards contain the facts once, with a short accompanying answer. Completed activity metadata stays in saved history while the conversation UI displays “Care assistant”. Model timeouts, invalid tool generations and empty truncated replies have bounded recovery; successful search cards survive a failed follow-up model call.

The launcher invitation is dismissed for the current browser session. It invites the user to open the assistant without automatically opening a chat or bypassing sign-in.
