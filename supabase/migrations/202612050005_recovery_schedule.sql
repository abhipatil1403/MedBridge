begin;
create or replace function public.mb_recovery_schedule(p_actor uuid,p_case uuid,p_date date) returns void
language plpgsql security definer set search_path=public as $$
declare c public.cases; d integer;
begin
 select * into c from public.cases where id=p_case and patient_id=p_actor for update;
 if c.id is null or c.stage not in ('8_in_treatment','9_post_treatment_followup','10_closed') then raise exception 'Recovery scheduling is available after treatment begins'; end if;
 if p_date is null or p_date>current_date or p_date<current_date-36500 then raise exception 'Enter a valid treatment date'; end if;
 if exists(select 1 from public.recovery_checkins where case_id=p_case and status<>'pending' and treatment_date<>p_date) then raise exception 'Contact your care team to change a schedule with completed check-ins'; end if;
 foreach d in array array[7,30,90,180,365] loop
  insert into public.recovery_checkins(patient_id,case_id,milestone_days,treatment_date,due_on) values(p_actor,p_case,d,p_date,p_date+d)
  on conflict(case_id,milestone_days) do update set treatment_date=p_date,due_on=p_date+d where recovery_checkins.status='pending';
 end loop;
end $$;
create or replace function public.mb_recovery_submit(p_actor uuid,p_checkin uuid,p_notes text,p_labs jsonb,p_review text default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare r public.recovery_checkins; sid uuid; s integer;
begin
 select * into r from public.recovery_checkins where id=p_checkin and patient_id=p_actor for update;
 if r.id is null then raise exception 'Check-in unavailable'; end if;
 if r.status<>'pending' then return jsonb_build_object('saved',true,'already_submitted',true); end if;
 update public.recovery_checkins set notes=left(p_notes,6000),lab_values=p_labs,status=case when nullif(p_review,'') is not null then 'review_requested' else 'completed' end,review_reason=p_review,completed_at=now() where id=r.id;
 insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text)
 values(r.case_id,p_actor,'patient','web_chatbot','Recovery check-in, day '||r.milestone_days||': '||left(p_notes,6000)||case when p_review is not null then E'\nReview requested: '||p_review else '' end);
 if nullif(p_review,'') is not null then
  insert into public.ai_sessions(user_id,case_id,title) values(p_actor,r.case_id,'Recovery check-in review') returning id into sid;
  insert into public.ai_messages(session_id,user_id,role,content) values(sid,p_actor,'user',left(p_notes,6000)||E'\nReported measurements: '||p_labs::text);
  perform public.mb_ai_handoff(p_actor,sid,'Recovery check-in requires clinician review',E'• Recovery check-in, day '||r.milestone_days||E'\n• Patient-reported notes: '||left(p_notes,2000)||E'\n• Measurement changes: '||left(p_review,2000)||E'\n• Comparison is a review flag, not a diagnosis.\n• Ask the treating clinician to assess the original reports.');
 end if;
 if r.milestone_days>=365 then
  s=r.milestone_days+365;
  insert into public.recovery_checkins(patient_id,case_id,milestone_days,treatment_date,due_on) values(p_actor,r.case_id,s,r.treatment_date,r.treatment_date+s) on conflict do nothing;
 end if;
 return jsonb_build_object('saved',true,'review_requested',p_review is not null);
end $$;
create or replace function public.mb_recovery_reminders() returns integer
language plpgsql security definer set search_path=public as $$
declare r public.recovery_checkins; amount integer:=0;
begin
 for r in select * from public.recovery_checkins where status='pending' and due_on<=current_date and (last_notified_at is null or last_notified_at<now()-interval '7 days') for update skip locked loop
  insert into public.notifications(user_id,title,body,link_url) values(r.patient_id,'Recovery check-in due','Your scheduled recovery check-in is ready. Share an update with your care team.','/patient/cases/'||r.case_id||'?tab=recovery');
  update public.recovery_checkins set last_notified_at=now() where id=r.id;
  amount:=amount+1;
 end loop;
 return amount;
end $$;
revoke all on function public.mb_recovery_schedule(uuid,uuid,date),public.mb_recovery_submit(uuid,uuid,text,jsonb,text),public.mb_recovery_reminders() from public,anon,authenticated;
grant execute on function public.mb_recovery_schedule(uuid,uuid,date),public.mb_recovery_submit(uuid,uuid,text,jsonb,text),public.mb_recovery_reminders() to service_role;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('medbridge-recovery-reminders','0 8 * * *','select public.mb_recovery_reminders();');
notify pgrst,'reload schema';
commit;
