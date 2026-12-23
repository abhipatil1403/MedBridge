begin;
grant select on public.mb_care_records,public.mb_driver_dispatch to service_role;
grant update(task) on public.mb_driver_dispatch to service_role;
create table public.mb_packages(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.user_profiles(id),
 case_id uuid not null references public.cases(id) on delete cascade,
 quote_id uuid not null references public.quotes(id), name text not null check(length(name) between 1 and 70),
 items jsonb not null check(jsonb_typeof(items)='object'), created_at timestamptz default now(),
 unique(owner_id,case_id,name));
create table public.mb_openings(
 id uuid primary key default gen_random_uuid(),patient uuid not null references public.user_profiles(id), doctor uuid not null references public.doctors(id),
 joined timestamptz not null default clock_timestamp(), until_at timestamptz not null default now()+interval '30 days',
 offered timestamptz, deadline timestamptz, state text not null default 'waiting' check(state in ('waiting','offered','passed','left','expired','requested')));
create unique index mb_queue_once on public.mb_openings(patient,doctor) where state in ('waiting','offered');
create unique index mb_opening_once on public.mb_openings(doctor,offered) where state='offered';
create index mb_queue_fifo on public.mb_openings(doctor,joined) where state='waiting';
alter table public.mb_packages enable row level security;
alter table public.mb_openings enable row level security;
revoke all on public.mb_packages,public.mb_openings from anon,authenticated,public;
grant all on public.mb_packages,public.mb_openings to service_role;

create table public.mb_trip_stops(
 task uuid primary key references mb_driver_dispatch(task) on delete cascade,
 pickup text not null check(length(pickup) between 1 and 100),
 destination text not null check(length(destination) between 1 and 100),
 revision uuid not null default gen_random_uuid());
create table public.mb_commissions(
 period text primary key, net bigint not null, basis_points int not null check(basis_points between 0 and 10000),
 amount bigint not null, actor_id uuid not null references user_profiles(id), recorded timestamptz default now());
alter table mb_trip_stops enable row level security;
alter table mb_commissions enable row level security;
revoke all on mb_trip_stops,mb_commissions from public,anon,authenticated;
grant select,insert,update on mb_trip_stops to service_role;
grant select,insert on mb_commissions to service_role;

create function public.mb_slot_free(doc uuid,person uuid,start_time timestamptz) returns boolean language sql stable set search_path=public,pg_temp as $$
 select start_time>now()+interval '5 minutes' and start_time<=now()+interval '180 days'
 and exists(select 1 from doctors d join user_profiles u on u.affiliated_doctor_id=d.id and u.role='doctor' and u.is_active
 where d.id=doc and d.is_active and d.deleted_at is null and d.compliance<>'BLOCKED' and d.verification<>'Disputed')
 and exists(select 1 from doctor_availability a where a.doctor_id=doc and a.kind='available' and a.starts_at<=start_time and a.ends_at>=start_time+interval '30 minutes')
 and not exists(select 1 from doctor_availability a where a.doctor_id=doc and a.kind='blocked' and a.starts_at<start_time+interval '30 minutes' and a.ends_at>start_time)
 and not exists(select 1 from teleconsultations t where (t.doctor_id=doc or t.patient_id=person) and t.status not in ('completed','cancelled')
 and (t.payment_status='paid' or t.payment_due_at>now()) and t.starts_at<start_time+interval '30 minutes' and t.starts_at+make_interval(mins=>t.duration_minutes)>start_time)
$$;
create function public.mb_offer_openings(doc uuid default null) returns integer language plpgsql set search_path=public,pg_temp as $$
declare q mb_openings; candidate timestamptz; offered_count int:=0;
begin
 if not pg_try_advisory_xact_lock(7182511) then return 0; end if;
 update mb_openings set state='expired' where state in ('waiting','offered') and (until_at<=now() or deadline<=now());
 update mb_openings set state='waiting',offered=null,deadline=null where state='offered' and not mb_slot_free(doctor,patient,offered);
 for q in select o.* from mb_openings o join user_profiles u on u.id=o.patient and u.is_active and u.role='patient'
 where o.state='waiting' and (doc is null or o.doctor=doc) and exists(select from doctor_availability a where a.doctor_id=o.doctor and a.kind='available' and a.ends_at>now()+interval '70 minutes' and a.starts_at<o.until_at)
 order by o.joined,o.id limit 80 for update of o skip locked loop
 select t into candidate from doctor_availability a cross join lateral generate_series(a.starts_at+greatest(0,floor(extract(epoch from now()-a.starts_at)/1800)::int)*interval '30 minutes',least(a.ends_at-interval '30 minutes',now()+interval '30 days'),interval '30 minutes') t
 where a.doctor_id=q.doctor and a.kind='available' and a.ends_at>now() and t>now()+interval '40 minutes' and t<q.until_at
 and mb_slot_free(q.doctor,q.patient,t) and not exists(select 1 from mb_openings x where x.state in ('offered','requested') and x.deadline>now() and (x.doctor=q.doctor or x.patient=q.patient) and abs(extract(epoch from x.offered-t))<1800)
 order by t limit 1;
 if candidate is not null then
 update mb_openings set state='offered',offered=candidate,deadline=now()+interval '30 minutes' where id=q.id;
 insert into notifications(user_id,title,body,link_url) values(q.patient,'Consultation opening','Review the available time within 30 minutes.','/consultations?doctor='||q.doctor::text);
 offered_count:=offered_count+1;
 end if;
 end loop;
 return offered_count;
end $$;
create function public.mb_care_tools(actor uuid,p jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare a user_profiles; op text:=p->>'op'; k uuid:=(p->>'id')::uuid; q mb_openings; item record; ref uuid; base bigint; bp int; dispatch mb_driver_dispatch; stops mb_trip_stops;
begin
 select * into strict a from user_profiles where id=actor and is_active for share;
 if op in ('stops','route') then
 if a.role::text not in ('local_partner','driver') or (op='route' and a.role::text<>'local_partner') then raise exception 'Denied';end if;
 select m.* into strict dispatch from mb_driver_dispatch m join logistics_tasks l on l.id=m.task and l.partner_id=m.owner_id
 join user_profiles u on u.id=m.owner_id and u.role='local_partner' and u.is_active
 join mb_work w on w.id=m.vehicle and w.author=m.owner_id and w.kind='vehicle' and w.due>=current_date and w.state='approved'
 where m.task=k and l.status in ('assigned','delayed','en_route')
 and exists(select 1 from partner_businesses b where b.owner_id=m.owner_id and b.status='approved' and b.service_type='Transport')
 and ((actor=m.driver_id and a.role::text='driver') or (actor=m.owner_id and a.role='local_partner')) for update of m,l;
 select * into stops from mb_trip_stops where task=k;
 if op='route' then
 if (p->>'version')::uuid is distinct from stops.revision or (p->>'assignment')::uuid is distinct from dispatch.driver_id then raise exception 'Changed'; end if;
 insert into mb_trip_stops(task,pickup,destination) values(k,trim(p->>'pickup'),trim(p->>'destination'))
 on conflict(task) do update set pickup=excluded.pickup,destination=excluded.destination,revision=gen_random_uuid() returning * into stops;
 insert into notifications(user_id,title,body,link_url) values(dispatch.driver_id,'Transfer updated','Review the pickup and destination.','/driver');
 end if;
 return jsonb_build_object('pickup',stops.pickup,'destination',stops.destination,'version',stops.revision,'assignment',dispatch.driver_id);
 end if;
 if a.role='admin' and op in ('audit','commission') then
 if op='commission' then
 bp:=(p->>'bp')::int;
 select sum(case action when 'payment' then cents else -cents end) into strict base from mb_care_records
 where scope='billing' and action in ('payment','refund') and to_char(day,'YYYY-MM')=p->>'month' and day<date_trunc('month',now() at time zone 'Asia/Kolkata');
 if base is null or base<=0 or base is distinct from (p->>'net')::bigint then raise exception 'Refresh';end if;
 insert into mb_commissions(period,net,basis_points,amount,actor_id) values(p->>'month',base,bp,round(base::numeric*bp/10000),actor);
 end if;
 return jsonb_build_object(
 'commissions',(select coalesce(jsonb_agg(jsonb_build_object('period',period,'amount',amount,'bp',basis_points,'net',net)),'[]') from mb_commissions),
 'months',(select coalesce(jsonb_agg(m),'[]') from (select to_char(day,'YYYY-MM') as period,sum(case action when 'payment' then cents else -cents end) as net from mb_care_records where scope='billing' and action in ('payment','refund') group by 1 order by 1 desc limit 12) m),
 'cities',(select coalesce(jsonb_agg(c),'[]') from (select h.city,count(*) as listings,count(mp.hospital_id) as pins,count(*) filter(where h.retrieved_at is null or h.retrieved_at::timestamptz<now()-interval '90 days') as stale,(select count(distinct f.case_id) from quotes f join hospitals z on z.id=f.hospital_id where z.city=h.city and f.is_verified and f.status in ('sent','accepted')) as demand from hospitals h left join mb_points mp on mp.hospital_id=h.id where h.is_active and h.deleted_at is null group by h.city order by count(*) desc) c),
 'queue',(select count(*) from mb_openings where state in ('waiting','offered') and until_at>now() and (deadline is null or deadline>now())));
 end if;
 if a.role is distinct from 'patient' then raise exception 'Denied'; end if;
 if op in ('join','queue','leave','take') then
 if op<>'queue' then perform pg_advisory_xact_lock(7182511);end if;
 perform 1 from doctors d where d.id=k and d.deleted_at is null and d.is_active and d.compliance<>'BLOCKED' and d.verification<>'Disputed';
 if not found then raise exception 'Doctor unavailable';end if;
 if op='join' then
 update mb_openings set state='expired' where doctor=k and patient=actor and state in ('waiting','offered') and (until_at<=now() or deadline<=now());
 insert into mb_openings(patient,doctor) values(actor,k) on conflict do nothing;
 elsif op in ('leave','take') then
 select * into strict q from mb_openings where id=(p->>'entry')::uuid and patient=actor and doctor=k and state in ('waiting','offered') for update;
 if op='take' and (q.state<>'offered' or q.deadline<=now() or not mb_slot_free(k,actor,q.offered)) then raise exception 'Unavailable';end if;
 update mb_openings set state=case when op='take' then 'requested' else 'left' end where id=q.id;
 end if;
 if op<>'queue' then perform mb_offer_openings(k); end if;
 if op='take' then return jsonb_build_object('start',q.offered);end if;
 return coalesce((select jsonb_build_object('id',id,'state',state,'start',offered,'deadline',deadline,'until',until_at)
 from mb_openings where patient=actor and doctor=k and state in ('waiting','offered') and until_at>now() and (deadline is null or deadline>now())),'{}');
 end if;
 perform 1 from cases where id=k and patient_id=actor for update;
 if not found then raise exception 'Unavailable';end if;
 if op='save' then
 select id into strict ref from quotes where id=(p->>'quote')::uuid and case_id=k and is_verified and status in ('sent','accepted') and valid_until>=current_date for share;
 if jsonb_typeof(p->'items')<>'object' or (select count(*) from jsonb_object_keys(p->'items'))>30 or (select count(*) from mb_packages where owner_id=actor and case_id=k)>=20 then raise exception 'Check package';end if;
 for item in select * from jsonb_each_text(p->'items') loop
 perform 1 from partner_service_listings l join partner_businesses b on b.id=l.business_id where l.id=item.key::uuid and l.status='approved' and l.is_active and b.status='approved' and item.value~'^[1-9][0-9]{0,2}$' and (l.offer_expires_at is null or l.offer_expires_at>now()) for share;
 if not found then raise exception 'Listing changed';end if;
 end loop;
 insert into mb_packages(owner_id,case_id,quote_id,name,items) values(actor,k,ref,trim(p->>'name'),p->'items');
 elsif op='delete' then
 delete from mb_packages where owner_id=actor and case_id=k and id=(p->>'package')::uuid;
 if not found then raise exception 'Unavailable';end if;
 elsif op is distinct from 'packages' then raise exception 'Denied';end if;
 return jsonb_build_object('saved',(select coalesce(jsonb_agg(s order by s.created_at desc),'[]') from mb_packages s where case_id=k and owner_id=actor),
 'services',(select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'title',l.title,'category',l.category,'city',l.city,'price',l.price,'currency',l.currency,'unit',l.price_unit) order by l.title),'[]') from partner_service_listings l join partner_businesses b on b.id=l.business_id where l.status='approved' and l.is_active and b.status='approved' and l.id in (select id from partner_service_listings where status='approved' and is_active order by created_at desc limit 500) and (l.offer_expires_at is null or l.offer_expires_at>now())));
end $$;
revoke all on function public.mb_slot_free(uuid,uuid,timestamptz),public.mb_offer_openings(uuid),public.mb_care_tools(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_slot_free(uuid,uuid,timestamptz),public.mb_offer_openings(uuid),public.mb_care_tools(uuid,jsonb) to service_role;
commit;
