create or replace function public.mb_availability_action(p_actor uuid,p_payload jsonb) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare a user_profiles; d doctors; start_at timestamptz; end_at timestamptz; begin
 select * into a from user_profiles where id=p_actor and is_active;
 select * into d from doctors where id=(p_payload->>'doctorId')::uuid for update;
 if a.id is null or d.id is null or not (a.role='admin' or (a.role::text='doctor' and a.affiliated_doctor_id=d.id) or (a.role='provider_owner' and a.affiliated_hospital_id=d.primary_hospital_id)) then raise exception 'Scheduling access required'; end if;
 if p_payload->>'action'='remove-availability' then delete from doctor_availability where id=(p_payload->>'id')::uuid and doctor_id=d.id; return; end if;
 start_at:=(p_payload->>'startsAt')::timestamptz; end_at:=(p_payload->>'endsAt')::timestamptz;
 if start_at is null or end_at is null or start_at<now() or start_at>now()+interval '180 days' or end_at<=start_at or end_at>start_at+interval '24 hours' or not exists(select 1 from pg_timezone_names where name=p_payload->>'timezone') then raise exception 'Choose valid future hours and timezone'; end if;
 if p_payload->>'kind'='blocked' and exists(select 1 from teleconsultations c where c.doctor_id=d.id and c.status not in ('cancelled','completed') and c.starts_at is not null and tstzrange(c.starts_at,c.starts_at+make_interval(mins=>c.duration_minutes),'[)') && tstzrange(start_at,end_at,'[)')) then raise exception 'An appointment overlaps this block. Reschedule or cancel it first'; end if;
 insert into doctor_availability(doctor_id,starts_at,ends_at,timezone,kind,created_by) values(d.id,start_at,end_at,p_payload->>'timezone',p_payload->>'kind',a.id);
end $$;
create or replace function public.mb_whatsapp_link(p_actor uuid,p_event text,p_case uuid,p_note text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare e whatsapp_inbound_events; c cases; begin
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role in ('admin','coordinator','case_manager')) then raise exception 'Operations access required'; end if;
 if length(trim(p_note))<10 then raise exception 'Record the identity check'; end if;
 select * into e from whatsapp_inbound_events where event_id=p_event for update;
 select * into c from cases where id=p_case;
 if e.event_id is null or e.status<>'unlinked' or c.id is null then raise exception 'Enquiry unavailable'; end if;
 insert into case_messages(case_id,sender_id,sender_type,channel,message_text) values(c.id,c.patient_id,'patient','whatsapp',e.message);
 update whatsapp_inbound_events set status='linked',patient_id=c.patient_id,case_id=c.id where event_id=p_event;
 insert into audit_logs(actor_id,action,entity_type,entity_id,metadata) values(p_actor,'whatsapp_identity_reviewed','cases',c.id,jsonb_build_object('event',p_event,'note',p_note));
end $$;
create or replace function public.mb_readiness_metrics() returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select jsonb_build_object(
  'activeCases',(select count(*) from cases where stage<>'10_closed'),
  'unassignedCases',(select count(*) from cases where stage<>'10_closed' and assigned_coordinator_id is null),
  'requests30Days',(select count(*) from teleconsultations where created_at>now()-interval '30 days'),
  'paid30Days',(select count(*) from teleconsultations where payment_status='paid' and created_at>now()-interval '30 days'),
  'completed30Days',(select count(*) from teleconsultations where status='completed' and created_at>now()-interval '30 days'),
  'cancelled30Days',(select count(*) from teleconsultations where status='cancelled' and created_at>now()-interval '30 days'),
  'noShows30Days',(select count(*) from teleconsultations where attendance_status in ('patient_no_show','provider_no_show') and created_at>now()-interval '30 days'),
  'linkedSpecialists',(select count(distinct affiliated_doctor_id) from user_profiles where role::text='doctor' and is_active),
  'listedSpecialists',(select count(*) from doctors where is_active and deleted_at is null),
  'refundsPending',(select count(*) from consultation_payments where status='refund_pending'),
  'medianSupportHours',(select round(extract(epoch from percentile_cont(0.5) within group(order by updated_at-created_at))/3600,1) from workspace_items where kind='ticket' and status in ('resolved','closed')),
  'period','Last 30 days for consultations; current state for queues'
 );
$$;
create or replace function public.mb_attendance(p_actor uuid,p_id uuid,p_status text,p_note text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare a user_profiles; c teleconsultations; begin
 select * into a from user_profiles where id=p_actor and is_active;
 select * into c from teleconsultations where id=p_id for update;
 if a.id is null or c.id is null or not (a.role='admin' or (a.role::text='doctor' and a.affiliated_doctor_id=c.doctor_id) or (a.role='provider_owner' and a.affiliated_hospital_id=c.hospital_id)) then raise exception 'Assigned provider access required'; end if;
 if c.starts_at is null or now()<c.starts_at+interval '15 minutes' or c.status='cancelled' or p_status not in ('attended','patient_no_show','provider_no_show') or length(trim(p_note))<5 then raise exception 'Record attendance after the start grace period and add evidence'; end if;
 update teleconsultations set attendance_status=p_status,attendance_note=left(p_note,1000) where id=c.id;
 insert into audit_logs(actor_id,action,entity_type,entity_id,metadata) values(p_actor,'consultation_attendance','teleconsultations',c.id,jsonb_build_object('status',p_status,'note',p_note));
end $$;
create or replace function public.mb_readiness_tick() returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare w workspace_items; begin
 update workspace_items set status='expired',updated_at=now(),version=version+1 where kind='credential' and status='verified' and (data->>'expiresAt')::timestamptz<now();
 for w in select * from workspace_items where due_at<now() and status in ('open','reviewing','waiting_patient','in_progress','disputed') and updated_at<now()-interval '1 day' loop
  insert into notifications(user_id,title,body,link_url) select id,'Overdue care action',w.title,'/workspace/operations' from user_profiles where is_active and (id=w.assignee_id or role='admin') and not exists(select 1 from notifications n where n.user_id=user_profiles.id and n.title='Overdue care action' and n.body=w.title and n.created_at>now()-interval '1 day');
 end loop;
end $$;
select cron.schedule('medbridge-readiness-supervisor','*/15 * * * *','select public.mb_readiness_tick();') where not exists(select 1 from cron.job where jobname='medbridge-readiness-supervisor');
do $$ declare fn text; begin foreach fn in array array['mb_availability_action(uuid,jsonb)','mb_whatsapp_link(uuid,text,uuid,text)','mb_readiness_metrics()','mb_attendance(uuid,uuid,text,text)','mb_readiness_tick()'] loop execute 'revoke all on function public.'||fn||' from public,anon,authenticated'; execute 'grant execute on function public.'||fn||' to service_role'; end loop; end $$;
