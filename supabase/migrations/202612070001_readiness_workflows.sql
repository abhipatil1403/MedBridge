-- Service-only workflows. Browser roles never choose an actor or mutate these tables directly.
create table if not exists public.workspace_items (
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('task','ticket','reschedule','aftercare','opinion','credential','obligation','partner_order','privacy')),
 title text not null check(length(title) between 3 and 180), description text not null default '' check(length(description)<=6000),
 owner_id uuid not null references public.user_profiles(id), assignee_id uuid references public.user_profiles(id),
 case_id uuid references public.cases(id), consultation_id uuid references public.teleconsultations(id), hospital_id uuid references public.hospitals(id), business_id uuid references public.partner_businesses(id),
 status text not null default 'open', priority text not null default 'normal' check(priority in ('normal','high','urgent')),
 due_at timestamptz, data jsonb not null default '{}', version integer not null default 1,
 created_by uuid not null references public.user_profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists workspace_owner_queue on public.workspace_items(owner_id,status,due_at);
create index if not exists workspace_assignee_queue on public.workspace_items(assignee_id,status,due_at);
create table if not exists public.workspace_events (
 id uuid primary key default gen_random_uuid(), item_id uuid not null references public.workspace_items(id), actor_id uuid not null references public.user_profiles(id),
 from_status text, to_status text not null, note text not null check(length(note)<=6000), version integer not null, created_at timestamptz not null default now(), unique(item_id,version)
);
create table if not exists public.doctor_availability (
 id uuid primary key default gen_random_uuid(), doctor_id uuid not null references public.doctors(id), starts_at timestamptz not null, ends_at timestamptz not null,
 timezone text not null, kind text not null check(kind in ('available','blocked')), created_by uuid not null references public.user_profiles(id),
 created_at timestamptz not null default now(), check(ends_at>starts_at and ends_at<=starts_at+interval '24 hours'), unique(doctor_id,starts_at,kind)
);
create table if not exists public.caregiver_grants (
 id uuid primary key default gen_random_uuid(), patient_id uuid not null references public.user_profiles(id), caregiver_id uuid not null references public.user_profiles(id),
 case_id uuid not null references public.cases(id), scope text not null check(scope in ('progress','reports')), expires_at timestamptz not null,
 revoked_at timestamptz, created_at timestamptz not null default now(), check(patient_id<>caregiver_id), unique(patient_id,caregiver_id,case_id)
);
create table if not exists public.clinical_intakes (
 owner_id uuid primary key references public.user_profiles(id), patient_name text not null, date_of_birth date, allergies text not null default '', medications text not null default '',
 medical_history text not null default '', emergency_contact text not null default '', confirmed_at timestamptz not null default now(), version integer not null default 1
);
create table if not exists public.document_access_events (
 id uuid primary key default gen_random_uuid(), owner_id uuid references public.user_profiles(id), actor_id uuid not null references public.user_profiles(id),
 document_id uuid not null, case_id uuid references public.cases(id), action text not null, created_at timestamptz not null default now()
);
create table if not exists public.staff_permissions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.user_profiles(id), hospital_id uuid not null references public.hospitals(id),
 capability text not null check(capability in ('scheduling','quotes','billing','clinical')), granted_by uuid not null references public.user_profiles(id),
 is_active boolean not null default true, created_at timestamptz not null default now(), unique(user_id,hospital_id,capability)
);
create table if not exists public.ai_answer_feedback (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.user_profiles(id), message_id uuid not null references public.ai_messages(id),
 rating text not null check(rating in ('helpful','incorrect','unsafe','unhelpful')), comment text not null default '' check(length(comment)<=2000), created_at timestamptz not null default now(), unique(user_id,message_id)
);
create table if not exists public.whatsapp_inbound_events (
 event_id text primary key, phone text not null, message text not null, patient_id uuid references public.user_profiles(id), case_id uuid references public.cases(id),
 status text not null default 'unlinked', created_at timestamptz not null default now()
);
create table if not exists public.report_scan_results (
 storage_bucket text not null, storage_path text not null, sha256 text not null, status text not null check(status in ('clean','blocked','unavailable')),
 scanner text not null, checked_at timestamptz not null default now(), primary key(storage_bucket,storage_path)
);
do $$ declare t text; begin foreach t in array array['workspace_items','workspace_events','doctor_availability','caregiver_grants','clinical_intakes','document_access_events','staff_permissions','ai_answer_feedback','whatsapp_inbound_events','report_scan_results'] loop
 execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon,authenticated',t); execute format('grant all on public.%I to service_role',t);
end loop; end $$;

create or replace function public.mb_workspace_readable(p_actor uuid, w public.workspace_items) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from user_profiles a where a.id=p_actor and a.is_active and (
 a.role='admin' or (a.role in ('coordinator','case_manager') and w.kind<>'credential') or (a.role='compliance_reviewer' and w.kind in ('credential','privacy')) or
 a.id=w.owner_id or a.id=w.assignee_id or
 (a.role='provider_owner' and a.affiliated_hospital_id=w.hospital_id and w.kind not in ('privacy','ticket')) or
 (a.role::text='doctor' and exists(select 1 from teleconsultations c where c.id=w.consultation_id and c.doctor_id=a.affiliated_doctor_id) and w.kind not in ('privacy','ticket','obligation')) or
 (a.role='local_partner' and w.kind='partner_order' and exists(select 1 from partner_businesses b where b.id=w.business_id and b.owner_id=a.id))));
$$;

create or replace function public.mb_workspace_action(p_actor uuid,p_action text,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a user_profiles; w workspace_items; c cases; tc teleconsultations; k text; s text; note text; staff boolean; manager boolean; target user_profiles; begin
 select * into a from user_profiles where id=p_actor and is_active;
 if a.id is null or not exists(select 1 from auth.users where id=p_actor) then raise exception 'Sign in to continue'; end if;
 staff:=a.role in ('admin','coordinator','case_manager');
 note:=left(coalesce(p_payload->>'note',''),6000);
 if p_action='create' then
  k:=p_payload->>'kind';
  if k not in ('task','ticket','reschedule','aftercare','opinion','credential','obligation','partner_order','privacy') then raise exception 'Choose a supported request'; end if;
  if length(trim(p_payload->>'title'))<3 then raise exception 'Add a descriptive title'; end if;
  if p_payload->>'caseId' is not null then
   select * into c from cases where id=(p_payload->>'caseId')::uuid;
   if c.id is null or not (staff or c.patient_id=a.id or (a.role='provider_owner' and a.affiliated_hospital_id=any(c.shortlisted_hospital_ids))) then raise exception 'Case access required'; end if;
  end if;
  if p_payload->>'consultationId' is not null then
   select * into tc from teleconsultations where id=(p_payload->>'consultationId')::uuid;
   if tc.id is null or not (staff or tc.patient_id=a.id or (a.role::text='doctor' and a.affiliated_doctor_id=tc.doctor_id) or (a.role='provider_owner' and a.affiliated_hospital_id=tc.hospital_id)) then raise exception 'Appointment access required'; end if;
  end if;
  if not staff and k in ('task','aftercare','opinion','obligation') and not (a.role in ('provider_owner','doctor') and (c.id is not null or tc.id is not null) and k<>'obligation') then raise exception 'Staff access required'; end if;
  if k='privacy' and a.role<>'patient' then raise exception 'Use your patient account'; end if;
  if k='reschedule' and (tc.patient_id is distinct from a.id or tc.status in ('cancelled','completed')) then raise exception 'Choose your active appointment'; end if;
  if k='reschedule' and (nullif(p_payload->'data'->>'proposedStart','')::timestamptz not between now()+interval '1 hour' and now()+interval '180 days') then raise exception 'Choose a future time within 180 days'; end if;
  if k='partner_order' then
   if a.role<>'patient' or not exists(select 1 from partner_service_listings l join partner_businesses b on b.id=l.business_id where l.id=(p_payload->'data'->>'listingId')::uuid and l.status='approved' and l.is_active and b.status='approved' and b.id=(p_payload->>'businessId')::uuid) then raise exception 'Choose an approved service'; end if;
  end if;
  if k='credential' and a.role not in ('admin','doctor','provider_owner') then raise exception 'Provider access required'; end if;
  if k='reschedule' and exists(select 1 from workspace_items where consultation_id=tc.id and kind=k and status='open') then raise exception 'A time change is already awaiting review'; end if;
  insert into workspace_items(kind,title,description,owner_id,case_id,consultation_id,hospital_id,business_id,due_at,data,created_by,priority)
  values(k,left(trim(p_payload->>'title'),180),left(coalesce(p_payload->>'description',''),6000),
   case when k in ('credential','ticket','privacy','partner_order') then a.id else coalesce(tc.patient_id,c.patient_id,a.id) end,
   coalesce(c.id,tc.case_id),tc.id,coalesce(tc.hospital_id,case when a.role in ('doctor','provider_owner') then a.affiliated_hospital_id end),
   case when k='partner_order' then (p_payload->>'businessId')::uuid end,
   coalesce(nullif(p_payload->>'dueAt','')::timestamptz,now()+interval '2 days'),coalesce(p_payload->'data','{}'),a.id,
   case when p_payload->>'priority' in ('normal','high','urgent') then p_payload->>'priority' else 'normal' end) returning * into w;
  if k='reschedule' then update workspace_items set data=data||jsonb_build_object('scheduleVersion',tc.schedule_version) where id=w.id returning * into w; end if;
  insert into workspace_events(item_id,actor_id,to_status,note,version) values(w.id,a.id,'open','Request created',1);
 else
  select * into w from workspace_items where id=(p_payload->>'id')::uuid for update;
  if w.id is null or not mb_workspace_readable(a.id,w) then raise exception 'Request unavailable'; end if;
  if w.version<>(p_payload->>'version')::integer then raise exception 'This request changed. Refresh and review it again'; end if;
  if length(trim(note))<3 then raise exception 'Add a note explaining this action'; end if;
  manager:=staff or a.id=w.assignee_id or (a.role='compliance_reviewer' and w.kind in ('privacy','credential')) or
   (a.role='provider_owner' and a.affiliated_hospital_id=w.hospital_id and w.kind not in ('privacy','ticket','obligation','credential')) or
   (a.role::text='doctor' and exists(select 1 from teleconsultations t where t.id=w.consultation_id and t.doctor_id=a.affiliated_doctor_id) and w.kind in ('opinion','aftercare','task','reschedule')) or
   (a.role='local_partner' and w.kind='partner_order' and exists(select 1 from partner_businesses b where b.id=w.business_id and b.owner_id=a.id));
  if p_action='comment' then
   s:=w.status;
  elsif p_action='assign' then
   if not staff or w.status in ('completed','cancelled','resolved','closed','rejected') then raise exception 'An operator must assign active work'; end if;
   select * into target from user_profiles where id=(p_payload->>'assigneeId')::uuid and is_active;
   if target.id is null or target.role not in ('admin','coordinator','case_manager','compliance_reviewer','doctor','provider_owner') then raise exception 'Choose an active staff account'; end if;
   if w.kind in ('privacy','credential') and target.role not in ('admin','compliance_reviewer') then raise exception 'Assign a privacy or credential reviewer'; end if;
   if target.role='doctor' and not exists(select 1 from teleconsultations t where t.id=w.consultation_id and t.doctor_id=target.affiliated_doctor_id) then raise exception 'Assign the linked specialist'; end if;
   if target.role='provider_owner' and target.affiliated_hospital_id is distinct from w.hospital_id then raise exception 'Assign staff from the linked hospital'; end if;
   update workspace_items set assignee_id=target.id where id=w.id; s:=w.status;
  else
   s:=p_payload->>'status';
   if w.status in ('completed','cancelled','closed','rejected') then raise exception 'This request is already closed'; end if;
   if w.kind='ticket' then
    if not ((manager and s in ('reviewing','waiting_patient','resolved')) or (a.id=w.owner_id and ((w.status='resolved' and s in ('closed','open')) or s='cancelled'))) then raise exception 'Unsupported support transition'; end if;
   elsif w.kind='reschedule' then
    if not ((manager and s in ('accepted','rejected')) or (a.id=w.owner_id and s='cancelled')) then raise exception 'Scheduling review required'; end if;
    if s='accepted' then
     select * into tc from teleconsultations where id=w.consultation_id for update;
     if tc.schedule_version<>(w.data->>'scheduleVersion')::integer then raise exception 'Appointment changed. Ask for a new request'; end if;
     perform mb_consult_action(a.id,'schedule',jsonb_build_object('id',tc.id,'startsAt',w.data->>'proposedStart','timezone',w.data->>'timezone'));
    end if;
   elsif w.kind='partner_order' then
    if not ((manager and ((w.status='open' and s='quoted') or (w.status='accepted' and s='in_progress') or (w.status='in_progress' and s='completed') or s='rejected')) or
      (a.id=w.owner_id and ((w.status='quoted' and s='accepted') or s='cancelled' or (w.status in ('accepted','in_progress') and s='disputed'))) or (staff and w.status='disputed' and s='resolved')) then raise exception 'Unsupported service transition'; end if;
    if s='quoted' then
     if nullif(p_payload->'data'->>'amount','')::numeric<=0 or length(p_payload->'data'->>'currency')<>3 then raise exception 'Enter a positive quote amount and currency'; end if;
     update workspace_items set data=data||jsonb_build_object('amount',(p_payload->'data'->>'amount')::numeric,'currency',upper(p_payload->'data'->>'currency'),'quoteTerms',note) where id=w.id;
    end if;
   elsif w.kind='privacy' then
    if not (a.role in ('admin','compliance_reviewer') and s in ('reviewing','retained','ready','completed')) then raise exception 'Privacy review required'; end if;
    if s='completed' and (w.data->>'executionReceipt' is null) then raise exception 'Execute approved deletion before closing this request'; end if;
   elsif w.kind='credential' then
    if a.role not in ('admin','compliance_reviewer') or s not in ('verified','rejected','expired') then raise exception 'Credential reviewer required'; end if;
    if s='verified' and (nullif(p_payload->'data'->>'expiresAt','')::timestamptz<=now() or p_payload->'data'->>'evidenceUrl' is null) then raise exception 'Record future expiry and verification evidence'; end if;
    update workspace_items set data=data||jsonb_build_object('expiresAt',p_payload->'data'->>'expiresAt','evidenceUrl',p_payload->'data'->>'evidenceUrl','reviewerId',a.id,'reviewedAt',now()) where id=w.id;
   elsif w.kind='obligation' then
    if not staff or s not in ('reviewing','settled','cancelled','disputed') then raise exception 'Finance review required'; end if;
    if s='settled' and length(coalesce(p_payload->'data'->>'evidence',''))<5 then raise exception 'Record an external settlement reference; this does not move money'; end if;
    update workspace_items set data=data||jsonb_build_object('settlementEvidence',p_payload->'data'->>'evidence') where id=w.id;
   else
    if not manager or s not in ('reviewing','waiting_patient','completed','cancelled') then raise exception 'Assigned care team action required'; end if;
   end if;
  end if;
  update workspace_items set status=s,version=version+1,updated_at=now() where id=w.id returning * into w;
  insert into workspace_events(item_id,actor_id,from_status,to_status,note,version) values(w.id,a.id,(select to_status from workspace_events where item_id=w.id order by version desc limit 1),s,note,w.version);
 end if;
 insert into notifications(user_id,title,body,link_url) select distinct recipient,'Care workspace update',w.title||' · '||w.status,'/workspace/'||case when w.kind='ticket' then 'support' when w.kind='partner_order' then 'services' when w.kind='credential' then 'credentials' when w.kind='obligation' then 'finance' when w.kind='privacy' then 'privacy' else 'care' end||'?item='||w.id
 from unnest(array[w.owner_id,w.assignee_id]) recipient where recipient is not null and recipient<>a.id;
 return to_jsonb(w);
end $$;

create or replace function public.mb_whatsapp_receive(p_event text,p_phone text,p_text text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare pid uuid; cid uuid; n integer; begin
 insert into whatsapp_inbound_events(event_id,phone,message) values(p_event,p_phone,p_text) on conflict do nothing;
 if not found then return; end if;
 select count(*),(array_agg(id))[1] into n,pid from user_profiles where phone=p_phone and role='patient' and is_active;
 -- Never merge by suffix or fabricate a patient identity. Ambiguous/unverified numbers need staff review.
 if n=1 and exists(select 1 from auth.users where id=pid and phone_confirmed_at is not null and '+'||ltrim(phone,'+')=p_phone) then
  select id into cid from cases where patient_id=pid and stage<>'10_closed' order by created_at desc limit 1;
 end if;
 if cid is not null then
  insert into case_messages(case_id,sender_id,sender_type,channel,message_text) values(cid,pid,'patient','whatsapp',p_text);
  update whatsapp_inbound_events set patient_id=pid,case_id=cid,status='linked' where event_id=p_event;
 else
  insert into notifications(user_id,title,body,link_url) select id,'Unlinked WhatsApp enquiry','A verified WhatsApp event needs identity review.','/workspace/operations' from user_profiles where role in ('admin','coordinator') and is_active;
 end if;
end $$;

-- Keep the original transactional scheduling/payment rules behind a readiness-aware wrapper.
do $$ begin if to_regprocedure('public.mb_consult_action_base_v1(uuid,text,jsonb)') is null then alter function public.mb_consult_action(uuid,text,jsonb) rename to mb_consult_action_base_v1; end if; end $$;
create or replace function public.mb_consult_action(p_actor uuid,p_action text,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare d uuid; t timestamptz; c teleconsultations; a user_profiles; result jsonb; begin
 if p_action='book' then
  d:=(p_payload->>'doctorId')::uuid;
  if not exists(select 1 from user_profiles where role::text='doctor' and affiliated_doctor_id=d and is_active) then raise exception 'This specialist is a directory listing. Contact the care team to arrange an introduction'; end if;
 elsif p_action='schedule' then
  select * into c from teleconsultations where id=(p_payload->>'id')::uuid;
  d:=c.doctor_id; t:=(p_payload->>'startsAt')::timestamptz;
  perform id from doctors where id=d for update;
  if exists(select 1 from doctor_availability where doctor_id=d and kind='blocked' and tstzrange(starts_at,ends_at,'[)') && tstzrange(t,t+interval '30 minutes','[)')) then raise exception 'The specialist has blocked this time'; end if;
  if exists(select 1 from doctor_availability where doctor_id=d and kind='available' and ends_at>now()) and not exists(select 1 from doctor_availability where doctor_id=d and kind='available' and starts_at<=t and ends_at>=t+interval '30 minutes') then raise exception 'Choose a published available time'; end if;
 end if;
 result:=mb_consult_action_base_v1(p_actor,p_action,p_payload);
 if p_action='book' and p_payload->>'type'<>'video' then
  insert into workspace_items(kind,title,description,owner_id,case_id,consultation_id,hospital_id,due_at,created_by)
  select 'opinion','Written specialist review','Agree scope and delivery time; request missing records before review.',p_actor,(result->>'case_id')::uuid,(result->>'id')::uuid,(result->>'hospital_id')::uuid,now()+interval '3 days',p_actor
  where not exists(select 1 from workspace_items where consultation_id=(result->>'id')::uuid and kind='opinion');
 end if;
 return result;
end $$;
alter table public.teleconsultations add column if not exists attendance_status text not null default 'not_recorded' check(attendance_status in ('not_recorded','attended','patient_no_show','provider_no_show'));
alter table public.teleconsultations add column if not exists attendance_note text;
do $$ declare fn text; begin foreach fn in array array['mb_workspace_readable(uuid,public.workspace_items)','mb_workspace_action(uuid,text,jsonb)','mb_whatsapp_receive(text,text,text)','mb_consult_action(uuid,text,jsonb)','mb_consult_action_base_v1(uuid,text,jsonb)'] loop execute 'revoke all on function public.'||fn||' from public,anon,authenticated'; execute 'grant execute on function public.'||fn||' to service_role'; end loop; end $$;
