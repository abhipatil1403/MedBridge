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
5. Apply the shift and fee extension below before assigning new transfers.

## Shifts and payouts

Use this query first. A null result means the corresponding schema is absent.

```sql
select to_regclass('public.mb_driver_dispatch') as dispatch,
       to_regclass('public.mb_shifts') as shifts,
       to_regprocedure('public.mb_dispatch_base(uuid,jsonb)') as base;
```

If dispatch is absent, apply the first migration above and wait for it to commit. If dispatch exists and both shifts and base are absent, apply the following migration once. If all three exist, skip installation and verify. If only one extension object exists, investigate migration history first.

```powershell
Get-Content -Raw -LiteralPath .\supabase\migrations\202612270001_driver_ledger.sql | Set-Clipboard
```

Run in Supabase SQL Editor, then deploy the matching app immediately. Earlier clients cannot assign new trips without an accepted shift. Existing assignments stay usable and receive no invented fee. Resolve them individually before rollout if a fee is required. Do not replay migrations. For migration tooling, reconcile the remote migration history first.

### Staging walkthrough

1. Use an approved Transport partner, a fresh driver as described above, staff and a synthetic patient. The transport owner registers a vehicle and the administrator approves it. Staff assign a scheduled airport pickup or hospital transfer to the owner.
2. As owner, open /workspace/care-services and offer the driver a shift by email. Start and end are Indian Standard Time. Start within the next 180 days and limit duration to 24 hours. Include the scheduled transfer time. The end time is excluded.
3. Refresh /driver. Accept the offer. Overlapping accepted shifts are rejected. Either party can cancel a free shift. The owner must release open assignments first. A verified pickup cannot be released through this control.
4. Refresh the owner page, select the accepted shift, choose the approved vehicle, enter the agreed fee in INR and assign. Only matching shifts appear. Try a second driver account and confirm no access. Before pickup try removing the driver and using a stale action. Reassign. Exact duplicate driver or vehicle start times are blocked. Check travel duration manually between different times.
5. Driver starts the transfer and requests a code. Patient opens Care operations to check the vehicle and shares the code after meeting the driver. Try an incorrect code and then the correct one. Complete the trip and check for a due amount on both dashboards.
6. The owner pays outside the application and records a unique reference (4–64 letters, digits, dots, slashes, underscores or hyphens, starting with a letter or digit). Never enter account details. The driver confirms receipt or disputes. For a dispute the owner investigates and records a corrected, distinct reference if warranted. Do not send money again just to clear a dispute. Received totals require driver confirmation. Print a statement from the dashboard. This is an operational ledger, separate from partner settlements and payroll.
7. Run the blocks in supabase/verify-free-operations.sql separately. Expect false, true, false for the privilege checks and matching aggregated counts. Only run cron and agent blocks where configured.

### Recovery

If the extension transaction fails, roll back the failed transaction and investigate before retrying. After a successful migration, pause new offers and assignments during recovery. Keep financial history, shift data and both RPCs intact. Use a correcting forward migration. Do not restore grants to the base function. Prior application versions cannot create shift-backed assignments. Disable a compromised driver immediately and have operations staff resolve any in-flight transfer.
