begin;
create table public.mb_bed_inventory(
 hospital uuid not null references public.hospitals(id), label text not null,
 unavailable boolean not null default false, changed_by uuid references public.user_profiles(id),
 primary key(hospital,label), check(label=lower(trim(label)) and length(label) between 1 and 160)
);
insert into public.mb_bed_inventory(hospital,label)
select distinct hospital,lower(trim(label)) from public.mb_work
where kind='bed' and hospital is not null and state='active';

create table public.mb_theatre_slots(
 id uuid primary key default gen_random_uuid(), hospital uuid not null references public.hospitals(id),
 room text not null check(length(room) between 1 and 40),
 case_id uuid references public.cases(id), team text,
 starts timestamptz not null, ends timestamptz not null,
 author uuid not null references public.user_profiles(id), cancelled_by uuid references public.user_profiles(id),
 cancelled_at timestamptz,
 check(isfinite(starts) and isfinite(ends) and starts<ends and ends<=starts+interval '24 hours'),
 check((case_id is null and team is null) or (case_id is not null and team is not null and length(team) between 1 and 60))
);
create index mb_theatre_lookup on public.mb_theatre_slots(hospital,ends) where cancelled_at is null;
alter table public.mb_bed_inventory enable row level security;
alter table public.mb_theatre_slots enable row level security;
revoke all on public.mb_bed_inventory,public.mb_theatre_slots from public,anon,authenticated;

-- Guard allocations made through the existing admission form and assistant too.
create function public.mb_bed_check() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.kind='bed' and new.state='active' then
   insert into mb_bed_inventory(hospital,label,changed_by) values(new.hospital,lower(trim(new.label)),new.author)
   on conflict do nothing;
   perform 1 from mb_bed_inventory where hospital=new.hospital and label=lower(trim(new.label)) and not unavailable for update;
   if not found then raise exception 'Bed unavailable'; end if;
 end if;
 return new;
end $$;
create trigger mb_bed_check before insert or update of state,label,hospital on public.mb_work
for each row execute function public.mb_bed_check();

create function public.mb_close_theatre() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.kind in ('withdrawn','discharge') then
   update mb_theatre_slots set cancelled_at=now(),cancelled_by=new.actor_id
   where case_id=new.case_id and hospital=new.hospital_id and starts>now() and cancelled_at is null;
 end if;
 return new;
end $$;
create trigger mb_close_theatre after insert on public.journey_events for each row execute function public.mb_close_theatre();

create function public.mb_capacity(actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a user_profiles; h uuid; op text:=p->>'op'; unit text:=lower(trim(p->>'unit')); team_id text:=lower(trim(p->>'team'));
 c uuid; st timestamptz; en timestamptz; target uuid; rec mb_theatre_slots;
begin
 select * into a from user_profiles where id=actor and is_active for share;
 if not found then raise exception 'Access denied';end if;
 h:=a.affiliated_hospital_id;
 if a.role='patient' and op='mine' then
   return (select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'starts',s.starts,'ends',s.ends) order by s.starts),'[]'::jsonb)
    from mb_theatre_slots s join cases k on k.id=s.case_id
    where k.patient_id=actor and k.id=(p->>'case_id')::uuid and s.cancelled_at is null and s.ends>now());
 end if;
 if a.role is distinct from 'provider_owner' or h is null then raise exception 'Access denied';end if;
 if op='list' then
   return jsonb_build_object('beds',(select coalesce(jsonb_agg(jsonb_build_object('label',b.label,'unavailable',b.unavailable,'allocation',w.id,'source',w.source) order by b.label),'[]'::jsonb)
     from mb_bed_inventory b left join mb_work w on w.hospital=b.hospital and lower(trim(w.label))=b.label and w.kind='bed' and w.state='active' where b.hospital=h),
    'slots',(select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'room',s.room,'team',s.team,'caseId',s.case_id,'starts',s.starts,'ends',s.ends) order by s.starts),'[]'::jsonb)
     from mb_theatre_slots s where s.hospital=h and s.cancelled_at is null and s.ends>now()));
 end if;
 if op='register' then
   insert into mb_bed_inventory(hospital,label,changed_by) values(h,unit,actor);
 elsif op in ('block','restore') then
   perform 1 from mb_bed_inventory where hospital=h and label=unit and unavailable=(op='restore') for update;
   if not found or exists(select 1 from mb_work where hospital=h and kind='bed' and state='active' and lower(trim(label))=unit) then raise exception 'Bed unavailable';end if;
   update mb_bed_inventory set unavailable=(op='block'),changed_by=actor where hospital=h and label=unit;
 elsif op='cancel' then
   update mb_theatre_slots set cancelled_at=now(),cancelled_by=actor
    where id=(p->>'id')::uuid and hospital=h and starts>now() and cancelled_at is null returning * into rec;
   if not found then raise exception 'Slot unavailable';end if;
   select patient_id into target from cases where id=rec.case_id;
 elsif op in ('book','maintenance') then
   st:=(p->>'start')::timestamptz; en:=(p->>'end')::timestamptz;
   if st<now() or st>now()+interval '1 year' then raise exception 'Invalid date';end if;
   if op='book' then
     c:=(p->>'case_id')::uuid;
     select patient_id into target from cases where id=c for update;
     if target is null or not exists(select 1 from quotes where case_id=c and hospital_id=h and status='accepted' and is_verified)
       or coalesce((select kind from journey_events where case_id=c and hospital_id=h order by created_at desc limit 1),'') not in ('scheduled','admitted','treatment')
       then raise exception 'Active admission required';end if;
   else team_id:=null;end if;
   perform pg_advisory_xact_lock(hashtextextended(h::text,28));
   if exists(select 1 from mb_theatre_slots where hospital=h and cancelled_at is null and starts<en and ends>st
     and (room=unit or team=team_id or case_id=c)) then raise exception 'Room, team or case already booked';end if;
   insert into mb_theatre_slots(hospital,room,team,case_id,starts,ends,author) values(h,unit,team_id,c,st,en,actor);
 else raise exception 'Access denied';end if;
 if target is not null then
   insert into notifications(user_id,title,body,link_url) values(target,'Hospital schedule updated','Open your care journey to review the latest schedule.','/workspace/journey?case='||coalesce(c,rec.case_id)::text);
 end if;
 return 'true'::jsonb;
end $$;
revoke all on function public.mb_bed_check(), public.mb_close_theatre(), public.mb_capacity(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_capacity(uuid,jsonb) to service_role;
commit;

select to_regclass('public.mb_bed_inventory') is not null as beds,
       to_regclass('public.mb_theatre_slots') is not null as slots,
       has_function_privilege('service_role','public.mb_capacity(uuid,jsonb)','EXECUTE') as worker,
       not has_function_privilege('authenticated','public.mb_capacity(uuid,jsonb)','EXECUTE') as isolated;
