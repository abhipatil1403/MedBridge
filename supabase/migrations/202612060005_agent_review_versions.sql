begin;
alter table public.agent_ops_actions add column revision integer not null default 1;
drop function public.mb_agent_review(uuid,uuid,text,text);
create function public.mb_agent_review(p_actor uuid,p_id uuid,p_decision text,p_expected_revision integer,p_note text default '') returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; begin
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role='admin') then raise exception 'Administrator access required'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'Choose a decision'; end if;
 select * into a from agent_ops_actions where id=p_id for update;
 if a.status<>'proposed' or a.revision<>p_expected_revision then raise exception 'This draft changed. Refresh and review the exact current content.'; end if;
 if p_decision='approved' and coalesce((a.quality->>'pass')::boolean,false)=false then raise exception 'Resolve quality issues before approval'; end if;
 update agent_ops_actions set status=p_decision,reviewed_by=p_actor,reviewed_at=now(),review_note=left(p_note,1000) where id=p_id returning * into a;
 insert into agent_ops_audit(actor_id,event,entity_id,details) values(p_actor,'action_'||p_decision,p_id::text,jsonb_build_object('kind',a.kind,'revision',a.revision));
 return to_jsonb(a);
end $$;
revoke all on function public.mb_agent_review(uuid,uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.mb_agent_review(uuid,uuid,text,integer,text) to service_role;
notify pgrst,'reload schema';
commit;
