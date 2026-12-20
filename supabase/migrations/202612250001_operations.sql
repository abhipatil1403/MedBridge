begin;
-- Each workflow has a fixed, server-derived audience. Never expose the tables to client tokens.
create table public.mb_work(
 id uuid primary key default gen_random_uuid(),kind text not null,source uuid,author uuid not null references user_profiles(id),
 recipient uuid references user_profiles(id),hospital uuid references hospitals(id),
 label text not null check(length(trim(label)) between 1 and 160),
 note text not null check(length(trim(note)) between 1 and 2000),
 state text not null default 'active',due date,created_at timestamptz not null default clock_timestamp(),
 decided_by uuid references user_profiles(id),decided_at timestamptz
);
create unique index mb_room_unique on mb_work(hospital,lower(trim(label))) where kind='bed' and state='active';
create unique index mb_case_bed on mb_work(source) where kind='bed' and state='active';
create unique index mb_vehicle_unique on mb_work(upper(trim(label))) where kind='vehicle' and state in ('pending','approved');
create unique index mb_invoice_unique on mb_work(source) where kind='invoice';
create unique index mb_rehab_day on mb_work(source,due) where kind='assessment';
create index mb_work_owner on mb_work(author,created_at);
create index mb_work_target on mb_work(recipient,created_at);
create table public.mb_pickup(
 task uuid primary key references logistics_tasks(id) on delete cascade,vehicle uuid references mb_work(id),
 driver uuid not null references user_profiles(id),patient uuid not null references user_profiles(id),
 code text,expires timestamptz not null,tries integer default 0,verified_at timestamptz
);
create table public.mb_push(
 endpoint text primary key,owner_id uuid not null references user_profiles(id),keys jsonb not null,
 pending timestamptz,attempts int default 0,created_at timestamptz default now()
);
create table public.mb_privacy(
 request uuid primary key references mb_requests(id),subject uuid unique references user_profiles(id),
 reviewer uuid references user_profiles(id),approved_at timestamptz not null default now(),
 state text not null default 'approved',finished_at timestamptz
);
do $$ declare tab text;begin
 foreach tab in array array['mb_work','mb_pickup','mb_push','mb_privacy'] loop
  execute format('alter table public.%I enable row level security',tab);
  execute format('revoke all on public.%I from public,anon,authenticated',tab);
  execute format('grant select,insert,update,delete on public.%I to service_role',tab);
 end loop;
end $$;
create function public.mb_work_write(actor uuid,p jsonb) returns uuid language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 a user_profiles%rowtype; w mb_work%rowtype; l logistics_tasks%rowtype; r mb_requests%rowtype;
 k text:=p->>'kind'; src uuid:=(p->>'source')::uuid; entry_title text:=trim(p->>'label'); body text:=trim(p->>'note');
 target uuid; h uuid; result uuid; flag text:='active'; deadline date:=nullif(p->>'due','')::date;
begin
 select * into a from user_profiles where id=actor and is_active;
 if not found then raise exception 'Account unavailable';end if;
 if k='guide' and a.role='doctor' and a.affiliated_doctor_id is not null then
   if entry_title is null or body is null then raise exception 'Topic and summary required';end if;
   flag:='pending';
 elsif k='vehicle' and a.role='local_partner' and exists(select 1 from partner_businesses where owner_id=actor and status='approved' and service_type='Transport') then
   if deadline is null or deadline<=current_date then raise exception 'Enter future expiry';end if;
   flag:='pending';
 elsif k in ('approve','reject','retire','complete','release') then
   select * into w from mb_work where id=src for update;
   if not found then raise exception 'Unavailable';end if;
   if k in ('approve','reject') and w.state='pending' and actor<>w.author and
     ((w.kind='guide' and a.role='doctor' and a.affiliated_doctor_id is not null and exists(select 1 from user_profiles where id=w.author and role='doctor' and is_active and affiliated_doctor_id<>a.affiliated_doctor_id))
      or (w.kind='vehicle' and a.role='admin')) then
     flag:=case when k='approve' then 'approved' else 'rejected' end;
   elsif k='retire' and w.kind in ('vehicle','guide') and w.state in ('approved','pending') and (a.role='admin' or w.author=actor or w.decided_by=actor) then flag:='retired';
   elsif k='complete' and w.kind='programme' and w.author=actor and a.role='doctor' and w.state='active' then flag:='completed';
   elsif k='release' and w.kind='bed' and a.role='provider_owner' and w.hospital=a.affiliated_hospital_id and w.state='active' then flag:='released';
   else raise exception 'Action unavailable';end if;
   update mb_work set state=flag,decided_by=actor,decided_at=now() where id=src;
   target:=coalesce(w.recipient,w.author);result:=src;
 elsif k='bed' and a.role='provider_owner' then
   h:=a.affiliated_hospital_id;
   perform 1 from cases where id=src for update;
   select patient_id into target from cases c where c.id=src and exists(select 1 from quotes where case_id=c.id and hospital_id=h and is_verified and status='accepted')
   and (select kind from journey_events where case_id=c.id and hospital_id=h order by created_at desc limit 1) in ('scheduled','admitted','treatment');
   if target is null then raise exception 'Schedule admission first';end if;
 elsif k='programme' and a.role='doctor' then
   select patient_id into target from teleconsultations where id=src and doctor_id=a.affiliated_doctor_id and status='completed';
   if target is null or deadline is null or deadline<current_date then raise exception 'Check visit and review date';end if;
 elsif k='assessment' and a.role='patient' then
   select author into target from mb_work where id=src and kind='programme' and state='active' and recipient=actor for update;
   deadline:=current_date;
   if target is null or entry_title is null or entry_title !~ '^(10|[0-9])/(10|[0-9])$' then raise exception 'Check daily scores';end if;
 elsif k='invoice' and a.role='admin' then
   select b.owner_id into target from care_entries e join workspace_items i on i.id=e.source_id join partner_businesses b on b.id=i.business_id
    where e.id=src and e.category='settlement' and i.kind='partner_order' and i.status='completed'
    and trim(e.details->>'Settlement reference')=entry_title and (e.details->>'Net')::numeric=body::numeric;
   if target is null then raise exception 'Reference or net payment mismatch';end if;
   select format('Gross %s %s · Fee %s · Net %s',details->>'Currency',details->>'Gross',details->>'Fee',details->>'Net') into body from care_entries where id=src;
   flag:='reconciled';
 elsif k='pickup' and a.role='local_partner' then
   select * into l from logistics_tasks where id=src and partner_id=actor and status='en_route' and task_type in ('airport_pickup','hospital_transfer') for update;
   if not found or not exists(select 1 from mb_work where author=actor and kind='vehicle' and id=(p->>'vehicle')::uuid and state='approved' and due>=current_date)
     or p->>'code' is null or p->>'code' !~ '^[0-9]{6}$' then raise exception 'Verified vehicle and active assignment required';end if;
   select patient_id into target from cases where id=l.case_id;
   insert into mb_pickup(task,vehicle,driver,patient,code,expires) values(src,(p->>'vehicle')::uuid,actor,target,p->>'code',now()+interval '10 minutes')
   on conflict(task) do update set vehicle=excluded.vehicle,code=excluded.code,expires=excluded.expires,tries=0
    where mb_pickup.verified_at is null and mb_pickup.expires<=now() and mb_pickup.driver=actor;
   if not found then raise exception 'Pickup already verified or code still active';end if;
   result:=src;
 elsif k='verify' and a.role='local_partner' then
   perform 1 from logistics_tasks where id=src and partner_id=actor and status='en_route' for update;
   if not found then raise exception 'Assignment unavailable';end if;
   update mb_pickup x set tries=tries+1,verified_at=case when code=p->>'code' then now() end,
    code=case when code=p->>'code' or tries>=4 then null else code end
    where task=src and driver=actor and tries<5 and verified_at is null and expires>now() and code is not null
    and exists(select 1 from mb_work where id=x.vehicle and state='approved' and due>=current_date)
    returning patient,case when verified_at is not null then task else null end into target,result;
   if result is null then return null;end if;
 elsif k='closure' and a.role='admin' and p->>'confirm'='yes' then
   select * into r from mb_requests where id=src and kind='account closure' and state='open' and sender<>actor for update;
   if not found or not exists(select 1 from user_profiles where id=r.sender and role='patient' and is_active)
    then raise exception 'Open patient request required';end if;
   insert into mb_privacy(request,subject,reviewer) values(src,r.sender,actor);
   update mb_requests set state='closed',changed_at=now() where id=src;
   insert into mb_request_log(request_id,actor,state) values(src,actor,'approved for closure');
   update user_profiles set is_active=false where id=r.sender;
   delete from mb_push where owner_id=r.sender;
   update mb_requests set state='withdrawn',changed_at=now() where sender=r.sender and kind='public review';
   return src;
 else raise exception 'Action unavailable';end if;
 if result is null then
   insert into mb_work(kind,source,author,recipient,hospital,label,note,state,due) values(k,src,actor,target,h,entry_title,body,flag,deadline) returning id into result;
 end if;
 if target is not null then
   insert into notifications(user_id,title,body,link_url) values(target,'Workspace update','Check your latest updates.','/workspace/care-services');
 end if;
 return result;
end $$;
revoke all on function mb_work_write(uuid,jsonb) from public,anon,authenticated;
grant execute on function mb_work_write(uuid,jsonb) to service_role;

create function public.mb_trip_guard() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.status='completed' and old.status is distinct from new.status and old.task_type in ('airport_pickup','hospital_transfer')
    and (exists(select 1 from mb_pickup where task=new.id)
         or exists(select 1 from mb_work where author=old.partner_id and kind='vehicle' and state='approved' and due>=current_date))
    and not exists(select 1 from mb_pickup where task=new.id and driver=old.partner_id and verified_at is not null) then
   raise exception 'Verify the pickup first';end if;
 if new.partner_id is distinct from old.partner_id or new.case_id is distinct from old.case_id or new.status in ('completed','cancelled') then
   delete from mb_pickup where task=new.id;
 end if;return new;
end $$;
create trigger mb_trip_check before update on logistics_tasks for each row execute function mb_trip_guard();
create function public.mb_release_room() returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 if new.kind in ('discharge','withdrawn') then
   update mb_work set state='released',decided_at=now(),decided_by=new.actor_id where source=new.case_id and kind='bed' and state='active' and hospital=new.hospital_id;
 end if;return new;
end $$;
create trigger mb_discharge after insert on journey_events for each row execute function mb_release_room();

create function public.mb_queue_push() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update mb_push set pending=clock_timestamp(),attempts=0 where owner_id=new.user_id;
 return new;
end $$;
create index mb_push_owner on mb_push(owner_id);
create trigger mb_notify_push after insert on notifications for each row execute function mb_queue_push();
revoke all on function mb_queue_push(),mb_trip_guard() from public,anon,authenticated;

create function public.mb_expire_ephemeral() returns void language plpgsql security invoker set search_path=public,pg_temp as $$
begin
 update mb_pickup set code=null where code is not null and expires<now();
 delete from care_entries where category='position' and created_at<now()-interval '2 minutes';
 delete from mb_push p where not exists(select 1 from user_profiles u where u.id=p.owner_id and u.is_active);
end $$;
revoke all on function mb_expire_ephemeral() from public,anon,authenticated;
grant execute on function mb_expire_ephemeral() to service_role;
do $$ begin
 if exists(select 1 from pg_extension where extname='pg_cron') then
   perform cron.schedule('mb-ephemeral','*/10 * * * *','select public.mb_expire_ephemeral()');
 end if;
end $$;
notify pgrst,'reload schema';
commit;
