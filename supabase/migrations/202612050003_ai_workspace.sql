begin;
create table if not exists public.ai_sessions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.user_profiles(id) on delete cascade,
 title text not null default 'New conversation' check(char_length(title) between 1 and 100),
 case_id uuid references public.cases(id) on delete set null,
 busy_until timestamptz, turn_token uuid,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists ai_sessions_owner on public.ai_sessions(user_id,updated_at desc);
create table if not exists public.ai_messages (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.ai_sessions(id) on delete cascade,
 user_id uuid not null references public.user_profiles(id) on delete cascade,
 role text not null check(role in ('user','assistant')), content text not null check(char_length(content)<=16000),
 cards jsonb not null default '[]', activity jsonb not null default '[]',
 created_at timestamptz not null default now()
);
create index if not exists ai_messages_session on public.ai_messages(session_id,created_at);
create table if not exists public.escalations (
 id uuid primary key default gen_random_uuid(), patient_id uuid not null references public.user_profiles(id),
 session_id uuid references public.ai_sessions(id) on delete set null, case_id uuid not null references public.cases(id) on delete cascade,
 patient_name text not null, country text, language text,
 escalation_reason text not null, ai_summary text not null, chat_transcript jsonb not null default '[]',
 status text not null default 'open' check(status in ('open','claimed','resolved')),
 assigned_coordinator_id uuid references public.user_profiles(id), claimed_by uuid references public.user_profiles(id),
 claimed_at timestamptz, resolved_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists ai_escalations_queue on public.escalations(status,created_at);
create unique index if not exists ai_one_open_handoff on public.escalations(session_id) where session_id is not null and status <> 'resolved';
create table if not exists public.recovery_checkins (
 id uuid primary key default gen_random_uuid(), patient_id uuid not null references public.user_profiles(id),
 case_id uuid not null references public.cases(id) on delete cascade,
 milestone_days integer not null check(milestone_days>0), treatment_date date not null, due_on date not null,
 status text not null default 'pending' check(status in ('pending','completed','review_requested')),
 notes text, lab_values jsonb not null default '[]', review_reason text,
 last_notified_at timestamptz, completed_at timestamptz, created_at timestamptz not null default now(),
 unique(case_id,milestone_days)
);
do $$ declare t text; begin
 foreach t in array array['ai_sessions','ai_messages','escalations','recovery_checkins'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
  execute format('grant select on public.%I to authenticated',t);
 end loop;
end $$;
drop policy if exists ai_session_owner on public.ai_sessions;
create policy ai_session_owner on public.ai_sessions for select to authenticated using(user_id=auth.uid());
drop policy if exists ai_message_owner on public.ai_messages;
create policy ai_message_owner on public.ai_messages for select to authenticated using(user_id=auth.uid() and exists(select 1 from public.ai_sessions s where s.id=session_id and s.user_id=auth.uid()));
create or replace function public.mb_ai_is_desk() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.user_profiles where id=auth.uid() and is_active and role in ('coordinator','case_manager','admin'));
$$;
revoke all on function public.mb_ai_is_desk() from public,anon;
grant execute on function public.mb_ai_is_desk() to authenticated;
drop policy if exists ai_handoff_owner_or_desk on public.escalations;
create policy ai_handoff_owner_or_desk on public.escalations for select to authenticated using(patient_id=auth.uid() or public.mb_ai_is_desk());
drop policy if exists ai_recovery_owner on public.recovery_checkins;
create policy ai_recovery_owner on public.recovery_checkins for select to authenticated using(patient_id=auth.uid());

create or replace function public.mb_ai_case(p_actor uuid,p_session uuid,p_summary text,p_specialty text default 'General Medicine',p_city text default '') returns jsonb
language plpgsql security definer set search_path=public as $$
declare s public.ai_sessions; c public.cases; coord uuid;
begin
 select * into s from public.ai_sessions where id=p_session and user_id=p_actor for update;
 if s.id is null or not exists(select 1 from public.user_profiles where id=p_actor and role='patient' and is_active) then raise exception 'Patient session required'; end if;
 if s.case_id is not null then
  select * into c from public.cases where id=s.case_id and patient_id=p_actor;
  if c.id is null then raise exception 'Case unavailable'; end if;
  if c.condition_summary='Medical reports shared for hospital review' and p_summary<>c.condition_summary then
   update public.cases set condition_summary=left(p_summary,8000),target_specialty=left(coalesce(nullif(p_specialty,''),'General Medicine'),160),preferred_cities=case when p_city='' then preferred_cities else array[left(p_city,80)] end where id=c.id and patient_id=p_actor returning * into c;
   insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text) values(c.id,p_actor,'patient','web_chatbot',left(p_summary,8000));
  end if;
 else
  select u.id into coord from public.user_profiles u where u.role='coordinator' and u.is_active and exists(select 1 from auth.users a where a.id=u.id) order by u.created_at limit 1;
  insert into public.cases(patient_id,assigned_coordinator_id,stage,tier,entry_channel,condition_summary,target_specialty,preferred_cities,preferred_language,visa_invitation_status)
   values(p_actor,coord,'1_new_inquiry','Free','web_chatbot',left(p_summary,8000),left(coalesce(nullif(p_specialty,''),'General Medicine'),160),case when p_city='' then '{}'::text[] else array[left(p_city,80)] end,(select preferred_language from public.user_profiles where id=p_actor),'not_requested') returning * into c;
  update public.ai_sessions set case_id=c.id,updated_at=now() where id=p_session;
  insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text) values(c.id,p_actor,'patient','web_chatbot',left(p_summary,8000));
 end if;
 return jsonb_build_object('id',c.id,'case_number',c.case_number);
end $$;

create or replace function public.mb_ai_handoff(p_actor uuid,p_session uuid,p_reason text,p_summary text,p_emergency boolean default false) returns jsonb
language plpgsql security definer set search_path=public as $$
declare s public.ai_sessions; c public.cases; u public.user_profiles; e public.escalations; transcript jsonb;
begin
 select * into s from public.ai_sessions where id=p_session and user_id=p_actor for update;
 if s.id is null then raise exception 'Session unavailable'; end if;
 select * into u from public.user_profiles where id=p_actor and is_active and role='patient';
 if u.id is null then raise exception 'Patient access required'; end if;
 if s.case_id is null then perform public.mb_ai_case(p_actor,p_session,p_reason); select * into s from public.ai_sessions where id=p_session; end if;
 select * into c from public.cases where id=s.case_id and patient_id=p_actor;
 if c.id is null then raise exception 'Case unavailable'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('role',m.role,'content',m.content,'cards',m.cards,'source',m.source,'created_at',m.created_at) order by m.created_at),'[]') into transcript from public.ai_messages m where m.session_id=s.id and m.user_id=p_actor;
 select * into e from public.escalations where session_id=s.id and status<>'resolved' for update;
 if e.id is not null then
  update public.escalations set chat_transcript=transcript,escalation_reason=left(p_reason,4000),ai_summary=left(p_summary,6000) where id=e.id returning * into e;
 else
  insert into public.escalations(patient_id,session_id,case_id,patient_name,country,language,escalation_reason,ai_summary,chat_transcript,assigned_coordinator_id)
   values(p_actor,s.id,c.id,u.full_name,u.country,u.preferred_language,left(p_reason,4000),left(p_summary,6000),transcript,c.assigned_coordinator_id) returning * into e;
  insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text) values(c.id,p_actor,'patient','web_chatbot','Care coordinator requested: '||left(p_reason,4000));
  insert into public.notifications(user_id,title,body,link_url) select id,'Care coordinator requested','Review '||c.case_number,case when role='admin' then '/admin/operations/'||c.id else '/ops/cases/'||c.id end from public.user_profiles where is_active and role in ('coordinator','case_manager','admin');
 end if;
 if p_emergency then update public.cases set emergency_flagged=true where id=c.id and patient_id=p_actor; end if;
 return jsonb_build_object('id',e.id,'case_id',c.id,'case_number',c.case_number,'status',e.status,'created_at',e.created_at,'assigned',e.assigned_coordinator_id is not null,'claimed',e.claimed_by is not null);
end $$;

create or replace function public.mb_ai_claim(p_actor uuid,p_escalation uuid,p_reply text default null,p_resolve boolean default false) returns jsonb
language plpgsql security definer set search_path=public as $$
declare e public.escalations;
begin
 if not exists(select 1 from public.user_profiles where id=p_actor and is_active and role in ('coordinator','case_manager','admin')) then raise exception 'Care team access required'; end if;
 select * into e from public.escalations where id=p_escalation for update;
 if e.id is null then raise exception 'Handoff unavailable'; end if;
 if e.status='resolved' then raise exception 'Already resolved'; end if;
 if e.claimed_by is not null and e.claimed_by<>p_actor then raise exception 'Another coordinator is handling this request'; end if;
 update public.escalations set status=case when p_resolve then 'resolved' else 'claimed' end,claimed_by=p_actor,claimed_at=coalesce(claimed_at,now()),resolved_at=case when p_resolve then now() end where id=e.id returning * into e;
 update public.cases set assigned_coordinator_id=p_actor where id=e.case_id;
 if nullif(trim(p_reply),'') is not null then
  insert into public.case_messages(case_id,sender_id,sender_type,channel,message_text) values(e.case_id,p_actor,'coordinator','web_chatbot',left(p_reply,10000));
  if e.session_id is not null then insert into public.ai_messages(session_id,user_id,role,content) values(e.session_id,e.patient_id,'assistant','Care team: '||left(p_reply,10000)); end if;
  insert into public.notifications(user_id,title,body,link_url) values(e.patient_id,'Your care team replied','A coordinator replied to your request.','/ai?session='||coalesce(e.session_id::text,''));
 end if;
 return jsonb_build_object('id',e.id,'status',e.status,'case_id',e.case_id);
end $$;
revoke all on function public.mb_ai_case(uuid,uuid,text,text,text),public.mb_ai_handoff(uuid,uuid,text,text,boolean),public.mb_ai_claim(uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.mb_ai_case(uuid,uuid,text,text,text),public.mb_ai_handoff(uuid,uuid,text,text,boolean),public.mb_ai_claim(uuid,uuid,text,boolean) to service_role;
do $$ declare t text; begin
 foreach t in array array['ai_sessions','ai_messages','escalations','recovery_checkins'] loop
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename=t) then execute format('alter publication supabase_realtime add table public.%I',t); end if;
 end loop;
end $$;
notify pgrst,'reload schema';
commit;
