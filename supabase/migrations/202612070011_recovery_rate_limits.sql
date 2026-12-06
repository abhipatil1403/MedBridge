create table if not exists public.request_rate_limits (key text primary key,hits integer not null,expires_at timestamptz not null);
alter table public.request_rate_limits enable row level security;
revoke all on public.request_rate_limits from anon,authenticated;
grant all on public.request_rate_limits to service_role;
create or replace function public.mb_request_limit(p_key text,p_limit integer,p_window integer) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare current_hits integer; begin
 if p_limit<1 or p_limit>1000 or p_window<1 or p_window>86400 then raise exception 'Invalid limit'; end if;
 insert into request_rate_limits(key,hits,expires_at) values(p_key,1,now()+make_interval(secs=>p_window))
 on conflict(key) do update set hits=case when request_rate_limits.expires_at<=now() then 1 else request_rate_limits.hits+1 end,expires_at=case when request_rate_limits.expires_at<=now() then now()+make_interval(secs=>p_window) else request_rate_limits.expires_at end returning hits into current_hits;
 return current_hits<=p_limit;
end $$;
revoke all on function public.mb_request_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.mb_request_limit(text,integer,integer) to service_role;
select cron.schedule('medbridge-request-limit-cleanup','0 2 * * *','delete from public.request_rate_limits where expires_at<now()-interval ''1 day'';') where not exists(select 1 from cron.job where jobname='medbridge-request-limit-cleanup');
