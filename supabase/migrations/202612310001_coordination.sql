begin;
create table public.mb_moves(
 id uuid primary key default gen_random_uuid(), slot uuid not null references public.mb_theatre_slots,
 previous timestamptz not null, proposed timestamptz not null, author uuid not null references public.user_profiles,
 created_at timestamptz not null default now());
create table public.mb_adjustments(
 id uuid primary key default gen_random_uuid(), move_id uuid not null references public.mb_moves,
 session_id uuid not null references public.partner_sessions, requester uuid not null references public.user_profiles,
 previous timestamptz not null, proposed timestamptz not null, state text not null default 'pending'
 check(state in ('pending','approved','declined','withdrawn')), decided_by uuid references public.user_profiles, decided_at timestamptz,
 unique(move_id,session_id));
create unique index mb_one_adjustment on public.mb_adjustments(session_id) where state='pending';
create table public.mb_passes(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.user_profiles,
 case_id uuid not null references public.cases on delete cascade,
 digest text unique not null, expires_at timestamptz not null, revoked_at timestamptz,
 created_at timestamptz not null default now(), views integer not null default 0);
create table public.mb_points(
 hospital_id uuid primary key references public.hospitals on delete cascade,
 lat double precision not null check(lat between -90 and 90), lon double precision not null check(lon between -180 and 180),
 evidence text not null check(evidence like 'https://%'), reviewer uuid references public.user_profiles,
 reviewed_at timestamptz not null default now(), check(lat<>0 or lon<>0));
-- Hospital footprint centres from OpenStreetMap contributors (ODbL), cross-checked against branch addresses.
insert into public.mb_points(hospital_id,lat,lon,evidence)
select h.id,v.lat,v.lon,v.url from hospitals h join (values
 ('Ruby Hall Clinic','Pune',18.53354,73.87715,'https://www.openstreetmap.org/way/53098668'),
 ('Medanta - The Medicity','Gurgaon',28.43853,77.04025,'https://www.openstreetmap.org/way/348234206')
) v(n,city,lat,lon,url) on h.name=v.n and h.city=v.city
where h.is_active and h.deleted_at is null and (select count(*) from hospitals z where z.name=h.name and z.city=h.city)=1;
create table public.mb_plans(
 session_id uuid primary key references public.ai_sessions on delete cascade, owner_id uuid not null references public.user_profiles,
 actor_role text not null, steps jsonb not null, revision uuid not null default gen_random_uuid(), updated_at timestamptz not null default now());
alter table public.mb_moves enable row level security;
alter table public.mb_adjustments enable row level security;
alter table public.mb_passes enable row level security;
alter table public.mb_points enable row level security;
alter table public.mb_plans enable row level security;
revoke all on public.mb_moves,public.mb_adjustments,public.mb_passes,public.mb_points,public.mb_plans from public,anon,authenticated;
grant all on public.mb_moves,public.mb_adjustments,public.mb_passes,public.mb_points,public.mb_plans to service_role;

grant select,update on public.mb_theatre_slots to service_role;
create function public.mb_coordinate(actor uuid,p jsonb) returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare a user_profiles; op text:=p->>'op'; key_id uuid:=(p->>'id')::uuid; s mb_theatre_slots; m mb_moves;
 x partner_sessions; r mb_adjustments; w workspace_items; b partner_businesses; st timestamptz; en timestamptz;
 recipient uuid; pass mb_passes; conflict boolean; result jsonb;
begin
 select * into strict a from user_profiles where id=actor and is_active for share;
 if a.role='admin' and op='analytics' then
 return jsonb_build_object('cases',(select count(*) from cases),
 'quoted',(select count(distinct case_id) from quotes where is_verified and status in ('sent','accepted')),
 'accepted',(select count(distinct case_id) from quotes where is_verified and status='accepted'),
 'value',(select coalesce(sum(total_amount_usd),0) from quotes where is_verified and status='accepted'),
 'payments',(select coalesce(sum(cents),0) from mb_care_records where scope='billing' and action='payment'),
 'refunds',(select coalesce(sum(cents),0) from mb_care_records where scope='billing' and action='refund'));
 elsif op='view' then
 select * into strict pass from mb_passes where digest=p->>'digest' and revoked_at is null and expires_at>clock_timestamp() for update;
 perform 1 from cases c join user_profiles u on u.id=c.patient_id where c.id=pass.case_id and c.patient_id=pass.owner_id and u.role='patient' and u.is_active for share;
 if not found then raise exception 'Unavailable'; end if;
 if coalesce(p->>'refresh','false')<>'true' then update mb_passes set views=views+1 where id=pass.id;end if;
 return jsonb_build_object('expires',pass.expires_at,'hospitals',(select jsonb_agg(distinct h.name) from quotes q join hospitals h on h.id=q.hospital_id where q.case_id=pass.case_id and q.is_verified and q.status='accepted'),
 'schedule',(select jsonb_agg(t.starts order by t.starts) from mb_theatre_slots t where t.case_id=pass.case_id and t.cancelled_at is null and t.starts>now()));
 elsif a.role='patient' and op in ('share','passes','revoke','dependencies') then
 perform 1 from cases where id=key_id and patient_id=actor for share;
 if not found then raise exception 'Unavailable';end if;
 if op='share' then
 insert into mb_passes(owner_id,case_id,digest,expires_at) values(actor,key_id,p->>'digest',now()+interval '1 hour');
 elsif op='revoke' then
 update mb_passes set revoked_at=now() where case_id=key_id and owner_id=actor and id=(p->>'pass')::uuid;
 if not found then raise exception 'Unavailable';end if;
 elsif op='dependencies' then
 return coalesce((select jsonb_agg(jsonb_build_object('id',mv.id,'before',mv.previous,'after',mv.proposed,
 'booking',ps.id,'label',wi.title,'original',ps.starts,'suggestion',ps.starts+(mv.proposed-mv.previous),'state',adj.state,'request',adj.id))
 from mb_moves mv join mb_theatre_slots ts on ts.id=mv.slot
 join workspace_items wi on wi.case_id=ts.case_id and wi.owner_id=actor and wi.kind='partner_order' and wi.status in ('accepted','in_progress')
 join partner_sessions ps on ps.order_id=wi.id and ps.status='confirmed' and ps.starts>now() and ps.hospital_id is null
 left join mb_adjustments adj on adj.move_id=mv.id and adj.session_id=ps.id
 where exists(select 1 from partner_businesses pb where pb.id=wi.business_id and pb.status='approved' and pb.service_type<>'Hospital')
 and ts.case_id=key_id and ts.cancelled_at is null and ts.starts>now() and mv.proposed=ts.starts
 and mv.id=(select id from mb_moves where slot=ts.id order by created_at desc limit 1)), '[]');
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',id,'expires',expires_at,'views',views)) from mb_passes where case_id=key_id and owner_id=actor and revoked_at is null and expires_at>now()),'[]');
 elsif a.role='provider_owner' and op in ('check','move') then
 select * into strict s from mb_theatre_slots where id=key_id and hospital=a.affiliated_hospital_id and case_id is not null and cancelled_at is null and starts>now() for update;
 if s.starts is distinct from (p->>'previous')::timestamptz then raise exception 'Stale'; end if;
 st:=(p->>'start')::timestamptz; en:=st+(s.ends-s.starts);
 if st is null or st=s.starts or st<=now() or st>now()+interval '1 year' then raise exception 'Invalid';end if;
 perform pg_advisory_xact_lock(hashtextextended(s.hospital::text,28));
 select exists(select 1 from mb_theatre_slots t where t.id<>s.id and t.hospital=s.hospital and t.cancelled_at is null
 and t.starts<en and t.ends>st and (t.room=s.room or t.team=s.team or t.case_id=s.case_id)) into conflict;
 if op='check' then
  select coalesce(jsonb_agg(candidate order by candidate),'[]'::jsonb) into result from (
   select candidate from generate_series(st+interval '30 minutes',least(st+interval '14 days',now()+interval '1 year'),interval '30 minutes') candidate
   where candidate<>s.starts and (candidate at time zone 'Asia/Kolkata')::time between '08:00' and '18:00'
    and not exists(select 1 from mb_theatre_slots t where t.id<>s.id and t.hospital=s.hospital and t.cancelled_at is null
      and t.starts<candidate+(s.ends-s.starts) and t.ends>candidate and (t.room=s.room or t.team=s.team or t.case_id=s.case_id))
   order by candidate limit 4) alternatives;
  return jsonb_build_object('available',not conflict,'alternatives',result);
 end if;
 if conflict then raise exception 'Unavailable';end if;
 perform mb_capacity(actor,jsonb_build_object('op','cancel','id',s.id));
 perform mb_capacity(actor,jsonb_build_object('op','book','case_id',s.case_id,'unit',s.room,'team',s.team,'start',st,'end',en));
 select id into strict recipient from mb_theatre_slots where hospital=s.hospital and case_id=s.case_id and starts=st and cancelled_at is null;
 update mb_adjustments set state='withdrawn',decided_by=actor,decided_at=now() where move_id in(select id from mb_moves where slot=s.id) and state='pending';
 insert into mb_moves(slot,previous,proposed,author) values(recipient,s.starts,st,actor);
 return 'true';
 elsif op='pending' and a.role='local_partner' then
 return coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'original',d.previous,'proposed',d.proposed,'label',wi.title))
 from mb_adjustments d join partner_sessions ps on ps.id=d.session_id join workspace_items wi on wi.id=ps.order_id
 join partner_businesses pb on pb.id=wi.business_id join mb_moves mv on mv.id=d.move_id join mb_theatre_slots ts on ts.id=mv.slot
 join cases c on c.id=ts.case_id and c.patient_id=d.requester
 where pb.owner_id=actor and pb.status='approved' and d.state='pending' and wi.owner_id=d.requester and wi.case_id=ts.case_id
 and ps.status='confirmed' and ts.cancelled_at is null and ps.starts>now() and wi.status in ('accepted','in_progress')),'[]');
 elsif (a.role='patient' and op in ('request','withdraw')) or (a.role='local_partner' and op in ('approve','decline')) then
 if op='request' then
 select * into strict m from mb_moves where id=key_id;
 r.session_id:=(p->>'booking')::uuid;
 else
 select * into strict r from mb_adjustments where id=key_id and state='pending' for update;
 select * into strict m from mb_moves where id=r.move_id;
 end if;
 select * into strict s from mb_theatre_slots where id=m.slot and cancelled_at is null and starts>now() for share;
 select * into strict w from workspace_items where id=(select order_id from partner_sessions where id=r.session_id) and kind='partner_order' and case_id=s.case_id and status in ('accepted','in_progress') for update;
 select * into strict b from partner_businesses where id=w.business_id and status='approved' and service_type<>'Hospital' for update;
 select * into strict x from partner_sessions where id=r.session_id and order_id=w.id and status='confirmed' and starts>now() and hospital_id is null for update;
 perform 1 from cases where id=s.case_id and patient_id=w.owner_id for share;
 if not found or not exists(select 1 from user_profiles where id=w.owner_id and is_active and role='patient') or not exists(select 1 from user_profiles where id=b.owner_id and is_active and role='local_partner') or (a.role='patient' and w.owner_id is distinct from actor) or (a.role='local_partner' and b.owner_id is distinct from actor)
 or (op<>'request' and (r.requester is distinct from w.owner_id or x.starts is distinct from r.previous)) then raise exception 'Unavailable';end if;
 st:=x.starts+(m.proposed-m.previous);en:=st+(x.ends-x.starts);
 if op in ('request','approve') then
 if st<=now() or st>now()+interval '2 years' or (x.resource_id is not null and not exists(select 1 from partner_resources where id=x.resource_id and active and business_id=b.id))
 or exists(select 1 from partner_sessions y where y.id<>x.id and (y.resource_id=x.resource_id or y.order_id=w.id)
 and y.status in ('proposed','confirmed','hospital_review') and y.starts<en and y.ends>st) then raise exception 'Conflict';end if;
 end if;
 if op='request' then
 if x.starts is distinct from (p->>'previous')::timestamptz then raise exception 'Stale';end if;
 insert into mb_adjustments(move_id,session_id,requester,previous,proposed) values(m.id,x.id,actor,x.starts,st);
 recipient:=b.owner_id;
 else
 if op='approve' then update partner_sessions set starts=st,ends=en,updated_by=actor,updated_at=now() where id=x.id;end if;
 update mb_adjustments set state=case op when 'approve' then 'approved' when 'decline' then 'declined' else 'withdrawn' end,decided_at=now(),decided_by=actor where id=r.id;
 recipient:=case when op='withdraw' then b.owner_id else w.owner_id end;
 end if;
 insert into notifications(user_id,title,body,link_url) values(recipient,'Booking change','Review the service schedule.',case when recipient=w.owner_id then '/workspace/journey?case='||s.case_id::text else '/workspace/services' end);
 return 'true';
 end if;
 raise exception 'Denied';
end $$;
revoke all on function public.mb_coordinate(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_coordinate(uuid,jsonb) to service_role;
commit;
