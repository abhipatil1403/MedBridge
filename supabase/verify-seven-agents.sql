-- READ ONLY. Run each numbered block separately in Supabase SQL Editor.
-- Do not export patient message bodies, contacts, session secrets or credentials.

-- 1. Worker, pause and enabled-agent checks.
select now() as checked_at,id,status,heartbeat_at,now()-heartbeat_at as heartbeat_age
from public.agent_ops_workers where id='serverless';
select paused from public.agent_ops_settings;
select id,enabled,interval_seconds from public.agent_ops_agents order by id;
select jobname,schedule,active from cron.job where jobname='medbridge-agents-free';
select day,runs,reserved_ms,cpu_ms,lease_until from public.agent_ops_free_runtime;

-- 2. Latest job versus latest COMPLETED job, with linked output counts.
-- Older completed jobs are not evidence that a newly queued job finished.
select a.id as agent,a.enabled,
 j.id as latest_job,j.status,j.error_code,j.started_at,j.finished_at,
 done.id as last_completed_job,done.finished_at as last_completed_at,done.summary,
 (select count(*) from agent_ops_actions x where x.job_id=j.id) as latest_job_drafts,
 (select count(*) from agent_ops_run_outputs x where x.job_id=j.id) as latest_job_findings_and_evidence,
 (select count(*) from agent_ops_provider_candidates x where x.job_id=j.id) as latest_job_new_candidates
from agent_ops_agents a
left join lateral(select * from agent_ops_jobs where agent_id=a.id order by created_at desc limit 1) j on true
left join lateral(select * from agent_ops_jobs where agent_id=a.id and status='succeeded' order by finished_at desc limit 1) done on true
order by a.id;

-- 3. Research: source results, candidates and evidence freshness.
select name,kind,enabled,last_fetched_at,next_fetch_at,last_error,failures,usage_date,usage_count,requests_per_day
from agent_ops_sources order by kind,name;
select record->>'discovery_city' as city,status,count(*) from agent_ops_provider_candidates group by 1,2 order by 1,2;
select id,review_status,fetched_at from agent_ops_evidence order by fetched_at desc limit 10;
select id,status,error_code,jsonb_object_keys(checkpoint) as saved_step
from agent_ops_jobs where agent_id='research' and status in ('queued','running') order by id;

-- 4. Content: actual persisted draft, independently of the run summary.
select id,job_id,status,quality->>'model' as drafting_mode,
 quality->>'pass' as quality_pass,quality->'issues' as issues,
 length(payload->>'body') as body_characters,created_at
from agent_ops_actions where agent_id='content' order by created_at desc limit 10;
select id,status,cardinality(evidence_ids) as evidence_count from agent_ops_briefs order by created_at desc limit 10;
select id,slug,published_at from agent_ops_publications order by published_at desc limit 10;

-- 5. Outreach: exact campaign/contact matching without exposing contact details.
select c.id,c.name,c.status,c.audience_kind,c.country,count(p.id) as eligible_contacts
from agent_ops_campaigns c left join agent_ops_contacts p
 on p.kind=c.audience_kind and p.outreach_allowed and p.suppressed_at is null
 and (c.country is null or p.country=c.country)
group by c.id,c.name,c.status,c.audience_kind,c.country order by c.name;
select id,job_id,status,length(payload->>'body') as body_characters,created_at
from agent_ops_actions where agent_id='outreach' order by created_at desc limit 10;

-- 6. Finance: do not manufacture a debt/payment just to pass a test.
select count(*) as eligible_consultations from teleconsultations
where workflow_state='awaiting_payment' and status<>'cancelled';
select direction,count(*) as due_recorded_obligations from agent_ops_ledger
where status='open' and due_at<=now() group by direction;
select id,state,last_seen_at from agent_ops_findings where agent_id='finance' order by last_seen_at desc limit 10;
select id,status,created_at from agent_ops_actions where agent_id='finance' order by created_at desc limit 10;

-- 7. Care enquiries: count current patient-last conversations without exposing messages.
select count(*) as patient_last_open_cases
from cases c join user_profiles p on p.id=c.patient_id and p.is_active
join lateral(select sender_type from case_messages where case_id=c.id and sender_type<>'system' order by created_at desc limit 1) m on true
where c.stage<>'10_closed' and m.sender_type='patient';
select count(*) as open_handoffs from escalations where status in ('open','claimed');
select id,state,last_seen_at from agent_ops_findings where agent_id='enquiries' order by last_seen_at desc limit 10;
select id,job_id,status,created_at from agent_ops_actions where agent_id='enquiries' order by created_at desc limit 10;

-- 8. Partner success: eligible data is not automatically an overdue condition.
select count(*) as new_enquiries from partner_service_enquiries where status='new';
select count(*) as overdue_ground_tasks from logistics_tasks
where status in ('assigned','en_route','delayed') and (status='delayed' or scheduled_at<now());
select id,state,last_seen_at from agent_ops_findings where agent_id='partners' order by last_seen_at desc limit 10;

-- 9. Quality: real blocked work and stale/unhealthy sources are sufficient inputs.
select count(*) as blocked_or_uncertain_actions from agent_ops_actions
where status in ('failed','unknown') or (status='proposed' and quality->>'pass'='false');
select count(*) as unhealthy_or_expired_sources from agent_ops_sources
where enabled and (terms_reviewed_at<now()-interval '90 days' or failures>=3);
select id,state,last_seen_at from agent_ops_findings where agent_id='quality' order by last_seen_at desc limit 10;

-- 10. Exact output snapshots from recent runs; titles/details can be viewed in the admin UI.
select j.agent_id,o.job_id,o.kind,o.ref
from agent_ops_run_outputs o join agent_ops_jobs j on j.id=o.job_id
order by j.created_at desc limit 50;
select job_id,step,level,message,created_at from agent_ops_events
where level='error' order by created_at desc limit 20;
