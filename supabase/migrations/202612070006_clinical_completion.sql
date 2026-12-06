create table if not exists public.consultation_note_versions (
 id uuid primary key default gen_random_uuid(), consultation_id uuid not null references public.teleconsultations(id), version integer not null,
 author_id uuid references public.user_profiles(id), content text not null, created_at timestamptz not null default now(), unique(consultation_id,version)
);
alter table public.consultation_note_versions enable row level security;
revoke all on public.consultation_note_versions from anon,authenticated;
grant all on public.consultation_note_versions to service_role;
do $$ declare definition text; begin
 select pg_get_functiondef('public.mb_workspace_action(uuid,text,jsonb)'::regprocedure) into definition;
 definition:=replace(definition, 'else
    if not manager or s not in (''reviewing'',''waiting_patient'',''completed'',''cancelled'')', 'else
    if w.kind=''opinion'' and s=''completed'' then
     if w.consultation_id is null then raise exception ''Link the written-review appointment before completing a clinical opinion''; end if;
     select * into tc from teleconsultations where id=w.consultation_id;
     if not (a.role=''admin'' or (a.role::text=''doctor'' and a.affiliated_doctor_id=tc.doctor_id) or exists(select 1 from staff_permissions where user_id=a.id and hospital_id=tc.hospital_id and capability=''clinical'' and is_active)) then raise exception ''The assigned specialist must record the written opinion''; end if;
     perform mb_consult_action(a.id,''complete'',jsonb_build_object(''id'',tc.id,''notes'',note));
    end if;
    if not manager or s not in (''reviewing'',''waiting_patient'',''completed'',''cancelled'')');
 execute definition;
end $$;
-- The row lock in mb_consult_action prevents two competing summary versions.
do $$ declare definition text; begin
 select pg_get_functiondef('public.mb_consult_action(uuid,text,jsonb)'::regprocedure) into definition;
 definition:=replace(definition,'return result;','if p_action=''complete'' then insert into consultation_note_versions(consultation_id,version,author_id,content) select (result->>''id'')::uuid,coalesce((select max(version)+1 from consultation_note_versions where consultation_id=(result->>''id'')::uuid),1),p_actor,result->>''doctor_summary_notes''; end if; return result;');
 execute definition;
end $$;
