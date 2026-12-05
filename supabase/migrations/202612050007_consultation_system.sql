alter type public.user_role add value if not exists 'doctor';
-- Authenticated consultation scheduling, captured payments, durable reminders and private signaling.
alter table public.teleconsultations add column if not exists starts_at timestamptz;
alter table public.teleconsultations add column if not exists timezone text not null default 'Asia/Kolkata';
alter table public.teleconsultations add column if not exists patient_timezone text;
alter table public.teleconsultations add column if not exists duration_minutes integer not null default 30 check(duration_minutes between 10 and 120);
alter table public.teleconsultations add column if not exists workflow_state text not null default 'requested' check(workflow_state in ('requested','awaiting_payment','scheduled','completed','cancelled'));
alter table public.teleconsultations add column if not exists schedule_version integer not null default 0;
alter table public.teleconsultations add column if not exists payment_required boolean not null default true;
alter table public.teleconsultations add column if not exists payment_due_at timestamptz;
alter table public.teleconsultations add column if not exists room_ended_at timestamptz;
alter table public.teleconsultations add column if not exists cancelled_at timestamptz;
alter table public.teleconsultations add column if not exists cancellation_reason text;
alter table public.teleconsultations add column if not exists booking_request_id uuid;
create unique index if not exists consultation_booking_request on public.teleconsultations(patient_id,booking_request_id) where booking_request_id is not null;
create index if not exists consultation_schedule on public.teleconsultations(doctor_id,starts_at) where status<>'cancelled';

create table if not exists public.consultation_payments(
 id uuid primary key default gen_random_uuid(), consultation_id uuid not null references public.teleconsultations(id) on delete cascade,
 patient_id uuid not null references public.user_profiles(id), order_id text unique, payment_id text unique,
 amount integer not null check(amount>0), currency text not null default 'INR' check(currency='INR'), fx_rate numeric not null,
 key_id text not null, schedule_version integer not null, status text not null default 'creating' check(status in ('creating','created','captured','refund_pending','refunded','failed')),
 lease_until timestamptz, created_at timestamptz not null default now(), captured_at timestamptz, refund_id text
);
create unique index if not exists consultation_active_order on public.consultation_payments(consultation_id,schedule_version) where status in ('creating','created','captured','refund_pending');
create table if not exists public.consultation_email_queue(
 id uuid primary key default gen_random_uuid(), consultation_id uuid not null references public.teleconsultations(id) on delete cascade,
 recipient_id uuid not null references public.user_profiles(id), event text not null, schedule_version integer not null,
 due_at timestamptz not null, status text not null default 'pending' check(status in ('pending','sending','sent','skipped','failed')),
 attempts integer not null default 0, lease_until timestamptz, provider_id text, sent_at timestamptz, last_error text,
 unique(consultation_id,recipient_id,event,schedule_version)
);
create index if not exists consultation_email_due on public.consultation_email_queue(due_at) where status in ('pending','sending');
-- All new write surfaces are service-only. APIs authenticate the Supabase session before calling them.
do $$ declare t text; begin foreach t in array array['consultation_payments','consultation_email_queue'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 end loop; end $$;

create or replace function public.mb_consult_recipients(p_consult uuid) returns table(user_id uuid) language sql stable security definer set search_path=public,pg_temp as $$
 select distinct p.id from public.teleconsultations c join public.user_profiles p on
 (p.id=c.patient_id or (p.role::text='doctor' and p.affiliated_doctor_id=c.doctor_id) or (p.role='provider_owner' and p.affiliated_hospital_id=c.hospital_id))
 where c.id=p_consult and p.is_active and exists(select 1 from auth.users a where a.id=p.id)
$$;
create or replace function public.mb_consult_queue(p_id uuid,p_event text,p_due timestamptz,p_version int,p_patient_only boolean default false) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into public.consultation_email_queue(consultation_id,recipient_id,event,due_at,schedule_version)
 select p_id,r.user_id,p_event,p_due,p_version from public.mb_consult_recipients(p_id) r
 where not p_patient_only or r.user_id=(select patient_id from public.teleconsultations where id=p_id)
 on conflict do nothing;
end $$;
create or replace function public.mb_consult_notify() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare ev text; r record; begin
 if tg_op='INSERT' then ev:='requested';
 elsif new.workflow_state='cancelled' and old.workflow_state<>'cancelled' then ev:='cancelled';
 elsif new.payment_status='paid' and old.payment_status<>'paid' then ev:='confirmed';
 elsif new.schedule_version<>old.schedule_version then ev:='scheduled';
 elsif new.status='completed' and old.status<>'completed' then ev:='completed';
 else return new; end if;
 perform public.mb_consult_queue(new.id,ev,now(),new.schedule_version);
 if ev in ('scheduled','confirmed') and new.payment_status='paid' and new.status='confirmed' then
   if new.starts_at>now()+interval '24 hours' then perform public.mb_consult_queue(new.id,'reminder_24h',new.starts_at-interval '24 hours',new.schedule_version); end if;
   if new.starts_at>now()+interval '1 hour' then perform public.mb_consult_queue(new.id,'reminder_1h',new.starts_at-interval '1 hour',new.schedule_version); end if;
   if new.starts_at>now()+interval '10 minutes' then perform public.mb_consult_queue(new.id,'reminder_10m',new.starts_at-interval '10 minutes',new.schedule_version); end if;
 end if;
 for r in select user_id from public.mb_consult_recipients(new.id) loop
 insert into public.notifications(user_id,title,body,link_url) values(r.user_id,
   case ev when 'requested' then 'New consultation request' when 'confirmed' then 'Consultation confirmed' when 'cancelled' then 'Consultation cancelled' when 'completed' then 'Consultation completed' else 'Consultation time updated' end,
   case when ev='scheduled' and new.payment_status<>'paid' then 'A time has been offered. Sign in to review the schedule and complete payment.' else 'Open your appointment for the latest schedule and next steps.' end,
   '/consultations/'||new.id);
 end loop;
 return new;
end $$;
drop trigger if exists consultation_notifications on public.teleconsultations;
create trigger consultation_notifications after insert or update on public.teleconsultations for each row execute function public.mb_consult_notify();

create or replace function public.mb_consult_action(p_actor uuid,p_action text,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.user_profiles; c public.teleconsultations; d public.doctors; cc public.cases; pay public.consultation_payments; start_at timestamptz; rid uuid; result jsonb; begin
 select * into a from public.user_profiles where id=p_actor and is_active and exists(select 1 from auth.users u where u.id=p_actor);
 if a.id is null then raise exception 'Sign in to manage consultations'; end if;
 if p_action='book' then
  if a.role<>'patient' then raise exception 'Use a patient account to request a consultation'; end if;
  perform pg_advisory_xact_lock(hashtext(p_actor::text),hashtext(p_payload->>'requestId'));
  select * into c from public.teleconsultations where patient_id=p_actor and booking_request_id=(p_payload->>'requestId')::uuid;
  if found then return to_jsonb(c); end if;
  if (select count(*) from public.teleconsultations where patient_id=p_actor and created_at>now()-interval '1 hour')>=12 then raise exception 'Please wait before submitting another consultation request'; end if;
  select * into d from public.doctors where id=(p_payload->>'doctorId')::uuid and is_active and deleted_at is null and compliance<>'BLOCKED' and verification<>'Disputed';
  if d.id is null then raise exception 'Specialist unavailable'; end if;
  result:=public.mb_workflow('inquiry',p_actor,jsonb_build_object('summary',p_payload->>'notes','specialty',d.specialty,'doctorId',d.id,'city',d.city,'tier','Assisted'));
  select * into cc from public.cases where id=(result->>'id')::uuid;
  update public.cases set shortlisted_hospital_ids=case when d.primary_hospital_id is null then '{}'::uuid[] else array[d.primary_hospital_id] end,assigned_coordinator_id=(select p.id from public.user_profiles p join auth.users u on u.id=p.id where p.role in ('coordinator','case_manager') and p.is_active order by p.created_at limit 1) where id=cc.id;
  insert into public.teleconsultations(case_id,patient_id,doctor_id,hospital_id,consult_type,preferred_slot,patient_questions,fee_usd,status,payment_status,timezone,patient_timezone,booking_request_id)
  values(cc.id,p_actor,d.id,d.primary_hospital_id,case when p_payload->>'type'='video' then 'video_consult' else 'written_second_opinion' end,nullif(p_payload->>'preferredStart','')::timestamptz,p_payload->>'notes',case when p_payload->>'type'='video' then d.teleconsult_fee_usd else null end,'requested','unpaid',p_payload->>'timezone',p_payload->>'timezone',(p_payload->>'requestId')::uuid) returning * into c;
  return to_jsonb(c);
 end if;
 select * into c from public.teleconsultations where id=(p_payload->>'id')::uuid for update;
 if c.id is null then raise exception 'Appointment unavailable'; end if;
 if p_action in ('schedule','complete') then
  if not (a.role='admin' or (a.role::text='doctor' and a.affiliated_doctor_id=c.doctor_id) or (a.role='provider_owner' and a.affiliated_hospital_id=c.hospital_id)) then raise exception 'Appointment access required'; end if;
 end if;
 if p_action='schedule' then
  if c.status in ('completed','cancelled') or c.payment_status='refunded' then raise exception 'This appointment cannot be scheduled'; end if;
  if c.consult_type<>'video_consult' then raise exception 'This request is for a written review'; end if;
  if c.fee_usd is null or c.fee_usd<=0 then raise exception 'The specialist must publish a positive consultation fee before scheduling'; end if;
  if not exists(select 1 from public.user_profiles p join auth.users u on u.id=p.id where p.role::text='doctor' and p.affiliated_doctor_id=c.doctor_id and p.is_active) then raise exception 'Link an active specialist sign-in account before confirming this appointment'; end if;
  start_at:=(p_payload->>'startsAt')::timestamptz;
  if start_at<now()+interval '5 minutes' or start_at>now()+interval '180 days' then raise exception 'Choose a future appointment within 180 days'; end if;
  perform id from public.doctors where id=c.doctor_id for update;
  if exists(select 1 from public.teleconsultations t where t.doctor_id=c.doctor_id and t.id<>c.id and t.status not in ('completed','cancelled') and t.starts_at is not null and (t.payment_status='paid' or t.payment_due_at>now()) and tstzrange(t.starts_at,t.starts_at+make_interval(mins=>t.duration_minutes),'[)') && tstzrange(start_at,start_at+interval '30 minutes','[)')) then raise exception 'This specialist already has an appointment at that time'; end if;
  if exists(select 1 from public.consultation_payments where consultation_id=c.id and status in ('creating','created') and lease_until>now()) then raise exception 'Payment is in progress. Try rescheduling after it completes'; end if;
  update public.teleconsultations set starts_at=start_at,confirmed_slot=start_at,timezone=coalesce(p_payload->>'timezone','Asia/Kolkata'),schedule_version=schedule_version+1,meeting_link='/consultations/'||id,
   status=case when payment_status='paid' then 'confirmed' else 'requested' end,workflow_state=case when payment_status='paid' then 'scheduled' else 'awaiting_payment' end,payment_due_at=case when payment_status='paid' then null else least(now()+interval '24 hours',start_at-interval '5 minutes') end,room_ended_at=null where id=c.id returning * into c;
  return to_jsonb(c);
 elsif p_action='cancel' then
  if not (a.id=c.patient_id or a.role='admin' or (a.role::text='doctor' and a.affiliated_doctor_id=c.doctor_id) or (a.role='provider_owner' and a.affiliated_hospital_id=c.hospital_id)) then raise exception 'Appointment access required'; end if;
  if c.status='completed' then raise exception 'This appointment has already completed'; end if;
  update public.teleconsultations set status='cancelled',workflow_state='cancelled',cancelled_at=coalesce(cancelled_at,now()),cancellation_reason=left(p_payload->>'reason',500),room_ended_at=now() where id=c.id returning * into c;
  update public.consultation_payments set status='refund_pending' where consultation_id=c.id and status='captured';
  return to_jsonb(c);
 elsif p_action='complete' then
  if c.status in ('completed','cancelled') or (c.consult_type='video_consult' and (c.status<>'confirmed' or c.payment_status<>'paid')) then raise exception 'Only a paid scheduled video consultation or active written review can be completed'; end if;
  update public.teleconsultations set status='completed',workflow_state='completed',room_ended_at=now(),doctor_summary_notes=left(p_payload->>'notes',10000) where id=c.id returning * into c;
  return to_jsonb(c);
 end if;
 raise exception 'Choose a supported appointment action';
end $$;

create or replace function public.mb_consult_capture(p_order text,p_payment text,p_amount integer,p_currency text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare p public.consultation_payments; c public.teleconsultations; begin
 select * into p from public.consultation_payments where order_id=p_order for update;
 if p.id is null or p.amount<>p_amount or p.currency<>p_currency then raise exception 'Payment details do not match this order'; end if;
 if p.payment_id is not null and p.payment_id<>p_payment then raise exception 'This order is already linked to another payment'; end if;
 select * into c from public.teleconsultations where id=p.consultation_id for update;
 if p.status in ('captured','refund_pending','refunded') then return jsonb_build_object('consultationId',c.id,'status',p.status); end if;
 if c.status='cancelled' or c.schedule_version<>p.schedule_version or (c.payment_status='paid' and exists(select 1 from public.consultation_payments where consultation_id=c.id and status='captured')) then
  update public.consultation_payments set status='refund_pending',payment_id=p_payment,captured_at=now(),lease_until=null where id=p.id;
  return jsonb_build_object('consultationId',c.id,'status','refund_pending');
 end if;
 update public.consultation_payments set status='captured',payment_id=p_payment,captured_at=now(),lease_until=null where id=p.id;
 update public.teleconsultations set payment_status='paid',status='confirmed',workflow_state='scheduled',invoice_number='MB-'||upper(left(p.id::text,8)),payment_due_at=null where id=c.id;
 return jsonb_build_object('consultationId',c.id,'status','captured');
end $$;

create or replace function public.mb_consult_claim_mail() returns setof public.consultation_email_queue language plpgsql security definer set search_path=public,pg_temp as $$
begin
 return query with due as (select id from public.consultation_email_queue where due_at<=now() and attempts<8 and (status='pending' or (status='sending' and lease_until<now())) order by due_at for update skip locked limit 5)
 update public.consultation_email_queue q set status='sending',attempts=attempts+1,lease_until=now()+interval '3 minutes' from due where q.id=due.id returning q.*;
end $$;

do $$ declare fn text; begin foreach fn in array array['mb_consult_recipients(uuid)','mb_consult_queue(uuid,text,timestamptz,integer,boolean)','mb_consult_notify()','mb_consult_action(uuid,text,jsonb)','mb_consult_capture(text,text,integer,text)','mb_consult_claim_mail()'] loop execute 'revoke all on function public.'||fn||' from public,anon,authenticated';execute 'grant execute on function public.'||fn||' to service_role';end loop; end $$;


-- Cron invokes the email worker without exposing its bearer secret to browser roles.
create extension if not exists pg_net with schema extensions;
create or replace function public.mb_consult_reminder_tick() returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare endpoint text; secret text; begin
 update public.teleconsultations set status='cancelled',workflow_state='cancelled',cancelled_at=now(),cancellation_reason='Payment window expired',room_ended_at=now()
 where workflow_state='awaiting_payment' and payment_status<>'paid' and payment_due_at<now()-interval '10 minutes';
 select decrypted_secret into endpoint from vault.decrypted_secrets where name='medbridge_consultation_worker_url' limit 1;
 select decrypted_secret into secret from vault.decrypted_secrets where name='medbridge_consultation_worker_secret' limit 1;
 if endpoint is not null and secret is not null then
  perform net.http_post(url:=endpoint,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||secret),body:='{}'::jsonb,timeout_milliseconds:=55000);
 end if;
 delete from public.consultation_email_queue where status in ('sent','skipped') and due_at<now()-interval '90 days';
end $$;
revoke all on function public.mb_consult_reminder_tick() from public,anon,authenticated;
grant execute on function public.mb_consult_reminder_tick() to service_role;
select cron.schedule('medbridge-consultation-reminders','* * * * *','select public.mb_consult_reminder_tick();') where not exists(select 1 from cron.job where jobname='medbridge-consultation-reminders');
