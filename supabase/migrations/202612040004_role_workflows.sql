-- Explicit staffing, durable profile review, and truthful travel planning.
begin;
alter table public.doctors add column if not exists professional_summary text;
alter table public.compliance_reviews add column if not exists submission_metadata jsonb not null default '{}'::jsonb;

create or replace function public.mb_ensure_logistics(p_case_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.cases; added integer;
begin
 select * into strict c from public.cases where id=p_case_id for update;
 if c.stage::text not in ('6_booking_confirmed','7_travel_planning','8_in_treatment','9_post_treatment_followup') then raise exception 'Confirm the booking before planning transport'; end if;
 insert into public.logistics_tasks(case_id,partner_id,task_type,patient_display_name,city,language_required,scheduled_at,pickup_or_venue_details,payout_amount_usd,status,flight_number,hotel)
 select c.id,null,k,'Traveler '||c.case_number,coalesce(nullif(c.preferred_cities[1],''),'Not provided'),c.preferred_language,c.arrival_datetime,'Travel details pending',null,'assigned',c.arrival_flight_number,c.hotel_preference
 from unnest(case when c.preferred_language is not null and lower(c.preferred_language) not in ('english','en') then array['airport_pickup','interpreter'] else array['airport_pickup'] end) k
 where not exists(select 1 from public.logistics_tasks where case_id=c.id and task_type=k);
 get diagnostics added = row_count;
 if added>0 then
  insert into public.notifications(user_id,title,body,link_url)
  select id,'Travel assignment needed','Review the schedule and choose a ground partner for '||c.case_number,
   case when role::text='admin' then '/admin/transport' else '/ops/transport' end
  from public.user_profiles where is_active and role::text in ('admin','coordinator','case_manager');
 end if;
 return coalesce((select jsonb_agg(to_jsonb(t)) from public.logistics_tasks t where case_id=c.id),'[]'::jsonb);
end $$;
revoke all on function public.mb_ensure_logistics(uuid) from public,anon,authenticated;
grant execute on function public.mb_ensure_logistics(uuid) to service_role;

create or replace function public.mb_role_action(p_action text,p_actor uuid,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare actor public.user_profiles; task public.logistics_tasks; prior_partner uuid; chosen public.user_profiles;
 review public.compliance_reviews; entity uuid; kind text; field_name text; content text; pending_count integer;
 hospital uuid; subject_name text; notice text; result jsonb;
begin
 select * into strict actor from public.user_profiles where id=p_actor and is_active;
 if p_action='assign_transport' then
  if actor.role::text not in ('admin','coordinator','case_manager') then raise exception 'Unauthorized'; end if;
  select * into strict task from public.logistics_tasks where id=(p_payload->>'taskId')::uuid for update;
  if task.status='completed' then raise exception 'Completed assignments cannot be edited'; end if;
  prior_partner:=task.partner_id;
  if nullif(p_payload->>'partnerId','') is not null then
   select * into strict chosen from public.user_profiles where id=(p_payload->>'partnerId')::uuid and role::text='local_partner' and is_active;
   if task.status='en_route' and task.partner_id is distinct from chosen.id then raise exception 'An en-route task cannot be reassigned'; end if;
  elsif task.status='en_route' then raise exception 'An en-route task cannot be unassigned'; end if;
  if chosen.id is not null and nullif(p_payload->>'scheduledAt','') is null and task.scheduled_at is null then raise exception 'Set a schedule before assigning a partner'; end if;
  update public.logistics_tasks set partner_id=chosen.id,
   scheduled_at=case when p_payload?'scheduledAt' then nullif(p_payload->>'scheduledAt','')::timestamptz else scheduled_at end,
   terminal=case when p_payload?'terminal' then nullif(p_payload->>'terminal','') else terminal end,
   hotel=case when p_payload?'hotel' then nullif(p_payload->>'hotel','') else hotel end,
   flight_number=case when p_payload?'flightNumber' then nullif(p_payload->>'flightNumber','') else flight_number end,
   pickup_or_venue_details=case when p_payload?'instructions' then nullif(p_payload->>'instructions','') else pickup_or_venue_details end,
   payout_amount_usd=case when p_payload?'payoutUsd' then nullif(p_payload->>'payoutUsd','')::numeric else payout_amount_usd end
  where id=task.id returning * into task;
  if chosen.id is not null and task.scheduled_at is null then raise exception 'An assigned task needs a schedule'; end if;
  if task.payout_amount_usd<0 then raise exception 'Payout cannot be negative'; end if;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,metadata) values(p_actor,'transport_assignment_saved','logistics_tasks',task.id,jsonb_build_object('previous_partner_id',prior_partner,'partner_id',task.partner_id));
  if chosen.id is not null then
   insert into public.notifications(user_id,title,body,link_url) values(chosen.id,'Travel assignment updated',task.patient_display_name||' · '||replace(task.task_type,'_',' ')||' · '||task.city,'/partner');
  end if;
  if prior_partner is not null and prior_partner is distinct from chosen.id then
   insert into public.notifications(user_id,title,body,link_url) values(prior_partner,'Travel assignment reassigned','An assignment was moved to another partner. Check your remaining assignments.','/partner');
  end if;
  return to_jsonb(task);
 elsif p_action='queue_profile' then
  if actor.role::text not in ('provider_owner','admin') then raise exception 'Unauthorized'; end if;
  kind:=p_payload->>'entityType'; entity:=(p_payload->>'entityId')::uuid;
  field_name:=p_payload->>'field'; content:=p_payload->>'text';
  if kind='doctor' then
   select primary_hospital_id,full_name into hospital,subject_name from public.doctors where id=entity for update;
   if subject_name is null then raise exception 'Specialist not found'; end if;
   if field_name not in ('professional_summary','qualifications') then raise exception 'Invalid review field'; end if;
  elsif kind='hospital' then
   select id,name into hospital,subject_name from public.hospitals where id=entity for update;
   if subject_name is null or field_name<>'summary' then raise exception 'Hospital not found'; end if;
  else raise exception 'Invalid profile type'; end if;
  if actor.role::text<>'admin' and actor.affiliated_hospital_id is distinct from hospital then raise exception 'Unauthorized hospital'; end if;
  if nullif(trim(content),'') is null then raise exception 'Review text is required'; end if;
  select * into review from public.compliance_reviews where entity_type=kind and entity_id=entity and status='pending' and coalesce(submission_metadata->>'kind','profile')='profile' order by created_at desc limit 1 for update;
  if review.id is null then
   insert into public.compliance_reviews(entity_type,entity_id,review_reason,flagged_text,submitted_by,status,submission_metadata)
   values(kind,entity,coalesce(p_payload->>'reason','Profile changed'),content,p_actor,'pending',jsonb_build_object('kind','profile','field',field_name,'hospital_id',hospital)) returning * into review;
  else
   update public.compliance_reviews set flagged_text=content,review_reason=coalesce(p_payload->>'reason','Profile changed'),submitted_by=p_actor,submission_metadata=jsonb_build_object('kind','profile','field',field_name,'hospital_id',hospital)
   where id=review.id returning * into review;
  end if;
  result:=coalesce(p_payload->'changes','{}'::jsonb);
  if kind='doctor' then update public.doctors set verification='Disputed',
   professional_summary=case when result?'professional_summary' then result->>'professional_summary' else professional_summary end,
   qualifications=case when result?'qualifications' then result->>'qualifications' else qualifications end,
   registration_number=case when result?'registration_number' then result->>'registration_number' else registration_number end,
   years_of_experience=case when result?'years_of_experience' then (result->>'years_of_experience')::integer else years_of_experience end,
   teleconsult_fee_usd=case when result?'teleconsult_fee_usd' then (result->>'teleconsult_fee_usd')::numeric else teleconsult_fee_usd end,
   languages_spoken=case when result?'languages_spoken' then array(select jsonb_array_elements_text(result->'languages_spoken')) else languages_spoken end,
   areas_of_expertise=case when result?'areas_of_expertise' then array(select jsonb_array_elements_text(result->'areas_of_expertise')) else areas_of_expertise end,
   is_claimed=case when result?'is_claimed' then (result->>'is_claimed')::boolean else is_claimed end,updated_at=now() where id=entity;
  else update public.hospitals set verification='Disputed',summary=case when result?'summary' then result->>'summary' else summary end,
   bed_count=case when result?'bed_count' then (result->>'bed_count')::integer else bed_count end,updated_at=now() where id=entity; end if;
  insert into public.notifications(user_id,title,body,link_url)
  select id,'Profile awaiting review',subject_name||' has new information to review.',case when role::text='admin' then '/admin/reviews' else '/compliance' end
  from public.user_profiles where is_active and role::text in ('admin','compliance_reviewer') and id<>p_actor;
  return to_jsonb(review);
 elsif p_action='resolve_review' then
  if actor.role::text not in ('admin','compliance_reviewer') then raise exception 'Unauthorized'; end if;
  select * into strict review from public.compliance_reviews where id=(p_payload->>'reviewId')::uuid;
  if review.entity_type='doctor' then perform 1 from public.doctors where id=review.entity_id for update;
  elsif review.entity_type='hospital' then perform 1 from public.hospitals where id=review.entity_id for update; end if;
  select * into strict review from public.compliance_reviews where id=review.id for update;
  if review.status<>'pending' then raise exception 'This review was already resolved. Refresh the queue'; end if;
  if p_payload?'expectedText' and review.flagged_text is distinct from p_payload->>'expectedText' then raise exception 'This profile changed while you reviewed it. Refresh the queue'; end if;
  kind:=p_payload->>'status'; content:=nullif(trim(p_payload->>'text'),'');
  if kind not in ('approved','reworded','rejected') then raise exception 'Invalid decision'; end if;
  if kind='reworded' and content is null then raise exception 'Revised wording is required'; end if;
  update public.compliance_reviews set status=kind,reviewer_id=p_actor,reviewed_by=p_actor,resolved_at=now(),reviewed_at=now(),resolution_notes=p_payload->>'notes',resolved_text=content where id=review.id returning * into review;
  if coalesce(review.submission_metadata->>'kind','profile')='profile' and review.entity_type in ('doctor','hospital') then
   field_name:=coalesce(review.submission_metadata->>'field',case when review.entity_type='doctor' then 'professional_summary' else 'summary' end);
   if kind='reworded' then
    if review.entity_type='doctor' and field_name='qualifications' then update public.doctors set qualifications=content where id=review.entity_id;
    elsif review.entity_type='doctor' then update public.doctors set professional_summary=content where id=review.entity_id;
    else update public.hospitals set summary=content where id=review.entity_id; end if;
   end if;
   select count(*) into pending_count from public.compliance_reviews where entity_type=review.entity_type and entity_id=review.entity_id and status='pending' and coalesce(submission_metadata->>'kind','profile')='profile';
   if review.entity_type='doctor' then update public.doctors set compliance=case when kind='rejected' then 'BLOCKED'::public.compliance_flag else 'CLEAN'::public.compliance_flag end,verification=case when kind='rejected' or pending_count>0 then 'Disputed'::public.verification_status else 'Reviewed'::public.verification_status end where id=review.entity_id;
   else update public.hospitals set compliance=case when kind='rejected' then 'BLOCKED'::public.compliance_flag else 'CLEAN'::public.compliance_flag end,verification=case when kind='rejected' or pending_count>0 then 'Disputed'::public.verification_status else 'Reviewed'::public.verification_status end where id=review.entity_id; end if;
  end if;
  if review.submitted_by is not null then insert into public.notifications(user_id,title,body,link_url) values(review.submitted_by,'Review decision recorded','Your submission was '||kind||'. Reference: '||review.id,case when (review.submission_metadata->>'kind')='patient_feedback' then '/patient/cases/'||(review.submission_metadata->>'case_id') else '/profile' end); end if;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,metadata) values(p_actor,'review_decision_recorded','compliance_reviews',review.id,jsonb_build_object('status',kind,'entity_id',review.entity_id));
  return to_jsonb(review);
 end if;
 raise exception 'Unknown role action';
end $$;
revoke all on function public.mb_role_action(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_role_action(text,uuid,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
