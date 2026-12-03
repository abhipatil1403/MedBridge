begin;

alter table public.audit_logs add column if not exists metadata jsonb not null default '{}'::jsonb;
alter table public.quotes add column if not exists quote_request_id uuid unique references public.quote_requests(id);
alter table public.quotes add column if not exists is_verified boolean not null default false;
update public.quotes set is_verified = true where verified_at is not null;

create table if not exists public.visa_letters (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id),
  hospital_id uuid not null references public.hospitals(id),
  issued_by uuid references public.user_profiles(id),
  document_url text not null,
  reference_number text,
  created_at timestamptz not null default now()
);
alter table public.visa_letters enable row level security;
-- Portal access is mediated by server routes. Never expose medical data to anon.
revoke all on public.visa_letters from anon, authenticated;
grant all on public.visa_letters to service_role;

-- The existing workbench uses compliance_reviews; preserve one canonical queue.
create or replace view public.compliance_queue with (security_invoker = true) as select * from public.compliance_reviews;
grant select on public.compliance_queue to service_role;

alter table public.logistics_tasks add column if not exists flight_number text;
alter table public.logistics_tasks add column if not exists terminal text;
alter table public.logistics_tasks add column if not exists hotel text;

create sequence if not exists public.mb_case_sequence;
select setval('public.mb_case_sequence', greatest(
  coalesce((select max(substring(case_number from '[0-9]+$')::bigint) from public.cases where case_number ~ '^MB-[0-9]{4}-[0-9]+$'), 0),
  (select last_value from public.mb_case_sequence), 1000
));
create or replace function public.mb_assign_case_number() returns trigger language plpgsql set search_path = public as $$
declare suffix text;
begin
  suffix := nextval('public.mb_case_sequence')::text;
  new.case_number := 'MB-' || extract(year from now() at time zone 'Asia/Kolkata')::text || '-' || lpad(suffix, greatest(4,length(suffix)), '0');
  return new;
end $$;
drop trigger if exists mb_assign_case_number on public.cases;
create trigger mb_assign_case_number before insert on public.cases for each row execute function public.mb_assign_case_number();

create or replace function public.mb_transition_audit() returns trigger language plpgsql security definer set search_path = public as $$
declare event_name text; actor uuid;
begin
  actor := nullif(current_setting('medbridge.actor_id', true), '')::uuid;
  if tg_table_name = 'cases' then
    if tg_op = 'INSERT' then event_name := 'case_created';
    elsif new.stage is distinct from old.stage then
      event_name := case new.stage::text when '6_booking_confirmed' then 'booking_confirmed' else 'case_stage_changed' end;
    end if;
  elsif tg_table_name = 'quote_requests' and tg_op = 'INSERT' then event_name := 'rfq_dispatched';
  elsif tg_table_name = 'quotes' then
    if tg_op = 'INSERT' then event_name := case when new.status='provider_draft' then 'quote_drafted' else 'quote_submitted' end;
    elsif old.status='provider_draft' and new.status='draft' then event_name := 'quote_submitted';
    elsif new.is_verified and not old.is_verified then event_name := 'quote_verified'; end if;
  elsif tg_table_name = 'logistics_tasks' then event_name := 'logistics_updated';
  elsif tg_table_name = 'compliance_reviews' and tg_op = 'UPDATE' and new.status is distinct from old.status then event_name := 'compliance_reviewed';
  end if;
  if event_name is not null then
    insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
    values(actor, event_name, tg_table_name, new.id, jsonb_build_object('operation', tg_op));
  end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['cases','quote_requests','quotes','logistics_tasks','compliance_reviews'] loop
    execute format('drop trigger if exists mb_transition_audit on public.%I', t);
    execute format('create trigger mb_transition_audit after insert or update on public.%I for each row execute function public.mb_transition_audit()', t);
  end loop;
end $$;

-- Idempotent dispatch under the case row lock; no clinical fields enter tasks.
create or replace function public.mb_ensure_logistics(p_case_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.cases; partner uuid;
begin
 select * into strict c from public.cases where id=p_case_id for update;
 select id into partner from public.user_profiles where role='local_partner' order by created_at limit 1;
 insert into public.logistics_tasks(case_id,partner_id,task_type,patient_display_name,city,language_required,scheduled_at,pickup_or_venue_details,payout_amount_usd,status,flight_number,hotel)
 select c.id,partner,k,'Traveler ' || c.case_number,coalesce(c.preferred_cities[1],'Delhi'),c.preferred_language,coalesce(c.arrival_datetime,now()+interval '3 days'),
   'Travel details pending',case k when 'airport_pickup' then 45 else 80 end,'assigned',c.arrival_flight_number,c.hotel_preference
 from unnest(array['airport_pickup','interpreter']) k where not exists(select 1 from public.logistics_tasks where case_id=c.id and task_type=k);
 return coalesce((select jsonb_agg(to_jsonb(t)) from public.logistics_tasks t where t.case_id=c.id),'[]'::jsonb);
end $$;
revoke all on function public.mb_ensure_logistics(uuid) from public,anon,authenticated;
grant execute on function public.mb_ensure_logistics(uuid) to service_role;

-- All multi-record transitions commit together, or PostgreSQL rolls them back.
-- Execute is restricted to the service role; API routes authorize the actor first.
create or replace function public.mb_workflow(p_action text, p_actor uuid, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c public.cases; q public.quotes; r public.quote_requests; v public.visa_letters;
  review public.compliance_reviews; task public.logistics_tasks;
  cid uuid; hid uuid; partner uuid; result jsonb; city_name text; token text;
begin
  perform set_config('medbridge.actor_id', coalesce(p_actor::text, ''), true);
  if p_action = 'inquiry' then
    if jsonb_typeof(p_payload->'patientProfile')='object' then
      insert into public.user_profiles(id,full_name,email,phone,country,role,preferred_language,is_active)
      values(p_actor,p_payload->'patientProfile'->>'full_name',p_payload->'patientProfile'->>'email',p_payload->'patientProfile'->>'phone',p_payload->'patientProfile'->>'country','patient','English',true);
    end if;
    insert into public.cases(patient_id, guest_session_token, assigned_coordinator_id, stage, tier, entry_channel,
      condition_summary, target_specialty, preferred_cities, preferred_language, shortlisted_hospital_ids, shortlisted_doctor_ids, visa_invitation_status)
    values(p_actor, p_payload->>'guestToken', (select id from public.user_profiles where role = 'coordinator' order by created_at limit 1),
      '1_new_inquiry', coalesce(p_payload->>'tier','Assisted')::public.patient_tier,
      'quote_form', p_payload->>'summary', p_payload->>'specialty', array[coalesce(p_payload->>'city','Delhi')], 'English',
      case when nullif(p_payload->>'hospitalId','') is not null then array[(p_payload->>'hospitalId')::uuid] else '{}'::uuid[] end,
      case when nullif(p_payload->>'doctorId','') is not null then array[(p_payload->>'doctorId')::uuid] else '{}'::uuid[] end, 'not_requested') returning * into c;
    insert into public.case_messages(case_id, sender_id, sender_type, channel, message_text)
      values(c.id, p_actor, 'patient', 'quote_form', p_payload->>'summary');
    if nullif(p_payload->>'hospitalId','') is not null and nullif(p_payload->>'consultType','') is null then
      insert into public.quote_requests(case_id, hospital_id, requested_by_coordinator_id, clinical_notes_for_hospital, status)
      values(c.id, (p_payload->>'hospitalId')::uuid, c.assigned_coordinator_id, c.condition_summary, 'pending_hospital');
      update public.cases set stage = '4_quote_requested' where id = c.id returning * into c;
    end if;
    if nullif(p_payload->>'consultType','') is not null then
      insert into public.teleconsultations(case_id, patient_id, doctor_id, hospital_id, consult_type, preferred_slot, patient_questions, fee_usd, status, payment_status)
      values(c.id, p_actor, (p_payload->>'doctorId')::uuid, nullif(p_payload->>'hospitalId','')::uuid,
        p_payload->>'consultType', p_payload->>'slot', c.condition_summary, (p_payload->>'fee')::numeric, 'requested','unpaid');
    end if;
    return to_jsonb(c);
  end if;

  if p_action = 'dispatch_many' then
    result := '[]'::jsonb;
    for token in select value::text from jsonb_array_elements(p_payload->'requests') loop
      result := result || jsonb_build_array(public.mb_workflow('dispatch', p_actor, (token::jsonb) || jsonb_build_object('caseId',p_payload->>'caseId')));
    end loop;
    return result;
  end if;
  if p_action = 'dispatch' then
    cid := (p_payload->>'caseId')::uuid; hid := (p_payload->>'hospitalId')::uuid;
    select * into strict c from public.cases where id = cid for update;
    select * into r from public.quote_requests where case_id = cid and hospital_id = hid limit 1;
    if r.id is null then
      insert into public.quote_requests(case_id,hospital_id,requested_by_coordinator_id,preferred_doctor_id,clinical_notes_for_hospital,status)
        values(cid,hid,p_actor,nullif(p_payload->>'doctorId','')::uuid,p_payload->>'notes','pending_hospital') returning * into r;
    end if;
    update public.cases set stage = case when stage::text in ('1_new_inquiry','2_qualification','3_options_shared') then '4_quote_requested' else stage end,
      shortlisted_hospital_ids = array(select distinct unnest(coalesce(shortlisted_hospital_ids,'{}'::uuid[]) || array[hid])) where id = cid;
    return to_jsonb(r);
  elsif p_action = 'coordinator_quote' then
    result := public.mb_workflow('dispatch',p_actor,p_payload);
    return public.mb_workflow('submit_quote',p_actor,p_payload || jsonb_build_object('requestId',result->>'id'));
  elsif p_action in ('submit_quote','save_quote_draft') then
    select * into strict r from public.quote_requests where id = (p_payload->>'requestId')::uuid for update;
    if r.status in ('quote_submitted','submitted') then raise exception 'Quote already submitted'; end if;
    if (p_payload->>'amount')::numeric <= 0 then raise exception 'Amount must be positive'; end if;
    insert into public.quotes(quote_request_id,case_id,hospital_id,doctor_id,treatment_plan_summary,total_amount_usd,estimated_stay_days,inclusions,exclusions,valid_until,status,is_verified)
    values(r.id,r.case_id,r.hospital_id,nullif(p_payload->>'doctorId','')::uuid,p_payload->>'summary',(p_payload->>'amount')::numeric,
      (p_payload->>'stay')::integer,array(select jsonb_array_elements_text(p_payload->'inclusions')),array(select jsonb_array_elements_text(p_payload->'exclusions')),
      (p_payload->>'validUntil')::date,case when p_action='save_quote_draft' then 'provider_draft' else 'draft' end,false)
    on conflict(quote_request_id) do update set doctor_id=excluded.doctor_id,treatment_plan_summary=excluded.treatment_plan_summary,total_amount_usd=excluded.total_amount_usd,
      estimated_stay_days=excluded.estimated_stay_days,inclusions=excluded.inclusions,exclusions=excluded.exclusions,valid_until=excluded.valid_until,status=excluded.status
    returning * into q;
    if p_action='save_quote_draft' then return to_jsonb(q); end if;
    update public.quote_requests set status = 'submitted', updated_at = now() where id = r.id;
    insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text)
      values(r.case_id,p_actor,'doctor','web_chatbot','Hospital quote submitted for coordinator verification.');
    return to_jsonb(q);
  elsif p_action in ('verify_quote','accept_quote') then
    select * into strict q from public.quotes where id = (p_payload->>'quoteId')::uuid for update;
    select * into strict c from public.cases where id = q.case_id for update;
    if p_action = 'verify_quote' then
      if q.status not in ('draft','pending_verification','sent') then raise exception 'Quote cannot be released'; end if;
      update public.quotes set is_verified = true, status = 'sent', verified_at = now(), verified_by_coordinator_id = p_actor where id = q.id returning * into q;
      update public.cases set stage = case when stage::text in ('1_new_inquiry','2_qualification','3_options_shared','4_quote_requested','5_quote_sent') then '5_quote_sent' else stage end where id = c.id returning * into c;
    else
      if not q.is_verified or q.status not in ('sent','accepted') then raise exception 'Only released, verified quotes can be accepted'; end if;
      if q.valid_until < current_date then raise exception 'Quote expired'; end if;
      if exists(select 1 from public.quotes where case_id = c.id and status = 'accepted' and id <> q.id) then raise exception 'A different quote has already been accepted'; end if;
      if q.status = 'accepted' then return jsonb_build_object('quote',to_jsonb(q),'case',to_jsonb(c)); end if;
      update public.quotes set status = 'accepted' where id = q.id returning * into q;
      update public.cases set stage = '6_booking_confirmed', visa_invitation_status = case when visa_invitation_status in ('issued','granted') then visa_invitation_status else 'requested' end where id = c.id returning * into c;
      perform public.mb_ensure_logistics(c.id);
    end if;
    update public.logistics_tasks set flight_number=c.arrival_flight_number,hotel=c.hotel_preference where case_id=c.id;
    insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text)
      values(c.id,p_actor,case when p_action = 'verify_quote' then 'coordinator' else 'patient' end,'web_chatbot',
        case when p_action = 'verify_quote' then 'Verified quote released for review.' else 'Booking confirmed. Airport pickup and interpreter requested.' end);
    return jsonb_build_object('quote',to_jsonb(q),'case',to_jsonb(c));
  elsif p_action = 'verify_many' then
    result := '[]'::jsonb;
    for token in select value from jsonb_array_elements_text(p_payload->'quoteIds') loop
      if not exists(select 1 from public.quotes where id=token::uuid and case_id=(p_payload->>'caseId')::uuid) then raise exception 'Quote does not belong to case'; end if;
      result := result || jsonb_build_array(public.mb_workflow('verify_quote',p_actor,jsonb_build_object('quoteId',token)));
    end loop;
    if jsonb_array_length(result)=0 then raise exception 'Select quotes to release'; end if;
    insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text) values((p_payload->>'caseId')::uuid,p_actor,'coordinator','web_chatbot',coalesce(p_payload->>'brief','Verified quote comparison released.'));
    return result;
  elsif p_action = 'stage_case' then
    cid := (p_payload->>'caseId')::uuid;
    select * into strict c from public.cases where id = cid for update;
    token := p_payload->>'stage';
    if token not in ('1_new_inquiry','2_qualification','3_options_shared','4_quote_requested','5_quote_sent','6_booking_confirmed','7_travel_planning','8_in_treatment','9_post_treatment_followup','10_closed') then raise exception 'Invalid stage'; end if;
    if token in ('6_booking_confirmed','7_travel_planning','8_in_treatment','9_post_treatment_followup','10_closed') and not exists(select 1 from public.quotes where case_id=cid and status='accepted') then raise exception 'Accept a verified quote before confirming a booking'; end if;
    update public.cases set stage=(jsonb_populate_record(null::public.cases,jsonb_build_object('stage',token))).stage where id=cid returning * into c;
    return to_jsonb(c);
  elsif p_action = 'dispatch_logistics' then
    cid := (p_payload->>'caseId')::uuid;
    select * into strict c from public.cases where id=cid for update;
    if c.stage::text not in ('6_booking_confirmed','7_travel_planning','8_in_treatment','9_post_treatment_followup','10_closed') then raise exception 'Confirm a booking before dispatching logistics'; end if;
    return public.mb_ensure_logistics(cid);
  elsif p_action = 'travel' then
    cid := (p_payload->>'caseId')::uuid;
    select * into strict c from public.cases where id=cid for update;
    update public.cases set passport_country=coalesce(p_payload->>'passportCountry',passport_country), companion_count=coalesce((p_payload->>'companionCount')::integer,companion_count),
      arrival_flight_number=coalesce(p_payload->>'arrivalFlightNumber',arrival_flight_number), arrival_datetime=coalesce(nullif(p_payload->>'arrivalDatetime','')::timestamptz,arrival_datetime), hotel_preference=coalesce(p_payload->>'hotelPreference',hotel_preference),
      stage=case when stage::text='6_booking_confirmed' then '7_travel_planning' else stage end where id=cid returning * into c;
    update public.logistics_tasks set flight_number=c.arrival_flight_number,hotel=c.hotel_preference,terminal=coalesce(p_payload->>'terminal',terminal),scheduled_at=coalesce(c.arrival_datetime,scheduled_at),language_required=c.preferred_language,
      pickup_or_venue_details='Flight: ' || coalesce(c.arrival_flight_number,'Pending') || '. Terminal: pending. Hotel: ' || coalesce(c.hotel_preference,'Pending') where case_id=cid and task_type='airport_pickup';
    insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text) values(cid,p_actor,'patient','web_chatbot','Travel details updated.');
    return jsonb_build_object('case',to_jsonb(c),'tasks',coalesce((select jsonb_agg(to_jsonb(t)) from public.logistics_tasks t where t.case_id=cid),'[]'::jsonb));
  elsif p_action = 'issue_visa' then
    cid := (p_payload->>'caseId')::uuid;
    select * into strict c from public.cases where id = cid for update;
    insert into public.visa_letters(case_id,hospital_id,issued_by,document_url,reference_number)
    values(cid,(p_payload->>'hospitalId')::uuid,p_actor,p_payload->>'url',p_payload->>'reference') returning * into v;
    update public.cases set visa_invitation_status = 'issued', visa_letter_url = v.document_url where id = cid returning * into c;
    insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text)
      values(cid,p_actor,'doctor','web_chatbot','Hospital visa invitation letter issued.');
    return to_jsonb(c);
  elsif p_action = 'compliance' then
    select * into strict review from public.compliance_reviews where id = (p_payload->>'reviewId')::uuid for update;
    update public.compliance_reviews set status = p_payload->>'status', reviewer_id = p_actor,
      resolution_notes = p_payload->>'notes', resolved_at = now() where id = review.id returning * into review;
    if review.entity_type in ('doctor','hospital') then
      execute format('update public.%I set compliance = $1::public.compliance_flag, verification = $2::public.verification_status where id = $3', case review.entity_type when 'doctor' then 'doctors' else 'hospitals' end)
      using case when review.status = 'rejected' then 'BLOCKED' else 'CLEAN' end,
        case when review.status = 'rejected' then 'Disputed' else 'Reviewed' end, review.entity_id;
      if review.entity_type = 'hospital' and nullif(p_payload->>'text','') is not null then update public.hospitals set summary = p_payload->>'text' where id = review.entity_id; end if;
    end if;
    return to_jsonb(review);
  end if;
  raise exception 'Unknown workflow action';
end $$;

revoke all on function public.mb_workflow(text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.mb_workflow(text,uuid,jsonb) to service_role;

-- Authenticated pages use checked server routes and invalidation-only streams.
-- Do not expose guest tokens or clinical row payloads through the public Data API.
do $$ declare t text; begin
 foreach t in array array['user_profiles','cases','case_documents','case_messages','quote_requests','quotes','teleconsultations','visa_letters','logistics_tasks','compliance_reviews','audit_logs'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon,authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;

-- Publish the actual tables (views do not emit postgres_changes).
do $$ declare t text; begin
  foreach t in array array['cases','case_documents','case_messages','quote_requests','quotes','teleconsultations','visa_letters','logistics_tasks','compliance_reviews','hospitals','doctors','audit_logs','cost_estimates','notifications','outcome_statistics'] loop
    if not exists(select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
commit;
