-- Serverless runtime only. Does not schedule calls or change existing approvals.
create table public.agent_ops_free_runtime (
 id boolean primary key default true check(id), day date not null default (now() at time zone 'UTC')::date,
 runs integer not null default 0, reserved_ms integer not null default 0, cpu_ms integer not null default 0,
 last_slot bigint, lease_token uuid, lease_until timestamptz
);
insert into public.agent_ops_free_runtime(id) values(true);
alter table public.agent_ops_free_runtime enable row level security;
revoke all on public.agent_ops_free_runtime from public, anon, authenticated;
grant all on public.agent_ops_free_runtime to service_role;

create function public.mb_agent_free_begin() returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare r agent_ops_free_runtime; today date := (now() at time zone 'UTC')::date;
 slot bigint := floor(extract(epoch from now())/1800)::bigint; token uuid := gen_random_uuid();
begin
 select * into r from agent_ops_free_runtime where id for update;
 if pg_database_size(current_database()) >= 400*1024*1024 then return null; end if;
 if coalesce((select paused from agent_ops_settings where id),true) or r.lease_until>now() then return null; end if;
 if r.day<>today then
   update agent_ops_free_runtime set day=today,runs=0,reserved_ms=0,cpu_ms=0 where id;
   r.runs:=0; r.reserved_ms:=0; r.cpu_ms:=0;
 end if;
 -- Reserve the whole function wall allowance. Lost invocations get NO refund.
 if r.last_slot=slot or r.runs>=48 or r.reserved_ms+45000>2160000 or r.cpu_ms+2000>120000 then return null; end if;
 update agent_ops_free_runtime set runs=r.runs+1,reserved_ms=r.reserved_ms+45000,cpu_ms=r.cpu_ms+2000,
   last_slot=slot,lease_token=token,lease_until=now()+interval '60 seconds' where id;
 return token;
end $$;

create function public.mb_agent_free_finish(p_token uuid,p_elapsed_ms integer,p_cpu_ms integer) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update agent_ops_free_runtime set reserved_ms=greatest(0,reserved_ms-45000+least(45000,greatest(0,p_elapsed_ms))),
   cpu_ms=greatest(0,cpu_ms-2000+greatest(0,p_cpu_ms)),lease_token=null,lease_until=null
 where id and lease_token=p_token;
 return found;
end $$;

create function public.mb_agent_free_schedule() returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare n integer;
begin
 if coalesce((select paused from agent_ops_settings where id),true) then return 0; end if;
 insert into agent_ops_jobs(agent_id,dedupe_key,priority,max_attempts)
 select a.id,'free:'||a.id||':'||a.version||':'||floor(extract(epoch from now())/greatest(a.interval_seconds,21600))::bigint,a.priority,a.max_attempts
 from agent_ops_agents a where a.enabled and not exists (
   select 1 from agent_ops_jobs j where j.agent_id=a.id and j.status in ('queued','running'))
 on conflict(dedupe_key) do nothing;
 get diagnostics n=row_count; return n;
end $$;

create function public.mb_agent_free_claim(p_worker text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare j agent_ops_jobs;
begin
 if coalesce((select paused from agent_ops_settings where id),true) then return null; end if;
 update agent_ops_jobs set status=case when attempts>=max_attempts then 'failed' else 'queued' end,
   lease_token=null,lease_until=null,error_code='LEASE_EXPIRED',available_at=now()+interval '30 seconds'
 where status='running' and lease_until<now();
 update agent_ops_actions set status='unknown',result='{"reason":"Worker stopped during execution; inspect delivery before any retry."}',lease_token=null,lease_until=null
 where status='executing' and lease_until<now();
 -- Least-recently-started agent first: finance cannot starve content/research.
 select q.* into j from agent_ops_jobs q join agent_ops_agents a on a.id=q.agent_id
 where a.enabled and q.status='queued' and q.available_at<=now()
 order by coalesce((select max(k.started_at) from agent_ops_jobs k where k.agent_id=q.agent_id),'-infinity'::timestamptz),q.priority desc,q.created_at
 for update of q skip locked limit 1;
 if j.id is null then return null; end if;
 update agent_ops_jobs set status='running',attempts=attempts+1,lease_token=gen_random_uuid(),
   lease_until=now()+interval '120 seconds',worker_id=left(p_worker,120),started_at=now(),error_code=null
 where id=j.id returning * into j;
 return to_jsonb(j);
end $$;

create function public.mb_agent_free_yield(p_id uuid,p_token uuid,p_checkpoint jsonb) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update agent_ops_jobs set checkpoint=p_checkpoint,status='queued',attempts=greatest(0,attempts-1),
   error_code='SERVERLESS_YIELD',available_at=now()+interval '30 seconds',lease_token=null,lease_until=null
 where id=p_id and lease_token=p_token and status='running';
 return found;
end $$;

revoke all on function public.mb_agent_free_begin(),public.mb_agent_free_finish(uuid,integer,integer),public.mb_agent_free_schedule(),public.mb_agent_free_claim(text),public.mb_agent_free_yield(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_agent_free_begin(),public.mb_agent_free_finish(uuid,integer,integer),public.mb_agent_free_schedule(),public.mb_agent_free_claim(text),public.mb_agent_free_yield(uuid,uuid,jsonb) to service_role;

-- Bound operational telemetry only. Review/audit/evidence/action histories are retained.
create function public.mb_agent_free_prune() returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 delete from agent_ops_events where id in (select id from agent_ops_events where created_at<now()-interval '14 days' order by id limit 1000);
 delete from agent_ops_workers where heartbeat_at<now()-interval '2 days';
 delete from agent_ops_usage where day<(now() at time zone 'UTC')::date-14;
end $$;
revoke all on function public.mb_agent_free_prune() from public,anon,authenticated;
grant execute on function public.mb_agent_free_prune() to service_role;
