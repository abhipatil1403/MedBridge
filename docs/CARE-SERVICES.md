# Care operations deployment

Apply the existing migrations through 202612240002_inventory_reports.sql first. Run supabase/migrations/202612250001_operations.sql once in the intended Supabase SQL Editor. Test first on a disposable project. The migration creates empty tables, triggers and functions. There is no backfill of provider, financial or clinical records.

```sql
select to_regclass('public.mb_work'), to_regclass('public.mb_pickup'),
 to_regclass('public.mb_privacy'), to_regclass('public.mb_push'),
 to_regprocedure('public.mb_work_write(uuid,jsonb)');
select has_function_privilege('authenticated','public.mb_work_write(uuid,jsonb)','execute') as must_be_false;
select extname from pg_extension where extname='pg_cron';
```

When pg_cron is enabled, check the cleanup job with the first query. Only run the second query if it is missing.

```sql
select jobname,schedule,active from cron.job where jobname='mb-ephemeral';
select cron.schedule('mb-ephemeral','*/10 * * * *','select public.mb_expire_ephemeral()');
```

## Browser push

Run `npx web-push generate-vapid-keys` once locally. Store the public key as NEXT_PUBLIC_VAPID_PUBLIC_KEY and the private key as VAPID_PRIVATE_KEY. Set VAPID_SUBJECT to mailto followed by a colon and the monitored contact email. Keep the private key in server environment settings only. Set these before the Vercel build. Retain the existing CONSULTATION_CRON_SECRET and authenticated POST schedule for /api/consultations/reminders. Each run checks ten pending subscriptions, with up to three attempts per pending event. Notifications are coalesced and contain no case details. Only supported Chrome, Firefox and Apple endpoints are accepted.

In Care operations enable push on a private device, grant permission and wait for the next reminder run. The worker response includes push.configured and push.sent. A sent count measures push service acceptance. Verify browser receipt separately. Disable on shared devices. Push is optional for other workflows.

## Role checks

Use separate accounts at /workspace/care-services. The original /workspace/operations staff route is unchanged.

- Doctor submits a guide with a source. A different doctor profile reviews it. Check /treatments for approved guides and withdraw test content. Verify both doctors and medical accuracy separately.
- Hospital confirms a verified admission and allocates a unique ward/bed label. Check the patient record and attempt a duplicate assignment. Discharge should release the allocation. The allocation is internal to MedBridge.
- An approved transport partner registers a vehicle. Admin verifies its documents independently and approves. Assign an active pickup to that driver's own partner account. Start the trip, issue a code and refresh the patient's Care operations page. Check the registration before giving the driver the six digits. Five failures lock verification until the ten-minute expiry. With an approved vehicle or issued code, completion requires verification. Legacy assignments without either retain manual completion.
- Doctor opens a completed consultation and assigns a programme. Patient records daily pain and mobility scores. Doctor reviews the entries and completes the programme. UTC dates govern duplicate checks. Exercise instructions and progress remain in Service desk.
- In Care journey read an English image or PDF quotation. Confirm values against the original. Text extraction stays in the browser and does not write verified hospital prices.
- Admin records a settlement in Service desk. Enter the same external reference and net amount from the bank statement in Care operations. A mismatch must fail. A match creates one printable settlement record for the partner. This does not issue a tax invoice or transfer funds.
- Patient opens Task inbox, New request, Account closure. An unchecked removal box sends an information request. Use only disposable accounts to test removal. Admin verifies identity and outstanding obligations before confirming removal. This disables the patient profile, withdraws public reviews, removes subscriptions and requests Supabase Auth soft deletion. If Auth fails, resolve the error and retry from the admin screen. Clinical records, vault objects, case copies, audit history, financial records and backups require their own reviewed retention process.
- In Agent operations, Provider candidates, use Import city centres with up to 20 rows of City,latitude,longitude. Use public centres only. Queue research. Each sample has a 25-record cap and existing review rules. A map listing must never be treated as proof of an individual specialist's credentials.
- Try assistant phrases such as “register vehicle”, “record daily assessment”, “write condition guide” or “assign rehabilitation programme”. Ambiguous choices require a visit or programme selection in the workspace.

## Verification

Run npm ci, node scripts/sync-ocr-assets.mjs, npm test, npx tsc --noEmit, node scripts/test-partner-schedule.mjs and npm run build. The database test requires the PostgreSQL command line binaries. Run node scripts/check-operations-browser.mjs with Chrome installed. It uses real OCR and forms, with a local API fixture.

For the live browser test, create a separate staging project with English test accounts and a single patient travel-change route assigned to the test coordinator. Keep Playwright storage states outside the repository, using patient.json, other.json (another patient), coordinator.json, case_manager.json, provider_owner.json, doctor.json, local_partner.json, admin.json, compliance_reviewer.json and family_co_decider.json. Use Playwright codegen with --save-storage for each staging sign-in, including MFA. Set MB_TEST_STATES to that private directory, MB_TEST_PROJECT to disposable and MB_TEST_ORIGIN to the staging HTTPS origin without a trailing slash. Run node scripts/check-roles-browser.mjs. This creates a test request, reply, notifications and audit records. Revoke the sessions after testing. Never commit or share storage states.
