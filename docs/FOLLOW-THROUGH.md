# MedBridge rollout and acceptance checks

Apply the partner schedule, journey and service desk migrations first. Run 202612240001_follow_through.sql and 202612240002_inventory_reports.sql in order, once each. The second migration expects the existing agent provider pipeline. Deploy the matching portal after both commits. Neither file imports patient records.

Check the installed objects in Supabase SQL Editor.

```sql
select to_regclass('public.mb_routes'),to_regclass('public.mb_inbox'),
 to_regclass('public.mb_blackouts'),to_regclass('public.mb_agent_report'),
 to_regprocedure('public.mb_request(uuid,jsonb)'),
 to_regprocedure('public.mb_pause_resource(uuid,jsonb)');
select has_function_privilege('authenticated','public.mb_request(uuid,jsonb)','execute') as should_be_false;
select extname from pg_extension where extname='pg_cron';
```

With pg_cron installed, check the scheduled reminder job. If pg_cron was installed later, register the job once with the second query.

```sql
select jobname,schedule,active from cron.job where jobname='medbridge-task-reminders';
select cron.schedule('medbridge-task-reminders','15 6 * * *','select public.mb_remind_tasks();select public.mb_remind_desk()');
```

The job runs at 06:15 in the scheduler timezone. Due task notifications are sent once to active assignees. Visa and claim reminders use the latest entry for each reference. Clinical reminders use the review date. Check notifications in a test account.

## Automated checks

Run npm test, npx tsc --noEmit and node scripts/test-partner-schedule.mjs. The last command needs PostgreSQL binaries on PATH and uses a temporary local database.

For a disposable staging project only, scripts/check-inbox-live.mjs uses three signed-in test sessions. Set MB_TEST_PROJECT to disposable and MB_TEST_ORIGIN to the exact staging origin. Supply MB_TEST_PATIENT, MB_TEST_OTHER and MB_TEST_COORDINATOR as private Cookie header values in your local test environment. Supply MB_TEST_CASE_ID and MB_TEST_COORDINATOR_ID for a new assigned case owned by the first patient. Use the coordinator profile ID. Never commit cookies or post them in chat. Run node scripts/check-inbox-live.mjs and revoke the test sessions afterwards. This writes a test request, notification and audit records. It checks HTTP and rendered HTML. It does not emulate browser interactions.

## Browser acceptance in separate test accounts

1. Patient opens Care journey, selects a case with two verified quotes, prioritises city and sets a maximum budget. Confirm expired quotes are flagged and excluded in strict mode. Export CSV and check that currencies stay separate.
2. Send a clarification. Only the intended hospital account should respond. Close it as the patient. Submit an admission checklist as the hospital and answer it as the patient.
3. On a completed visit, assign an exercise as the doctor. Record progress as the patient and review the completion count as the doctor. Check that an unrelated patient cannot access the task.
4. As a patient, create an anonymous public review and grant publication consent. Admin moderates it. Confirm publication on /patient-stories and disappearance after withdrawal and a fresh page load.
5. As a partner block a resource for two weeks in Service desk. Attempt an overlapping reservation and verify rejection. Remove the block and try again. Flight itineraries are independent of internal resource availability.
6. With a transfer en route, send a pickup confirmation request. Respond as the assigned partner. Complete the trip and check that partner access expires.
7. In the assistant try “show my pending tasks”, “request travel change” and “send rehabilitation plan” with the corresponding roles. Confirm no request is written until the form is submitted.
8. Admin opens Catalogue coverage, bookings and agent results. Compare city counts, output links and recorded external settlements against source records. Missing links alone do not establish no work.
9. Check mobile layouts, keyboard access, translated task labels and right-to-left display. Review translation quality with fluent speakers.

## Boundaries

Requests are human handoffs. They do not allocate physical beds, issue clinical documents, verify pickups by OTP, execute travel changes, submit government applications, delete accounts or move money. Ratings and approved text reviews are separate. Withdrawal removes public visibility while retaining internal audit records. No clinical decision engine or new paid integration is included.
