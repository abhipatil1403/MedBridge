begin;
create table if not exists public.voice_search_limits (
 key text primary key,
 window_start timestamptz not null,
 requests integer not null
);
alter table public.voice_search_limits enable row level security;
revoke all on public.voice_search_limits from anon,authenticated;
grant all on public.voice_search_limits to service_role;
create index if not exists mb_voice_limits_expiry on public.voice_search_limits(window_start);
create or replace function public.mb_allow_voice_search(p_key text) returns boolean
language plpgsql security definer set search_path=public as $$
declare amount integer;
begin
 if p_key !~ '^[a-f0-9]{64}$' then return false; end if;
 delete from public.voice_search_limits where window_start < now()-interval '10 minutes';
 insert into public.voice_search_limits(key,window_start,requests) values(p_key,now(),1)
 on conflict(key) do update set
  window_start=case when voice_search_limits.window_start < now()-interval '1 minute' then now() else voice_search_limits.window_start end,
  requests=case when voice_search_limits.window_start < now()-interval '1 minute' then 1 else voice_search_limits.requests+1 end
 returning requests into amount;
 return amount<=12;
end $$;
revoke all on function public.mb_allow_voice_search(text) from public,anon,authenticated;
grant execute on function public.mb_allow_voice_search(text) to service_role;
notify pgrst,'reload schema';
commit;
