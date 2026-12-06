alter table public.consultation_email_queue drop constraint if exists consultation_email_queue_status_check;
alter table public.consultation_email_queue add constraint consultation_email_queue_status_check check(status in ('pending','sending','sent','skipped','failed','unknown'));
-- Delivery may be uncertain after SMTP acceptance. Never automatically resend an expired sending lease.
create or replace function public.mb_consult_claim_mail() returns setof public.consultation_email_queue language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update consultation_email_queue set status='unknown',lease_until=null,last_error='Worker lease expired during SMTP delivery; review before retrying' where status='sending' and lease_until<now();
 return query with due as (select id from consultation_email_queue where status='pending' and due_at<=now() order by due_at for update skip locked limit 5)
 update consultation_email_queue q set status='sending',attempts=attempts+1,lease_until=now()+interval '2 minutes' from due where q.id=due.id returning q.*;
end $$;
-- Recheck hospital quotation delegation inside the database workflow itself.
do $$ declare definition text; begin
 select pg_get_functiondef('public.mb_workflow(text,uuid,jsonb)'::regprocedure) into definition;
 definition:=replace(definition, 'select * into strict r from public.quote_requests where id = (p_payload->>''requestId'')::uuid for update;', 'select * into strict r from public.quote_requests where id = (p_payload->>''requestId'')::uuid for update;
 if not exists(select 1 from public.user_profiles x where x.id=p_actor and x.is_active and (x.role in (''admin'',''coordinator'',''case_manager'') or (x.role=''provider_owner'' and x.affiliated_hospital_id=r.hospital_id) or exists(select 1 from public.staff_permissions g where g.user_id=x.id and g.hospital_id=r.hospital_id and g.capability=''quotes'' and g.is_active))) then raise exception ''Hospital quotation access required''; end if;');
 execute definition;
end $$;
-- Trigger-driven next steps for current cases are created only once, with the same visible rules as new cases.
update public.cases set assigned_coordinator_id=assigned_coordinator_id where stage<>'10_closed';
create or replace function public.mb_service_readiness() returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('consultationWorkerLastHttp',(select max(created) from net._http_response where status_code=200),'consultationWorkerFailures2h',(select count(*) from net._http_response where created>now()-interval '2 hours' and (status_code<>200 or timed_out)),
 'overdueEmails',(select count(*) from consultation_email_queue where status='pending' and due_at<now()-interval '10 minutes'),
 'uncertainEmails',(select count(*) from consultation_email_queue where status='unknown'),
 'failedEmails',(select count(*) from consultation_email_queue where status='failed'),
 'latestCleanScan',(select max(checked_at) from report_scan_results where status='clean'),
 'lastAgentHeartbeat',(select max(heartbeat_at) from agent_ops_workers));
$$;
revoke all on function public.mb_service_readiness(),public.mb_consult_claim_mail() from public,anon,authenticated;
grant execute on function public.mb_service_readiness(),public.mb_consult_claim_mail() to service_role;
