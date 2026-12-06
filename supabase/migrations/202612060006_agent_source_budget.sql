begin;
create or replace function public.mb_agent_source_claim(p_id uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare s agent_ops_sources; units integer; begin
 select * into s from agent_ops_sources where id=p_id for update;
 if s.id is null then return null; end if;
 units:=case when s.kind='html' then 2 else 1 end;
 update agent_ops_sources set lease_token=gen_random_uuid(),lease_until=now()+interval '90 seconds',usage_date=current_date,
 usage_count=case when usage_date=current_date then usage_count+units else units end
 where id=p_id and enabled and (lease_until is null or lease_until<now()) and (next_fetch_at is null or next_fetch_at<=now())
 and (case when usage_date=current_date then usage_count else 0 end)+units<=requests_per_day
 and terms_reviewed_at>now()-interval '90 days' returning * into s;
 if not found then return null; end if;
 return to_jsonb(s);
end $$;
revoke all on function public.mb_agent_source_claim(uuid) from public,anon,authenticated;
grant execute on function public.mb_agent_source_claim(uuid) to service_role;
notify pgrst,'reload schema';
commit;
