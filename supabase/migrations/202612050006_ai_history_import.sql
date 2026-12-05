begin;
alter table public.ai_sessions add column if not exists import_key text;
alter table public.ai_messages add column if not exists source text not null default 'live';
create unique index if not exists ai_import_once on public.ai_sessions(user_id,import_key) where import_key is not null;
create table if not exists public.ai_history_imports(
 user_id uuid not null references public.user_profiles(id) on delete cascade,
 import_key text not null,session_id uuid references public.ai_sessions(id) on delete set null,
 primary key(user_id,import_key)
);
alter table public.ai_history_imports enable row level security;
revoke all on public.ai_history_imports from public,anon,authenticated;
grant all on public.ai_history_imports to service_role;
create or replace function public.mb_ai_import(p_actor uuid,p_key text,p_title text,p_case uuid,p_messages jsonb) returns uuid
language plpgsql security definer set search_path=public as $$
declare sid uuid; fresh integer;
begin
 if not exists(select 1 from public.user_profiles where id=p_actor and is_active) then raise exception 'Account unavailable'; end if;
 if p_case is not null and not exists(select 1 from public.cases where id=p_case and patient_id=p_actor) then raise exception 'Case unavailable'; end if;
 insert into public.ai_history_imports(user_id,import_key) values(p_actor,p_key) on conflict do nothing;
 get diagnostics fresh=row_count;
 if fresh=0 then select session_id into sid from public.ai_history_imports where user_id=p_actor and import_key=p_key;return sid;end if;
 insert into public.ai_sessions(user_id,title,case_id,import_key) values(p_actor,left('Saved chat · '||p_title,100),p_case,p_key)
 on conflict(user_id,import_key) where import_key is not null do nothing returning id into sid;
 if sid is null then select id into sid from public.ai_sessions where user_id=p_actor and import_key=p_key;update public.ai_history_imports set session_id=sid where user_id=p_actor and import_key=p_key;return sid;end if;
 insert into public.ai_messages(session_id,user_id,role,content,source,created_at)
 select sid,p_actor,item->>'role',left(item->>'content',16000),'browser_import',now()+ordinality*interval '1 microsecond' from jsonb_array_elements(p_messages) with ordinality as m(item,ordinality);
 update public.ai_history_imports set session_id=sid where user_id=p_actor and import_key=p_key;
 return sid;
end $$;
revoke all on function public.mb_ai_import(uuid,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_ai_import(uuid,text,text,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
