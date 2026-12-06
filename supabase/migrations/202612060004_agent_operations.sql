begin;
create table public.agent_ops_settings (
 id boolean primary key default true check(id), paused boolean not null default false,
 model_tokens_per_day integer not null default 30000 check(model_tokens_per_day between 0 and 1000000),
 emails_per_day integer not null default 20 check(emails_per_day between 0 and 200),
 updated_at timestamptz not null default now()
);
insert into public.agent_ops_settings(id) values(true);
create table public.agent_ops_agents (
 id text primary key, name text not null, purpose text not null, enabled boolean not null default true,
 interval_seconds integer not null check(interval_seconds between 300 and 604800),
 priority integer not null check(priority between 1 and 100), max_attempts integer not null default 3 check(max_attempts between 1 and 5),
 version integer not null default 1, last_scheduled_at timestamptz, updated_at timestamptz not null default now()
);
insert into public.agent_ops_agents(id,name,purpose,interval_seconds,priority) values
 ('finance','Finance watch','Reconcile payment status, due confirmations, refunds awaiting review, and recorded receivables/payables. Never moves money.',900,95),
 ('enquiries','Care enquiries','Prioritise patient and hospital response queues across countries, languages and timezones. Prepare coordinator replies.',600,90),
 ('partners','Partner success','Follow up new service enquiries, overdue business reviews and delayed ground support.',1200,80),
 ('research','Source research','Collect bounded evidence from permitted APIs and reviewed sources. Preserve provenance; never auto-approve providers.',21600,55),
 ('outreach','Partnership outreach','Prepare personalised NGO and service-provider campaigns for eligible contacts. Review each message before sending.',3600,45),
 ('content','Content studio','Prepare evidence-linked educational and publicity drafts from approved briefs. Publication requires review.',7200,40),
 ('quality','Quality supervisor','Find stale sources, stuck workers, ageing actions, blocked drafts and operational failures.',1800,85);
create table public.agent_ops_jobs (
 id uuid primary key default gen_random_uuid(), agent_id text not null references public.agent_ops_agents(id),
 dedupe_key text not null unique, priority integer not null, payload jsonb not null default '{}', checkpoint jsonb not null default '{}',
 status text not null default 'queued' check(status in ('queued','running','succeeded','failed','cancelled')),
 attempts integer not null default 0, max_attempts integer not null default 3, available_at timestamptz not null default now(),
 lease_token uuid, lease_until timestamptz, worker_id text, created_at timestamptz not null default now(), started_at timestamptz, finished_at timestamptz,
 error_code text, summary jsonb not null default '{}'
);
create index agent_ops_job_queue on public.agent_ops_jobs(status,available_at,priority desc);
create table public.agent_ops_events (
 id bigint generated always as identity primary key, job_id uuid references public.agent_ops_jobs(id) on delete cascade,
 step text not null, level text not null default 'info', message text not null, metrics jsonb not null default '{}', created_at timestamptz not null default now()
);
create table public.agent_ops_workers (id text primary key, heartbeat_at timestamptz not null default now(), version text not null, status text not null);
create table public.agent_ops_findings (
 id uuid primary key default gen_random_uuid(), agent_id text not null references public.agent_ops_agents(id), fingerprint text not null unique,
 title text not null, detail text not null, priority integer not null check(priority between 1 and 100),
 entity_type text not null, entity_id text, evidence jsonb not null default '{}',
 state text not null default 'open' check(state in ('open','resolved','muted')), owner_id uuid references public.user_profiles(id),
 first_seen_at timestamptz not null default now(), last_seen_at timestamptz not null default now()
);
create table public.agent_ops_sources (
 id uuid primary key default gen_random_uuid(), name text not null, kind text not null check(kind in ('europe_pmc','world_bank','clinical_trials','html')),
 url text not null, permission_url text not null, permission_note text not null, terms_reviewed_at timestamptz not null,
 enabled boolean not null default true, interval_seconds integer not null default 21600 check(interval_seconds between 3600 and 604800),
 requests_per_day integer not null default 4 check(requests_per_day between 1 and 24), config jsonb not null default '{}',
 last_fetched_at timestamptz, next_fetch_at timestamptz, etag text, last_modified text, failures integer not null default 0,
 lease_token uuid, lease_until timestamptz, usage_date date, usage_count integer not null default 0, last_error text, created_at timestamptz not null default now()
);
create table public.agent_ops_evidence (
 id uuid primary key default gen_random_uuid(), source_id uuid not null references public.agent_ops_sources(id), external_id text not null,
 title text not null, url text not null, excerpt text not null, content_hash text not null, metadata jsonb not null default '{}',
 review_status text not null default 'pending' check(review_status in ('pending','accepted','rejected')), reviewed_by uuid references public.user_profiles(id),
 first_seen_at timestamptz not null default now(), fetched_at timestamptz not null default now(), unique(source_id,external_id)
);
create table public.agent_ops_contacts (
 id uuid primary key default gen_random_uuid(), name text not null, organization text not null, email text not null unique,
 kind text not null check(kind in ('ngo','hospital','travel','service','media','other')), country text not null, language text not null default 'English',
 permission_reference text not null, outreach_allowed boolean not null default false, suppressed_at timestamptz,
 unsubscribe_token text not null unique default encode(gen_random_bytes(32),'hex'), created_at timestamptz not null default now()
);
create table public.agent_ops_campaigns (
 id uuid primary key default gen_random_uuid(), name text not null, goal text not null, audience_kind text not null,
 country text, priority integer not null default 50 check(priority between 1 and 100), daily_limit integer not null default 5 check(daily_limit between 1 and 50),
 status text not null default 'draft' check(status in ('draft','active','paused','completed')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.agent_ops_briefs (
 id uuid primary key default gen_random_uuid(), title text not null, audience text not null, instructions text not null,
 evidence_ids uuid[] not null default '{}', priority integer not null default 50 check(priority between 1 and 100),
 status text not null default 'queued' check(status in ('queued','drafted','published','cancelled')), created_at timestamptz not null default now()
);
create table public.agent_ops_ledger (
 id uuid primary key default gen_random_uuid(), direction text not null check(direction in ('receivable','payable')),
 counterparty_id uuid not null references public.user_profiles(id), case_id uuid references public.cases(id),
 reference text not null unique, description text not null, amount_minor bigint not null check(amount_minor>0), currency text not null check(currency ~ '^[A-Z]{3}$'),
 due_at timestamptz not null, status text not null default 'open' check(status in ('open','paid','cancelled')),
 created_by uuid not null references public.user_profiles(id), evidence_reference text not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.agent_ops_actions (
 id uuid primary key default gen_random_uuid(), agent_id text not null references public.agent_ops_agents(id), job_id uuid references public.agent_ops_jobs(id),
 dedupe_key text not null unique, kind text not null check(kind in ('portal_notification','case_reply','email','content_publish')),
 title text not null, payload jsonb not null, quality jsonb not null default '{}', priority integer not null default 50,
 status text not null default 'proposed' check(status in ('proposed','approved','executing','succeeded','failed','unknown','rejected','stale')),
 reviewed_by uuid references public.user_profiles(id), reviewed_at timestamptz, review_note text,
 lease_token uuid, lease_until timestamptz, result jsonb not null default '{}', created_at timestamptz not null default now(), finished_at timestamptz
);
create index agent_ops_action_queue on public.agent_ops_actions(status,priority desc);
create table public.agent_ops_publications (
 id uuid primary key default gen_random_uuid(), action_id uuid not null unique references public.agent_ops_actions(id),
 slug text not null unique, title text not null, summary text not null, body text not null, citations jsonb not null,
 status text not null default 'published' check(status in ('published','withdrawn')), reviewed_by uuid not null references public.user_profiles(id), published_at timestamptz not null default now()
);
create table public.agent_ops_effects (action_id uuid primary key references public.agent_ops_actions(id), kind text not null, result jsonb not null, created_at timestamptz not null default now());
create table public.agent_ops_usage (day date not null default current_date, kind text not null, units integer not null default 0, primary key(day,kind));
create table public.agent_ops_audit (id bigint generated always as identity primary key, actor_id uuid references public.user_profiles(id), event text not null, entity_id text, details jsonb not null default '{}', created_at timestamptz not null default now());

do $$ declare t text; begin for t in select tablename from pg_tables where schemaname='public' and tablename like 'agent_ops_%' loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
end loop; end $$;
grant usage,select on sequence public.agent_ops_events_id_seq,public.agent_ops_audit_id_seq to service_role;

create function public.mb_agent_schedule() returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare n integer; begin
 if (select paused from agent_ops_settings where id) then return 0; end if;
 insert into agent_ops_jobs(agent_id,dedupe_key,priority,max_attempts)
 select id,id||':'||version||':'||floor(extract(epoch from now())/interval_seconds)::bigint,priority,max_attempts
 from agent_ops_agents where enabled on conflict(dedupe_key) do nothing;
 get diagnostics n=row_count; return n;
end $$;
create function public.mb_agent_claim(p_worker text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare j agent_ops_jobs; begin
 if (select paused from agent_ops_settings where id) then return null; end if;
 update agent_ops_jobs set status=case when attempts>=max_attempts then 'failed' else 'queued' end,lease_token=null,lease_until=null,error_code='LEASE_EXPIRED',available_at=now()+interval '30 seconds' where status='running' and lease_until<now();
 update agent_ops_actions set status='unknown',result='{"reason":"Worker stopped during execution; inspect delivery before any retry."}',lease_token=null,lease_until=null where status='executing' and lease_until<now();
 select q.* into j from agent_ops_jobs q join agent_ops_agents a on a.id=q.agent_id where a.enabled and q.status='queued' and q.available_at<=now()
 order by least(100,q.priority+floor(extract(epoch from(now()-q.created_at))/3600)) desc,q.created_at for update of q skip locked limit 1;
 if j.id is null then return null; end if;
 update agent_ops_jobs set status='running',attempts=attempts+1,lease_token=gen_random_uuid(),lease_until=now()+interval '120 seconds',worker_id=left(p_worker,120),started_at=coalesce(started_at,now()),error_code=null where id=j.id returning * into j;
 return to_jsonb(j);
end $$;
create function public.mb_agent_checkpoint(p_id uuid,p_token uuid,p_checkpoint jsonb,p_done boolean default false,p_summary jsonb default '{}') returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin update agent_ops_jobs set checkpoint=p_checkpoint,lease_until=now()+interval '120 seconds',summary=p_summary,status=case when p_done then 'succeeded' else 'running' end,finished_at=case when p_done then now() else null end
 where id=p_id and lease_token=p_token and status='running' and lease_until>now(); return found; end $$;
create function public.mb_agent_fail(p_id uuid,p_token uuid,p_code text) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin update agent_ops_jobs set status=case when attempts>=max_attempts then 'failed' else 'queued' end,error_code=left(p_code,80),available_at=now()+make_interval(secs=>least(3600,30*power(2,attempts)::integer)),lease_token=null,lease_until=null where id=p_id and lease_token=p_token and status='running'; return found; end $$;
create function public.mb_agent_reserve(p_kind text,p_units integer,p_limit integer) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare u integer; begin
 if p_units<1 or p_limit<0 then return false; end if;
 insert into agent_ops_usage(day,kind,units) values(current_date,p_kind,0) on conflict do nothing;
 select units into u from agent_ops_usage where day=current_date and kind=p_kind for update;
 if u+p_units>p_limit then return false; end if;
 update agent_ops_usage set units=units+p_units where day=current_date and kind=p_kind; return true;
end $$;
create function public.mb_agent_source_claim(p_id uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare s agent_ops_sources; begin
 update agent_ops_sources set lease_token=gen_random_uuid(),lease_until=now()+interval '90 seconds',usage_date=current_date,usage_count=case when usage_date=current_date then usage_count+1 else 1 end
 where id=p_id and enabled and (lease_until is null or lease_until<now()) and (next_fetch_at is null or next_fetch_at<=now()) and (usage_date is distinct from current_date or usage_count<requests_per_day)
 and terms_reviewed_at>now()-interval '90 days' returning * into s;
 return case when s.id is null then null else to_jsonb(s) end;
end $$;
create function public.mb_agent_review(p_actor uuid,p_id uuid,p_decision text,p_note text default '') returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; begin
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role='admin') then raise exception 'Administrator access required'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'Choose a decision'; end if;
 select * into a from agent_ops_actions where id=p_id for update;
 if a.status<>'proposed' then raise exception 'This action changed. Refresh before reviewing.'; end if;
 if p_decision='approved' and coalesce((a.quality->>'pass')::boolean,false)=false then raise exception 'Resolve quality issues before approval'; end if;
 update agent_ops_actions set status=p_decision,reviewed_by=p_actor,reviewed_at=now(),review_note=left(p_note,1000) where id=p_id returning * into a;
 insert into agent_ops_audit(actor_id,event,entity_id,details) values(p_actor,'action_'||p_decision,p_id::text,jsonb_build_object('kind',a.kind));
 return to_jsonb(a);
end $$;
create function public.mb_agent_action_claim(p_id uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; begin
 if (select paused from agent_ops_settings where id) then return null; end if;
 update agent_ops_actions set status='executing',lease_token=gen_random_uuid(),lease_until=now()+interval '90 seconds'
 where id=p_id and status='approved' and exists(select 1 from user_profiles where id=reviewed_by and is_active and role='admin') returning * into a;
 return case when a.id is null then null else to_jsonb(a) end;
end $$;
-- Portal writes and effect receipt commit together. A retry cannot send a second notification/reply/publication.
create function public.mb_agent_portal_effect(p_id uuid,p_token uuid,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; r jsonb; recipient uuid; c public.cases; e uuid; begin
 select * into a from agent_ops_actions where id=p_id for update;
 select result into r from agent_ops_effects where action_id=p_id;
 if r is not null then return r; end if;
 if a.status<>'executing' or a.lease_token is distinct from p_token or a.lease_until<now() or a.payload<>p_payload then raise exception 'Action lease or reviewed payload changed'; end if;
 if not exists(select 1 from user_profiles where id=a.reviewed_by and is_active and role='admin') then raise exception 'Reviewer access changed'; end if;
 if a.kind='portal_notification' then
  recipient:=(a.payload->>'user_id')::uuid;
  if not exists(select 1 from user_profiles where id=recipient and is_active) then raise exception 'Recipient unavailable'; end if;
  if a.payload->>'context'='consultation_due' and not exists(select 1 from teleconsultations where id=(a.payload->>'entity_id')::uuid and patient_id=recipient and payment_status='unpaid' and workflow_state='awaiting_payment' and payment_due_at>now() and status<>'cancelled') then raise exception 'Payment reminder is no longer relevant'; end if;
  if a.payload->>'context'='ledger_due' and not exists(select 1 from agent_ops_ledger where id=(a.payload->>'entity_id')::uuid and counterparty_id=recipient and direction='receivable' and status='open') then raise exception 'Ledger reminder is no longer relevant'; end if;
  insert into notifications(user_id,title,body,link_url) values(recipient,left(a.payload->>'subject',160),left(a.payload->>'body',3000),a.payload->>'link') returning id into e;
 elsif a.kind='case_reply' then
  select * into c from cases where id=(a.payload->>'case_id')::uuid for update;
  if c.id is null or not exists(select 1 from case_messages where id=(a.payload->>'message_id')::uuid and case_id=c.id and sender_type='patient') then raise exception 'Case context changed'; end if;
  if exists(select 1 from case_messages where case_id=c.id and created_at>(select created_at from case_messages where id=(a.payload->>'message_id')::uuid) and sender_type in ('coordinator','provider','doctor','admin')) then raise exception 'The care team has already replied'; end if;
  insert into case_messages(case_id,sender_id,sender_type,channel,message_text) values(c.id,a.reviewed_by,'coordinator','web_chatbot',a.payload->>'body') returning id into e;
 elsif a.kind='content_publish' then
  if not exists(select 1 from agent_ops_briefs where id=(a.payload->>'brief_id')::uuid and status='drafted') then raise exception 'Content brief changed'; end if;
  if exists(select 1 from jsonb_array_elements_text(a.payload->'evidence_ids') x where not exists(select 1 from agent_ops_evidence where id=x.value::uuid and review_status='accepted')) then raise exception 'Evidence approval changed'; end if;
  insert into agent_ops_publications(action_id,slug,title,summary,body,citations,reviewed_by) values(a.id,a.payload->>'slug',a.payload->>'title',a.payload->>'summary',a.payload->>'body',a.payload->'citations',a.reviewed_by) returning id into e;
  update agent_ops_briefs set status='published' where id=(a.payload->>'brief_id')::uuid;
 else raise exception 'Unsupported portal effect'; end if;
 r:=jsonb_build_object('id',e,'kind',a.kind);
 insert into agent_ops_effects(action_id,kind,result) values(a.id,a.kind,r);
 update agent_ops_actions set status='succeeded',finished_at=now(),result=r,lease_until=null where id=a.id;
 return r;
end $$;
do $$ declare p record; begin for p in select oid::regprocedure sig from pg_proc where pronamespace='public'::regnamespace and proname like 'mb_agent_%' loop
 execute format('revoke all on function %s from public,anon,authenticated',p.sig);
 execute format('grant execute on function %s to service_role',p.sig);
end loop; end $$;
notify pgrst,'reload schema';
commit;
