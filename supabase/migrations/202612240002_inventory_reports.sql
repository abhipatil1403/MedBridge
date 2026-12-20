begin;
create table public.mb_blackouts(
 id uuid primary key default gen_random_uuid(),resource uuid not null references partner_resources(id),
 starts timestamptz not null,ends timestamptz not null check(ends>starts),
 owner_id uuid not null references user_profiles(id),created_at timestamptz not null default now(),
 unique(resource,starts,ends)
);
alter table mb_blackouts enable row level security;
revoke all on mb_blackouts from public,anon,authenticated;
grant select,insert,delete on mb_blackouts to service_role;

create function public.mb_pause_resource(actor uuid,p jsonb) returns void language plpgsql
 security invoker set search_path=public,pg_temp as $$
 declare rid uuid:=(p->>'resource')::uuid; first_at timestamptz:=(p->>'starts')::timestamptz;
 last_at timestamptz:=(p->>'ends')::timestamptz; n int:=coalesce((p->>'weeks')::int,1);
 begin
 perform 1 from partner_resources r join partner_businesses b on b.id=r.business_id
 join user_profiles u on u.id=b.owner_id and u.is_active and u.role='local_partner'
 where r.id=rid and b.owner_id=actor and b.status='approved' for update of r;
 if not found then raise exception 'Resource unavailable'; end if;
 if p->>'action'='remove' then
    delete from mb_blackouts where id=(p->>'id')::uuid and resource=rid and owner_id=actor;
    if not found then raise exception 'Unavailable';end if;
    return;
 end if;
 if n not between 1 and 12 or first_at is null or last_at is null or last_at<=first_at or last_at<=now() or not isfinite(first_at) or not isfinite(last_at)
  or (n>1 and last_at-first_at>interval '7 days') then raise exception 'Invalid period';end if;
 for i in 1..n loop
   if exists(select 1 from partner_sessions where resource_id=rid and status in ('hospital_review','proposed','confirmed')
     and starts<last_at and ends>first_at) then raise exception 'Resolve overlapping bookings first'; end if;
   insert into mb_blackouts(resource,starts,ends,owner_id) values(rid,first_at,last_at,actor);
   first_at:=first_at+interval '168 hours';last_at:=last_at+interval '168 hours';
 end loop;
end $$;
revoke all on function mb_pause_resource(uuid,jsonb) from public,anon,authenticated;
grant execute on function mb_pause_resource(uuid,jsonb) to service_role;
create function public.mb_check_blackout() returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 if new.resource_id is not null and new.status in ('hospital_review','proposed','confirmed') then
   perform 1 from partner_resources where id=new.resource_id for update;
   if exists(select 1 from mb_blackouts where resource=new.resource_id and starts<new.ends and ends>new.starts)
     then raise exception 'Resource blocked for selected dates'; end if;
 end if;
 return new;
end $$;
create trigger check_blackout before insert or update on partner_sessions for each row execute function mb_check_blackout();

create view public.mb_city_report with(security_invoker=true) as
 select coalesce(nullif(trim(city),''),'Unknown') city,count(*) listings,
 count(*) filter(where retrieved_at is null or retrieved_at<now()-interval '180 days') due_for_review
 from hospitals where is_active and deleted_at is null group by 1;
create view public.mb_settlement_report with(security_invoker=true) as
 select date_trunc('month',created_at at time zone 'UTC')::date period,details->>'Currency' currency,
 count(*) bookings,sum((details->>'Gross')::numeric) gross,sum((details->>'Fee')::numeric) fees,sum((details->>'Net')::numeric) net
 from care_entries where category='settlement' group by 1,2;
create view public.mb_agent_report with(security_invoker=true) as
 with records as (select job_id,count(*) n from agent_ops_run_outputs group by job_id)
 select j.agent_id,case when j.created_at>=now()-interval '7 days' then 'Latest 7 days' else 'Previous 7 days' end period,
 count(*) runs,count(*) filter(where j.status='failed') failures,
 count(*) filter(where j.status='succeeded') successes,
 count(*) filter(where j.status='succeeded' and records.n is null) without_links,
 coalesce(sum(records.n),0) linked_outputs
 from agent_ops_jobs j left join records on records.job_id=j.id
 where j.created_at>=now()-interval '14 days' group by 1,2;
revoke all on mb_city_report,mb_settlement_report,mb_agent_report from public,anon,authenticated;
grant select on mb_city_report,mb_settlement_report,mb_agent_report to service_role;
notify pgrst,'reload schema';
commit;
