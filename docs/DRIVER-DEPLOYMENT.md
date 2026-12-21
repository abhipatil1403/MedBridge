# Driver rollout

Use disposable staging first. Apply after 202612250001_operations.sql. No new service or API keys are needed. Back up the database using your existing procedure.

1. In PowerShell at the repository root, copy the entire migration.

```powershell
Get-Content -Raw -LiteralPath .\supabase\migrations\202612260001_driver.sql | Set-Clipboard
```

2. In the intended Supabase project's SQL Editor, paste and run once as the database administrator. If using migration tooling instead, apply the file once through that tooling. Do not run both paths. Check these results in a separate query.

```sql
select 'driver'::public.user_role,
 to_regclass('public.mb_driver_dispatch') as assignments,
 to_regclass('public.mb_driver_events') as audit,
 has_function_privilege('authenticated','public.mb_dispatch(uuid,jsonb)','execute') as browser_must_be_false,
 has_function_privilege('service_role','public.mb_dispatch(uuid,jsonb)','execute') as server_must_be_true;
```

3. Deploy the application. Create a fresh dedicated account through the existing sign-up flow, verify email ownership and confirm the profile has never been used for patient care. Only the administrator should run this query. Substitute the verified new user's UUID. Expect exactly one row. Never repurpose an existing patient or staff account.

```sql
update public.user_profiles p set role='driver'
where p.id='<fresh-user-uuid>'::uuid and p.is_active and p.role='patient'
and p.affiliated_doctor_id is null and p.affiliated_hospital_id is null
and not exists(select 1 from public.cases c where c.patient_id=p.id)
returning id,role;
```

4. Sign out and back in. Confirm /driver opens and /partner, /admin, /workspace/care-services and /ai redirect away. An unassigned driver should see no transfers.
5. Use separate synthetic accounts. Have staff assign an airport pickup or hospital transfer to an approved Transport owner. Register a vehicle in Care operations and approve it as admin. In the owner's Care operations choose the unexpired approved vehicle, enter the driver's email and assign. Refresh /driver. Verify a second driver sees nothing. Remove the assignment and confirm a stale driver action fails. Assign again.
6. Start the trip as driver. Send the pickup code. The patient refreshes Care operations to view the code and vehicle. After confirming the vehicle at pickup, the patient gives the code to the driver. Test a wrong code first, then the correct one. Complete the transfer. Verify the trip leaves the active list and the patient receives an update.

```sql
select action,count(*) from public.mb_driver_events group by action;
select count(*) as active_delegations from public.mb_driver_dispatch;
```

For recovery, remove the delegation in Care operations and disable the driver profile if needed. The transport owner can resume the existing workflow. Revert the application deployment if necessary, leaving existing records and the enum intact. Correct database issues with a forward migration. An unverified pickup code is invalidated when the delegation is removed. Do not share codes in support tickets.

This release covers trip status and pickup verification. It does not provide driver payroll, shift scheduling or independent driver location sharing.
