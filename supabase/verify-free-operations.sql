-- Run these read-only blocks separately as administrator. Returns no contacts, codes or payment references.
-- Run this first statement alone. NULL indicates a missing object, never a permission pass.
with functions as (
 select to_regprocedure('public.mb_dispatch(uuid,jsonb)') as dispatch_fn,
        to_regprocedure('public.mb_dispatch_base(uuid,jsonb)') as base_fn
)
select to_regclass('public.mb_driver_dispatch') as dispatch_table, dispatch_fn, base_fn,
 to_regclass('public.mb_shifts') shifts,to_regclass('public.mb_driver_fees') fees,
 to_regclass('public.mb_driver_history') history,
 has_function_privilege('authenticated',dispatch_fn::oid,'execute') as browser_must_be_false,
 has_function_privilege('service_role',dispatch_fn::oid,'execute') as server_must_be_true,
 has_function_privilege('service_role',base_fn::oid,'execute') as bypass_must_be_false
from functions;

select state,count(*) shifts from public.mb_shifts group by state;
select state,count(*) trips,sum(amount) amount_inr from public.mb_driver_fees group by state;
select count(*) as legacy_or_unpriced_assignments from public.mb_driver_dispatch d
 left join public.mb_driver_fees f on f.task=d.task where f.task is null;
select count(*) as pending_push,
 count(*) filter(where attempts>=3) as needs_retry
 from public.mb_push where pending is not null;

-- Requires pg_cron. A successful scheduled invocation alone cannot prove delivery.
with expected(name) as (values ('mb-ephemeral'),('medbridge-task-reminders'),('medbridge-patient-reminders'),
 ('medbridge-recovery-reminders'),('medbridge-consultation-reminders'),('medbridge-agents-free'))
select e.name,coalesce(j.active,false) as active,j.schedule,recent.status,recent.end_time
from expected e left join cron.job j on j.jobname=e.name
left join lateral (select status,end_time from cron.job_run_details d where d.jobid=j.jobid order by d.runid desc limit 1) recent on true;

-- Requires agent-ops schema. A zero output count can reflect missing inputs.
select a.id,a.enabled,j.status,j.error_code,j.finished_at,
 (select count(*) from public.agent_ops_actions x where x.job_id=j.id) drafts,
 (select count(*) from public.agent_ops_run_outputs x where x.job_id=j.id) findings,
 (select count(*) from public.agent_ops_provider_candidates x where x.job_id=j.id) candidates
from public.agent_ops_agents a left join lateral (
 select id,status,error_code,finished_at from public.agent_ops_jobs where agent_id=a.id order by created_at desc limit 1
) j on true order by a.id;
select kind,count(*) as sources,count(*) filter(where enabled) as enabled,
 count(*) filter(where enabled and last_error is not null) as unhealthy,
 max(last_fetched_at) as latest_fetch from public.agent_ops_sources group by kind;
