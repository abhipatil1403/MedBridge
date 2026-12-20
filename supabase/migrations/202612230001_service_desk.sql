begin;
create table if not exists public.care_entries(
 id uuid primary key default gen_random_uuid(),
 category text not null,
 source_id uuid not null,
 author uuid not null references public.user_profiles(id),
 recipient uuid references public.user_profiles(id),
 details jsonb not null check(jsonb_typeof(details)='object' and octet_length(details::text)<=8000),
 created_at timestamptz not null default clock_timestamp()
);
create index if not exists care_entry_scope on public.care_entries(category,source_id,created_at desc);
create unique index if not exists care_once on public.care_entries(category,source_id) where category in ('review','settlement');
alter table public.care_entries enable row level security;
revoke all on public.care_entries from public,anon,authenticated;
grant select,insert,delete on public.care_entries to service_role;

create or replace function public.mb_care_write(actor uuid, payload jsonb) returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 a user_profiles%rowtype; t teleconsultations%rowtype; w workspace_items%rowtype;
 b partner_businesses%rowtype; e care_entries%rowtype;
 k text:=payload->>'category'; source uuid:=(payload->>'source')::uuid;
 d jsonb:=payload->'details'; target uuid; result_id uuid; fields text[]; f text;
 prior text; next_state text:=d->>'Status'; fee numeric; gross numeric;
begin
 select * into a from user_profiles where id=actor and is_active;
 if not found or source is null or jsonb_typeof(d) is distinct from 'object' then raise exception 'Unavailable'; end if;
 perform pg_advisory_xact_lock(hashtext('care-entry'),hashtext(source::text));
 if k in ('visa','claim') and a.role='patient' and exists(select 1 from cases where id=source and patient_id=actor) then
   fields:=case when k='visa' then array['Status','Reference','Next step','Due date'] else array['Status','Insurer','Reference','Next step','Due date'] end;
   if (d->>'Due date')::date is null or next_state not in ('Preparing','Submitted','More information','Approved','Rejected','Closed') then raise exception 'Check status and date'; end if;
   select details->>'Status' into prior from care_entries where category=k and source_id=source and details->>'Reference'=d->>'Reference' order by created_at desc limit 1;
   if prior='Closed' then raise exception 'This reference is closed'; end if;
 elsif k in ('note','medication','exercise','review') then
   select * into t from teleconsultations where id=source and status='completed';
   if not found then raise exception 'Completed consultation required'; end if;
   if k='review' and a.role='patient' and t.patient_id=actor then
     fields:=array['Doctor rating','Hospital rating'];
     if d->>'Doctor rating' !~ '^[1-5]$' or d->>'Hospital rating' !~ '^[1-5]$' or t.hospital_id is null then raise exception 'Choose valid ratings'; end if;
   elsif k<>'review' and a.role='doctor' and t.doctor_id=a.affiliated_doctor_id and t.patient_id is not null then
     target:=t.patient_id;
     fields:=case k when 'exercise' then array['Exercise','Instructions','Frequency','Review date']
       when 'medication' then array['Medication','Directions','Duration','Review date']
       else array['Consultation summary','Next steps','Review date'] end;
     if (d->>'Review date')::date<current_date then raise exception 'Check review date'; end if;
   else raise exception 'Consultation unavailable'; end if;
 elsif k='progress' and a.role='patient' then
   select * into e from care_entries where id=source and recipient=actor and category='exercise';
   if not found then raise exception 'Programme unavailable'; end if;
   fields:=array['Status','Progress note']; target:=e.author;
   if next_state not in ('Done','Skipped','Need help') then raise exception 'Choose progress'; end if;
 elsif k in ('branch','delegate') and a.role='local_partner' then
   select * into b from partner_businesses where id=source and owner_id=actor and status='approved';
   if not found then raise exception 'Business unavailable'; end if;
   if k='branch' then fields:=array['Branch','City','Address'];
   else
     fields:=array['Branch','Staff email','Access'];
     select id into target from user_profiles where lower(email)=lower(d->>'Staff email') and role='local_partner' and is_active and id<>actor;
     if target is null or d->>'Access' not in ('Grant','Revoke') or not exists(select 1 from care_entries where source_id=source and category='branch' and details->>'Branch'=d->>'Branch') then raise exception 'Use an existing branch and active partner account'; end if;
   end if;
 elsif k='rota' and a.role='local_partner' then
   fields:=array['Branch','Date','Shift'];
   if (d->>'Date')::date<current_date then raise exception 'Choose a future shift'; end if;
   select owner_id into target from partner_businesses where id=source and status='approved';
   if target is null or (select details->>'Access' from care_entries where category='delegate' and source_id=source and author=target and recipient=actor and details->>'Branch'=d->>'Branch' order by created_at desc limit 1) is distinct from 'Grant' then raise exception 'Staff access required'; end if;
 elsif k='settlement' and a.role='admin' then
   fields:=array['Commission percent','Settlement reference'];
   select * into w from workspace_items where id=source and kind='partner_order' and status='completed';
   if not found or d->>'Commission percent' !~ '^[0-9]{1,3}([.][0-9]{1,2})?$' then raise exception 'Completed booking and rate required'; end if;
   gross:=(w.data->>'amount')::numeric;
   if gross is null or gross<=0 or (d->>'Commission percent')::numeric>100 then raise exception 'Check amount and commission'; end if;
   fee:=round(gross*(d->>'Commission percent')::numeric/100,2);
   select owner_id into target from partner_businesses where id=w.business_id;
 elsif k in ('position','stop') and a.role='local_partner' then
   select c.patient_id into target from logistics_tasks l join cases c on c.id=l.case_id
   where l.id=source and l.partner_id=actor and l.status='en_route' and l.task_type in ('airport_pickup','hospital_transfer');
   if target is null then raise exception 'Active assigned trip required'; end if;
   delete from care_entries where category='position' and source_id=source;
   if k='stop' then return source; end if;
   fields:=array['Latitude','Longitude'];
   if (d->>'Latitude')::numeric not between -90 and 90 or (d->>'Longitude')::numeric not between -180 and 180 then raise exception 'Invalid location'; end if;
 else raise exception 'Action unavailable'; end if;
 if d-fields <> '{}'::jsonb then raise exception 'Unexpected fields'; end if;
 foreach f in array fields loop
   if jsonb_typeof(d->f) is distinct from 'string' or length(trim(d->>f)) not between 1 and 1000 then raise exception 'Complete all fields'; end if;
 end loop;
 if k='settlement' then d:=d||jsonb_build_object('Gross',gross,'Currency',w.data->>'currency','Fee',fee,'Net',gross-fee); end if;
 insert into care_entries(category,source_id,author,recipient,details) values(k,source,actor,target,d) returning id into result_id;
 if target is not null and k<>'position' then
   insert into notifications(user_id,title,body,link_url) values(target,'Workspace update','Open your service desk to review the update.','/workspace/desk');
 end if;
 return result_id;
end $$;
revoke all on function public.mb_care_write(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_care_write(uuid,jsonb) to service_role;
create or replace function public.mb_end_location() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if new.status<>'en_route' or old.partner_id is distinct from new.partner_id then
 delete from care_entries where category='position' and source_id=new.id;
 end if;
 return new;
end $$;
drop trigger if exists mb_end_location on public.logistics_tasks;
create trigger mb_end_location after update on public.logistics_tasks for each row execute function public.mb_end_location();
create or replace view public.care_ratings with(security_invoker=true) as
 select t.doctor_id,t.hospital_id,(e.details->>'Doctor rating')::int doctor_rating,(e.details->>'Hospital rating')::int hospital_rating
 from care_entries e join teleconsultations t on t.id=e.source_id where e.category='review' and t.status='completed';
revoke all on public.care_ratings from public,anon,authenticated;
grant select on public.care_ratings to service_role;
notify pgrst,'reload schema';
commit;
