begin;
alter table public.agent_ops_sources drop constraint agent_ops_sources_kind_check;
alter table public.agent_ops_sources add constraint agent_ops_sources_kind_check check(kind in ('europe_pmc','world_bank','clinical_trials','html','osm_providers','official_providers'));
create table public.agent_ops_run_outputs (
 job_id uuid not null references public.agent_ops_jobs(id),kind text not null,ref text not null,title text not null,detail text,source_url text,
 primary key(job_id,kind,ref)
);
alter table public.agent_ops_run_outputs enable row level security;
revoke all on public.agent_ops_run_outputs from public,anon,authenticated;
grant select,insert,update on public.agent_ops_run_outputs to service_role;
create table public.agent_ops_provider_candidates (
 id uuid primary key default gen_random_uuid(), source_id uuid not null references public.agent_ops_sources(id),
 external_id text not null, job_id uuid references public.agent_ops_jobs(id), record jsonb not null,
 revision integer not null default 1, status text not null default 'pending' check(status in ('pending','published','rejected','duplicate')),
 target_id uuid, target_kind text, reviewed_by uuid references public.user_profiles(id), reviewed_at timestamptz, review_note text,
 created_at timestamptz not null default now(), last_seen_at timestamptz not null default now(), unique(source_id,external_id)
);
alter table public.agent_ops_provider_candidates enable row level security;
revoke all on public.agent_ops_provider_candidates from public,anon,authenticated;
grant select,insert,update on public.agent_ops_provider_candidates to service_role;

create table public.catalogue_provider_provenance (
 candidate_id uuid primary key references public.agent_ops_provider_candidates(id), target_id uuid not null,
 target_kind text not null, source_url text not null, official_url text not null, attribution text not null,
 license text not null, reviewed_at timestamptz not null default now(), registration_reference text,
 service_claims jsonb not null default '[]'
);
alter table public.catalogue_provider_provenance enable row level security;
create policy provider_provenance_read on public.catalogue_provider_provenance for select to anon,authenticated using(true);
grant select on public.catalogue_provider_provenance to anon,authenticated,service_role;

create function public.mb_agent_provider_stage(p_source uuid,p_job uuid,p_external text,p_record jsonb) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare candidate uuid;
begin
 if length(p_external)>300 or octet_length(p_record::text)>16000 or coalesce(length(p_record->>'name'),0)<2 then raise exception 'Invalid candidate'; end if;
 insert into agent_ops_provider_candidates(source_id,external_id,job_id,record) values(p_source,p_external,p_job,p_record)
 on conflict(source_id,external_id) do update set last_seen_at=now();
 -- Preserve reviewed snapshot and decisions. Changed feeds never silently overwrite them.
 select id into candidate from agent_ops_provider_candidates where source_id=p_source and external_id=p_external;
 return candidate;
end $$;

create function public.mb_agent_provider_decide(p_actor uuid,p_id uuid,p_revision integer,p_decision text,p_review jsonb) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
 declare c agent_ops_provider_candidates; target uuid; kind text; nm text; v_city text; official text; slug_value text;
begin
 if not exists(select 1 from user_profiles where id=p_actor and role='admin' and is_active) then raise exception 'Administrator required'; end if;
 select * into c from agent_ops_provider_candidates where id=p_id for update;
 if c.id is null or c.status<>'pending' or c.revision<>p_revision then raise exception 'Candidate changed or already reviewed'; end if;
 if coalesce(p_decision,'') not in ('publish','reject','duplicate') or coalesce(length(trim(p_review->>'note')),0)<10 then raise exception 'Decision and review note required'; end if;
 if p_decision='reject' then
  update agent_ops_provider_candidates set status='rejected',reviewed_by=p_actor,reviewed_at=now(),review_note=p_review->>'note',revision=revision+1 where id=p_id;
  return null;
 end if;
 if not exists(select 1 from agent_ops_sources where id=c.source_id and enabled and terms_reviewed_at>now()-interval '90 days') then raise exception 'Source permission review expired or source disabled'; end if;
 kind:=p_review->>'kind'; nm:=trim(p_review->>'name'); v_city:=trim(p_review->>'city'); official:=p_review->>'official_url';
 if coalesce(kind,'') not in ('hospital','doctor') or coalesce(length(nm),0)<2 or coalesce(length(v_city),0)<2 or coalesce(official,'') !~ '^https://[^ /]+/' then raise exception 'Name, city, kind and HTTPS official reference required'; end if;
 if jsonb_typeof(coalesce(p_review->'service_claims','[]'::jsonb))<>'array' then raise exception 'Invalid service claims'; end if;
 if exists(select 1 from jsonb_array_elements(coalesce(p_review->'service_claims','[]'::jsonb)) x where coalesce(x->>'url','') !~ '^https://' or coalesce(length(x->>'name'),0)<2) then raise exception 'Service claims require name and HTTPS evidence'; end if;
 -- Shared name/city lock serializes new listings from separate feed candidates.
 perform pg_advisory_xact_lock(hashtextextended(kind||lower(nm)||lower(v_city),0));
 if p_decision='duplicate' then
  target:=(p_review->>'target_id')::uuid;
  if kind='hospital' and not exists(select 1 from hospitals where id=target) then raise exception 'Hospital target missing'; end if;
  if kind='doctor' and not exists(select 1 from doctors where id=target) then raise exception 'Doctor target missing'; end if;
 else
  if kind='hospital' and exists(select 1 from hospitals where lower(trim(name))=lower(nm) and lower(trim(hospitals.city))=lower(v_city)) then raise exception 'Possible existing branch; review and link as duplicate'; end if;
  if kind='doctor' and exists(select 1 from doctors where lower(trim(full_name))=lower(nm) and lower(trim(doctors.city))=lower(v_city)) then raise exception 'Possible existing doctor; review and link as duplicate'; end if;
  if kind='doctor' and (c.record->>'kind'<>'doctor' or coalesce(length(p_review->>'registration_reference'),0)<10 or coalesce(length(p_review->>'specialty'),0)<2) then raise exception 'Individual doctor needs official identity, registration reference and specialty; map practices cannot be promoted as doctors'; end if;
  target:=gen_random_uuid();slug_value:=trim(both '-' from regexp_replace(lower(nm||'-'||v_city),'[^a-z0-9]+','-','g'))||'-'||left(target::text,8);
  if kind='hospital' then
   insert into hospitals(id,name,city,country,slug,source_url,source_tier,retrieved_at,verification,compliance,is_claimed,is_sponsored,has_intl_patient_dept)
   values(target,nm,v_city,'India',slug_value,official,'Official source reviewed',now(),'Source reviewed; credentials not certified','CLEAN',false,false,false);
  else
   insert into doctors(id,full_name,city,country,slug,specialty,qualifications,source_url,source_tier,retrieved_at,verification,compliance,is_claimed,is_sponsored)
   values(target,nm,v_city,'India',slug_value,p_review->>'specialty',coalesce(p_review->>'qualifications',''),official,'Official source reviewed',now(),'Source reviewed; credentials not certified','CLEAN',false,false);
  end if;
 end if;
 insert into catalogue_provider_provenance(candidate_id,target_id,target_kind,source_url,official_url,attribution,license,registration_reference,service_claims)
 values(c.id,target,kind,c.record->>'source_url',official,coalesce(c.record->>'attribution','Source attribution'),coalesce(c.record->>'license','Source-specific'),p_review->>'registration_reference',coalesce(p_review->'service_claims','[]'::jsonb));
 update agent_ops_provider_candidates set status=case when p_decision='publish' then 'published' else 'duplicate' end,target_id=target,target_kind=kind,
 reviewed_by=p_actor,reviewed_at=now(),review_note=p_review->>'note',revision=revision+1 where id=p_id;
 insert into agent_ops_audit(actor_id,event,entity_id,details) values(p_actor,'provider_'||p_decision,p_id::text,jsonb_build_object('target',target,'kind',kind));
 return target;
end $$;
revoke all on function public.mb_agent_provider_stage(uuid,uuid,text,jsonb),public.mb_agent_provider_decide(uuid,uuid,integer,text,jsonb) from public,anon,authenticated;
grant execute on function public.mb_agent_provider_stage(uuid,uuid,text,jsonb),public.mb_agent_provider_decide(uuid,uuid,integer,text,jsonb) to service_role;

create function public.mb_agent_provider_coverage() returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
 select coalesce(jsonb_agg(t),'[]'::jsonb) from (
  select coalesce(record->>'discovery_city','Unknown') as city,count(*) as discovered,
   count(*) filter(where status='pending') as pending,count(*) filter(where status='published') as published,
   count(*) filter(where status='duplicate') as duplicates,count(*) filter(where status='rejected') as rejected,
   count(*) filter(where record->>'kind'='doctor') as individual_doctor_candidates,max(last_seen_at) as last_seen
  from agent_ops_provider_candidates group by record->>'discovery_city' order by record->>'discovery_city'
 ) t;
$$;
revoke all on function public.mb_agent_provider_coverage() from public,anon,authenticated;
grant execute on function public.mb_agent_provider_coverage() to service_role;

create or replace function public.mb_agent_source_claim(p_id uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare s agent_ops_sources; units integer; begin
 select * into s from agent_ops_sources where id=p_id for update;
 if s.id is null then return null; end if;
 units:=case when s.kind in ('html','official_providers') then 2 else 1 end;
 update agent_ops_sources set lease_token=gen_random_uuid(),lease_until=now()+interval '90 seconds',usage_date=current_date,
 usage_count=case when usage_date=current_date then usage_count+units else units end
 where id=p_id and enabled and (lease_until is null or lease_until<now()) and (next_fetch_at is null or next_fetch_at<=now())
 and (case when usage_date=current_date then usage_count else 0 end)+units<=requests_per_day
 and terms_reviewed_at>now()-interval '90 days' returning * into s;
 if not found then return null; end if;
 return to_jsonb(s);
end $$;


notify pgrst,'reload schema';
commit;
