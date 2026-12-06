alter table public.clinical_intakes add column if not exists guardian_name text not null default '';
alter table public.clinical_intakes add column if not exists guardian_relationship text not null default '';
alter table public.clinical_intakes add column if not exists guardian_confirmed boolean not null default false;
alter table public.teleconsultations add column if not exists patient_subject_name text;
create table if not exists public.clinical_intake_versions (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.user_profiles(id), version integer not null,
 snapshot jsonb not null, created_at timestamptz not null default now(), unique(owner_id,version)
);
alter table public.clinical_intake_versions enable row level security;
revoke all on public.clinical_intake_versions from anon,authenticated;
grant all on public.clinical_intake_versions to service_role;
create or replace function public.mb_intake_version() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.date_of_birth>current_date-interval '18 years' and (not new.guardian_confirmed or length(trim(new.guardian_name))<2 or length(trim(new.guardian_relationship))<2) then raise exception 'A parent or guardian must confirm a minor patient intake'; end if;
 if tg_op='UPDATE' then new.version:=old.version+1; end if;
 insert into clinical_intake_versions(owner_id,version,snapshot) values(new.owner_id,new.version,to_jsonb(new));return new;
end $$;
drop trigger if exists clinical_intake_version on public.clinical_intakes;
create trigger clinical_intake_version before insert or update on public.clinical_intakes for each row execute function public.mb_intake_version();
do $$ declare definition text; begin
 select pg_get_functiondef('public.mb_consult_action(uuid,text,jsonb)'::regprocedure) into definition;
 definition:=replace(definition,'result:=mb_consult_action_base_v1(p_actor,p_action,p_payload);','result:=mb_consult_action_base_v1(p_actor,p_action,p_payload);
 if p_action=''book'' then update teleconsultations set patient_subject_name=coalesce(patient_subject_name,(select patient_name from clinical_intakes where owner_id=p_actor),(select full_name from user_profiles where id=p_actor)) where id=(result->>''id'')::uuid returning to_jsonb(teleconsultations.*) into result; end if;');
 execute definition;
end $$;
revoke all on function public.mb_intake_version() from public,anon,authenticated;
grant execute on function public.mb_intake_version() to service_role;
