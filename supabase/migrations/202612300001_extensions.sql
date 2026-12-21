begin;
alter table public.mb_work add column assisted_by uuid references public.user_profiles(id);
alter table public.caregiver_grants add column recovery_entry boolean not null default false;
create table public.mb_consent_events(
 id bigint generated always as identity primary key, grant_id uuid not null,
 patient uuid not null, action text not null, happened timestamptz not null default clock_timestamp()
);
create index mb_consent_lookup on public.mb_consent_events(grant_id,happened desc);
create function public.mb_consent_history() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare event_name text;
begin
 if tg_op='INSERT' then new.recovery_entry:=false; event_name:='Granted';
 elsif new.revoked_at is not null then new.recovery_entry:=false;event_name:='Revoked';
 elsif (old.scope,old.expires_at,old.revoked_at,old.case_id,old.patient_id,old.caregiver_id) is distinct from
       (new.scope,new.expires_at,new.revoked_at,new.case_id,new.patient_id,new.caregiver_id)
 then new.recovery_entry:=false;event_name:='Renewed';
 else event_name:=case when new.recovery_entry then 'Recovery enabled' else 'Recovery disabled' end;
 end if;
 insert into mb_consent_events(grant_id,patient,action) values(new.id,new.patient_id,event_name);
 return new;
end $$;
create trigger mb_consent_change before insert or update on public.caregiver_grants
 for each row execute function public.mb_consent_history();

create table public.mb_specialist_payments(
 visit uuid primary key references public.teleconsultations(id),doctor uuid not null,
 gross numeric(14,2) not null check(gross>0),net numeric(14,2) not null check(net>0 and net<=gross),
 reference text not null check(length(reference) between 3 and 80),
 recorded_by uuid not null, recorded_at timestamptz not null default clock_timestamp(),
 state text not null default 'reported' check(state in ('reported','confirmed','disputed')),
 answered_by uuid,answered_at timestamptz
);
create unique index mb_payment_ref on public.mb_specialist_payments(lower(reference));
create table public.mb_provider_reviews(
 id bigint generated always as identity primary key, entity uuid not null,kind text not null check(kind in ('fee','accreditation','closure')),
 evidence text not null check(length(evidence) between 5 and 300),reviewed date not null,
 reviewer uuid not null,changed_at timestamptz not null default clock_timestamp()
);
create index mb_review_index on public.mb_provider_reviews(entity,kind,changed_at desc);
alter table public.mb_consent_events enable row level security;
alter table public.mb_specialist_payments enable row level security;
alter table public.mb_provider_reviews enable row level security;
revoke all on public.mb_consent_events,public.mb_specialist_payments,public.mb_provider_reviews from public,anon,authenticated;

create function public.mb_extension(actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a user_profiles%rowtype; g caregiver_grants%rowtype; w mb_work%rowtype; v teleconsultations%rowtype;
 op text:=p->>'op'; src uuid:=(p->>'id')::uuid; target uuid; amount numeric;
 ref text:=trim(p->>'reference'); d date; today date:=(clock_timestamp() at time zone 'Asia/Kolkata')::date;
begin
 select * into a from user_profiles where id=actor and is_active for share;
 if not found then raise exception 'Access denied';end if;
 if op='choices' then
   if p->>'task'='assessment' and a.role='patient' then
     return (select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'label',m.label||' · '||left(m.id::text,8))),'[]') from mb_work m where m.kind='programme' and m.state='active' and m.recipient=actor and not exists(select 1 from mb_work r where r.kind='assessment' and r.source=m.id and r.due=current_date));
   elsif p->>'task'='programme' and a.role='doctor' then
     return (select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'label',u.full_name||' · '||coalesce(t.starts_at::date::text,left(t.id::text,8))) order by t.starts_at desc),'[]') from teleconsultations t join user_profiles u on u.id=t.patient_id where t.doctor_id=a.affiliated_doctor_id and t.status='completed');
   elsif p->>'task'='bed' and a.role='provider_owner' then
     return (select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'label',c.case_number)),'[]') from cases c where exists(select 1 from quotes q where q.case_id=c.id and q.hospital_id=a.affiliated_hospital_id and q.is_verified and q.status='accepted')
     and (select j.kind from journey_events j where j.case_id=c.id and j.hospital_id=a.affiliated_hospital_id order by j.created_at desc limit 1) in ('scheduled','admitted','treatment')
     and not exists(select 1 from mb_work m where m.kind='bed' and m.source=c.id and m.state='active'));
   elsif p->>'task'='invoice' and a.role='admin' then
     return (select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'label',left(e.source_id::text,8)||' · '||(e.details->>'Currency')||' '||(e.details->>'Net'))),'[]')
     from care_entries e join workspace_items i on i.id=e.source_id where e.category='settlement' and i.kind='partner_order' and i.status='completed'
       and not exists(select 1 from mb_work m where m.kind='invoice' and m.source=e.id));
   else raise exception 'Access denied';end if;
 elsif op in ('consent','allow','deny','assess') and a.role='patient' then
   select x.* into g from caregiver_grants x join cases c on c.id=x.case_id and c.patient_id=x.patient_id
    where x.id=src and actor in (x.patient_id,x.caregiver_id) for update of x,c;
   if not found then raise exception 'Access denied';end if;
   if op='consent' and g.patient_id=actor then
     return jsonb_build_object('reports',g.scope='reports' and g.revoked_at is null and g.expires_at>clock_timestamp() and exists(select 1 from user_profiles where id=g.caregiver_id and is_active and role='patient'),
       'enabled',exists(select 1 from user_profiles where id=g.caregiver_id and is_active and role='patient') and g.recovery_entry and g.revoked_at is null and g.expires_at>clock_timestamp(),
       'active',exists(select 1 from user_profiles where id=g.caregiver_id and is_active and role='patient') and g.revoked_at is null and g.expires_at>clock_timestamp(),
       'history',(select coalesce(jsonb_agg(jsonb_build_object('event',action,'at',happened) order by id desc),'[]') from mb_consent_events where grant_id=src and patient=actor));
   end if;
   if g.revoked_at is not null or g.expires_at<=clock_timestamp() or
      not exists(select 1 from user_profiles where id=case when actor=g.patient_id then g.caregiver_id else g.patient_id end and is_active and role='patient' for share)
     then raise exception 'Access denied';end if;
   if op in ('allow','deny') and actor=g.patient_id then
     update caregiver_grants set recovery_entry=(op='allow') where id=src;
     insert into notifications(user_id,title,body,link_url) values(g.caregiver_id,'Family access updated','Check your current permissions.','/workspace/caregivers');
   elsif actor=g.caregiver_id and g.recovery_entry then
     if op='consent' then
       return jsonb_build_object('programmes',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'label',m.label)),'[]')
         from mb_work m join teleconsultations t on t.id=m.source and t.case_id=g.case_id and t.patient_id=g.patient_id and t.status='completed'
         where m.kind='programme' and m.recipient=g.patient_id and m.state='active'));
     end if;
     select m.* into w from mb_work m join teleconsultations t on t.id=m.source and t.case_id=g.case_id and t.patient_id=g.patient_id and t.status='completed'
       join user_profiles u on u.id=m.author and u.is_active and u.role='doctor' and u.affiliated_doctor_id=t.doctor_id
       where m.id=(p->>'programme')::uuid and m.kind='programme' and m.recipient=g.patient_id and m.state='active' for update of m,t;
     if not found or coalesce(p->>'pain','') !~ '^(10|[0-9])$' or coalesce(p->>'mobility','') !~ '^(10|[0-9])$'
       or coalesce(length(trim(p->>'note')),0) not between 1 and 1800 then raise exception 'Check programme and scores';end if;
     insert into mb_work(kind,source,author,recipient,label,note,due,assisted_by) values('assessment',w.id,g.patient_id,w.author,
       (p->>'pain')||'/'||(p->>'mobility'),'Caregiver entry · '||trim(p->>'note'),current_date,actor);
     insert into notifications(user_id,title,body,link_url) select unnest(array[g.patient_id,w.author]),'Caregiver entry','Review the new recovery scores.','/workspace/care-services';
   else raise exception 'Access denied';end if;
 elsif op='statement' and a.role in ('admin','doctor') then
   return (select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'doctor',u.full_name||' · '||right(u.id::text,8),'date',t.starts_at,'fee',t.fee_usd,
       'state',coalesce(s.state,'due'),'reference',s.reference,'net',s.net,'recorded',s.recorded_at,'answered',s.answered_at)
       order by t.starts_at desc),'[]') from teleconsultations t join doctors u on u.id=t.doctor_id
       left join mb_specialist_payments s on s.visit=t.id and s.doctor=t.doctor_id
       where t.status='completed' and t.payment_status='paid' and t.fee_usd>0 and (a.role='admin' or t.doctor_id=a.affiliated_doctor_id));
 elsif op in ('report','confirmed','disputed') then
   select * into v from teleconsultations where id=src and payment_status='paid' and status='completed' and fee_usd>0 for update;
   if not found then raise exception 'Access denied';end if;
   if op='report' and a.role='admin' then
     if coalesce(p->>'amount','') !~ '^[0-9]{1,9}([.][0-9]{1,2})?$' then raise exception 'Invalid amount';end if;
     amount:=(p->>'amount')::numeric;
     insert into mb_specialist_payments(visit,doctor,gross,net,reference,recorded_by) values(src,v.doctor_id,v.fee_usd,amount,ref,actor);
     insert into notifications(user_id,title,body,link_url) select id,'Settlement reported','Check the external payment.','/workspace/care-services' from user_profiles where role='doctor' and is_active and affiliated_doctor_id=v.doctor_id;
   elsif op in ('confirmed','disputed') and a.role='doctor' and a.affiliated_doctor_id=v.doctor_id then
     update mb_specialist_payments set state=op,answered_by=actor,answered_at=clock_timestamp()
       where visit=src and doctor=v.doctor_id and state='reported' and gross=v.fee_usd returning recorded_by into target;
     if not found then raise exception 'Statement changed';end if;
     insert into notifications(user_id,title,body,link_url) values(target,'Settlement updated','Review the specialist response.','/workspace/care-services');
   else raise exception 'Access denied';end if;

 elsif op='providers' and a.role='admin' then
   return (select coalesce(jsonb_agg(jsonb_build_object('id',z.id,'name',z.name,'type',z.category,'active',z.active,'review',r.reviewed,'evidence',r.evidence,'kind',r.kind) order by z.name),'[]')
     from (select id,name||' · '||coalesce(city,'')||' · '||right(id::text,6) as name,'hospital' as category,is_active as active from hospitals where deleted_at is null
       union all select id,full_name||' · '||right(id::text,6),'doctor',is_active from doctors where deleted_at is null) z
     left join lateral (select * from mb_provider_reviews where entity=z.id order by changed_at desc limit 1) r on true);
 elsif op in ('fee','accreditation','closure') and a.role='admin' then
   d:=case when op='closure' then today else (p->>'date')::date end;
   if d is null or not isfinite(d) or (op='fee' and d>today) then raise exception 'Check verification date';end if;
   if op='fee' then
      perform 1 from doctors where id=src and is_active and deleted_at is null and teleconsult_fee_usd is not null for update;
   else
      perform 1 from hospitals where id=src and is_active and deleted_at is null for update;
   end if;
   if not found then raise exception 'Provider unavailable';end if;
   if op='closure' and exists(select 1 from mb_work where hospital=src and kind='bed' and state='active') then raise exception 'Release occupied beds first';end if;
   if op='closure' then update hospitals set is_active=false where id=src;end if;
   insert into mb_provider_reviews(entity,kind,evidence,reviewed,reviewer) values(src,op,ref,d,actor);
 else raise exception 'Access denied';end if;
 return 'true'::jsonb;
end $$;
revoke all on function public.mb_extension(uuid,jsonb),public.mb_consent_history() from public,anon,authenticated;
grant execute on function public.mb_extension(uuid,jsonb) to service_role;
commit;
select to_regclass('public.mb_specialist_payments') is not null as payments,
to_regclass('public.mb_provider_reviews') is not null as reviews,
to_regclass('public.mb_consent_events') is not null as consent,
has_function_privilege('service_role','public.mb_extension(uuid,jsonb)','execute') as worker,
not has_function_privilege('authenticated','public.mb_extension(uuid,jsonb)','execute') as isolated;
