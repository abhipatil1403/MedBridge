create unique index if not exists workspace_stage_once on public.workspace_items(case_id,(data->>'stageKey')) where data ? 'stageKey';
create or replace function public.mb_case_next_step() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare title_text text; note_text text; w workspace_items; begin
 if new.patient_id is null or not exists(select 1 from user_profiles where id=new.patient_id) then return new; end if;
 if tg_op='UPDATE' and new.stage is not distinct from old.stage then
  if new.assigned_coordinator_id is distinct from old.assigned_coordinator_id then update workspace_items set assignee_id=new.assigned_coordinator_id,updated_at=now() where case_id=new.id and data ? 'stageKey' and status not in ('completed','cancelled'); end if;
  return new;
 end if;
 title_text:=case new.stage when '1_new_inquiry' then 'Confirm your care request and relevant reports' when '2_qualification' then 'Confirm patient intake and questions for the care team' when '3_options_shared' then 'Review hospital options and ask about missing information' when '4_quote_requested' then 'Hospital review: follow up on the itemised quote' when '5_quote_sent' then 'Review inclusions, exclusions and validity before accepting' when '6_booking_confirmed' then 'Confirm appointment, payment arrangements and travel readiness' when '7_travel_planning' then 'Check visa, arrival, accommodation and pickup details' when '8_in_treatment' then 'Agree the discharge and follow-up plan with your provider' when '9_post_treatment_followup' then 'Confirm your recovery schedule and local clinician handover' when '10_closed' then 'Keep your records and arrange future follow-up when needed' else null end;
 if title_text is null then return new; end if;
 insert into workspace_items(kind,title,description,owner_id,assignee_id,case_id,status,due_at,data,created_by)
 values('task',title_text,'Your coordinator can agree the next action and delivery date with you. This checklist is coordination support, not clinical advice.',new.patient_id,new.assigned_coordinator_id,new.id,'open',now()+interval '2 days',jsonb_build_object('stageKey',new.stage),new.patient_id) on conflict do nothing returning * into w;
 if w.id is not null then insert into workspace_events(item_id,actor_id,to_status,note,version) values(w.id,new.patient_id,'open','Next step created for case stage '||new.stage,1); end if;
 return new;
end $$;
drop trigger if exists case_next_step on public.cases;
create trigger case_next_step after insert or update of stage,assigned_coordinator_id on public.cases for each row execute function public.mb_case_next_step();

-- Recovery escalation closes through the same assigned review workflow as other care work.
create or replace function public.mb_recovery_work_item() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare c cases; begin
 if new.status='review_requested' and (tg_op='INSERT' or old.status is distinct from new.status) then
  select * into c from cases where id=new.case_id;
  insert into workspace_items(kind,title,description,owner_id,assignee_id,case_id,due_at,data,created_by)
  values('aftercare','Recovery check-in: clinician review requested','The patient requested a clinician review or a measurement change needs human review. Arrange qualified review and record the response; do not interpret this as an automated diagnosis.',new.patient_id,c.assigned_coordinator_id,new.case_id,now()+interval '1 day',jsonb_build_object('recoveryCheckinId',new.id),new.patient_id);
 end if; return new;
end $$;
drop trigger if exists recovery_review_work on public.recovery_checkins;
create trigger recovery_review_work after insert or update of status on public.recovery_checkins for each row execute function public.mb_recovery_work_item();

-- Hospital staff are delegated capabilities explicitly; no role or user identity is impersonated.
do $$ declare definition text; begin
 select pg_get_functiondef('public.mb_consult_action_base_v1(uuid,text,jsonb)'::regprocedure) into definition;
 definition:=replace(definition, 'if not (a.role=''admin'' or (a.role::text=''doctor''', 'if not (exists(select 1 from public.staff_permissions sp where sp.user_id=a.id and sp.hospital_id=c.hospital_id and sp.is_active and sp.capability=case when p_action=''complete'' then ''clinical'' else ''scheduling'' end) or a.role=''admin'' or (a.role::text=''doctor''');
 execute definition;
end $$;

-- Account deletion requests in the original profile also appear in the operational queue.
create or replace function public.mb_privacy_work_item() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.action='dpdp_deletion_requested' and new.actor_id is not null then
  insert into workspace_items(kind,title,description,owner_id,created_by,data,due_at)
  values('privacy','Account retention and deletion review',left(coalesce(new.metadata->>'reason','Account holder requested a review.'),6000),new.actor_id,new.actor_id,jsonb_build_object('legacyRequestId',new.id,'requestedScope','account_review'),now()+interval '2 days');
 end if;return new;
end $$;
drop trigger if exists privacy_request_work on public.audit_logs;
create trigger privacy_request_work after insert on public.audit_logs for each row execute function public.mb_privacy_work_item();
revoke all on function public.mb_case_next_step(),public.mb_recovery_work_item(),public.mb_privacy_work_item() from public,anon,authenticated;
grant execute on function public.mb_case_next_step(),public.mb_recovery_work_item(),public.mb_privacy_work_item() to service_role;
