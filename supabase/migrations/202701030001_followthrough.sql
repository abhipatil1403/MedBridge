begin;
create table public.mb_devices(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references user_profiles(id) on delete cascade,
 session_key uuid not null unique, platform text not null, seen timestamptz not null default now(), blocked timestamptz);
create index mb_devices_owner on mb_devices(owner_id,seen);
create table public.mb_floors(
 hospital uuid primary key references hospitals(id), positions jsonb not null, revision uuid not null default gen_random_uuid(),
 changed_by uuid not null references user_profiles(id), changed_at timestamptz not null default now());
create table public.mb_receipts(
 order_id uuid primary key references workspace_items(id), business uuid not null references partner_businesses(id),
 patient uuid not null references user_profiles(id), outcome text not null check(outcome in ('received','disputed')),
 recorded timestamptz not null default now());
create table public.mb_settlement_log(
 id uuid primary key default gen_random_uuid(),period text not null references mb_commissions(period),
 delta bigint not null, reference text unique not null,actor_id uuid not null references user_profiles(id),
 recorded timestamptz not null default now());
alter table mb_devices enable row level security;
alter table mb_floors enable row level security;
alter table mb_receipts enable row level security;
alter table mb_settlement_log enable row level security;
revoke all on mb_devices,mb_floors,mb_receipts,mb_settlement_log from public,anon,authenticated;
grant select,insert,update on mb_devices,mb_floors to service_role;
grant select(agent_id,status,reviewed_at) on public.agent_ops_actions to service_role;
grant select,insert on mb_receipts,mb_settlement_log to service_role;

create function public.mb_device_access(actor uuid,sid uuid,platform_name text) returns boolean language plpgsql set search_path=public,pg_temp as $$
begin
 if sid is null or not exists(select from user_profiles where id=actor and is_active) then return false;end if;
 insert into mb_devices(owner_id,session_key,platform) values(actor,sid,left(platform_name,30))
 on conflict(session_key) do nothing;
 update mb_devices set seen=now() where session_key=sid and owner_id=actor and blocked is null and seen<now()-interval '15 minutes';
 return exists(select from mb_devices where session_key=sid and owner_id=actor and blocked is null);
end $$;

create function public.mb_followthrough(actor uuid,p jsonb,sid uuid default null) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare a user_profiles; op text:=p->>'op'; k uuid:=(p->>'id')::uuid; h uuid; f mb_floors; entry record; w workspace_items; b partner_businesses; amount_change bigint; baseline bigint; balance bigint;
begin
 select * into strict a from user_profiles where id=actor and is_active for share;
 if op in ('devices','blockDevice') then
 perform 1 from mb_devices where session_key=sid and owner_id=actor and blocked is null for share;
 if not found then raise exception 'Session unavailable';end if;
 if op='blockDevice' then
 update mb_devices set blocked=now() where id=k and owner_id=actor and session_key<>sid and blocked is null;
 if not found then raise exception 'Unavailable';end if;
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'current',session_key=sid,'platform',platform,'seen',seen) order by seen desc),'[]') from mb_devices where owner_id=actor and blocked is null and seen>now()-interval '90 days');
 elsif op in ('floor','place') and a.role='provider_owner' then
 h:=a.affiliated_hospital_id;
 perform 1 from hospitals where id=h and is_active and deleted_at is null for share;
 if not found then raise exception 'Unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended(h::text,713));
 select * into f from mb_floors where hospital=h for update;
 if op='place' then
 if f.revision is distinct from (p->>'version')::uuid or jsonb_typeof(p->'positions') is distinct from 'object' then raise exception 'Refresh';end if;
 for entry in select * from jsonb_each_text(p->'positions') loop
 perform 1 from mb_bed_inventory where hospital=h and label=entry.key for share;
 if not found or entry.value is null or entry.value!~'^[0-9]{1,3}$' then raise exception 'Invalid bed';end if;
 end loop;
 if exists(select 1 from jsonb_each_text(p->'positions') group by value::int having count(*)>1) then raise exception 'Duplicate position';end if;
 insert into mb_floors(hospital,positions,changed_by) values(h,p->'positions',actor)
 on conflict(hospital) do update set positions=excluded.positions,revision=gen_random_uuid(),changed_by=actor,changed_at=now() returning * into f;
 end if;
 return jsonb_build_object('version',f.revision,'positions',coalesce(f.positions,'{}'),
 'offers',(select count(*) from quotes where hospital_id=h and status='sent' and is_verified),
 'appointments',(select count(*) from teleconsultations where hospital_id=h and starts_at>=now() and starts_at<now()+interval '24 hours' and status not in ('cancelled','completed')));
 elsif op in ('receipt','attest') and a.role in ('patient','local_partner') then
 select * into strict w from workspace_items where id=k and kind='partner_order' and status='completed' for share;
 select * into strict b from partner_businesses where id=w.business_id and status='approved' for share;
 if not ((a.role='patient' and w.owner_id=actor) or (a.role='local_partner' and b.owner_id=actor)) is true then raise exception 'Denied';end if;
 if op='attest' then
 if a.role<>'patient' then raise exception 'Denied';end if;
 insert into mb_receipts(order_id,business,patient,outcome) values(k,b.id,actor,p->>'outcome');
 insert into notifications(user_id,title,body,link_url) values(b.owner_id,'Service receipt','Review the latest service response.','/workspace/services');
 end if;
 return coalesce((select jsonb_build_object('state',outcome,'at',recorded) from mb_receipts where order_id=k and business=b.id and patient=w.owner_id),'{}');
 elsif op='replay' then
 perform 1 from cases where id=k and (a.role='admin' or (a.role='patient' and patient_id=actor) or (a.role='provider_owner' and exists(select from quotes where case_id=k and hospital_id=a.affiliated_hospital_id and is_verified and status='accepted'))) for share;
 if not found then raise exception 'Denied';end if;
 return (select coalesce(jsonb_agg(e order by e.at),'[]') from (
 select j.created_at as at,j.kind::text as event,u.role::text as responsible from journey_events j left join user_profiles u on u.id=j.actor_id
 where j.case_id=k and (a.role<>'provider_owner' or j.hospital_id=a.affiliated_hospital_id)
 union all select mv.created_at,'Procedure moved',u.role::text from mb_moves mv join mb_theatre_slots ts on ts.id=mv.slot join user_profiles u on u.id=mv.author where ts.case_id=k and (a.role<>'provider_owner' or ts.hospital=a.affiliated_hospital_id)
 union all select ad.decided_at,'Booking '||ad.state,u.role::text from mb_adjustments ad join mb_moves mv on mv.id=ad.move_id join mb_theatre_slots ts on ts.id=mv.slot join user_profiles u on u.id=ad.decided_by where ts.case_id=k and ad.decided_at is not null and (a.role='admin' or ad.requester=actor)
 union all select r.recorded,'Service '||r.outcome,'patient' from mb_receipts r join workspace_items wi on wi.id=r.order_id where wi.case_id=k and (a.role='admin' or r.patient=actor)
 ) e);
 elsif op='impact' and a.role='patient' then
 return (select coalesce(jsonb_agg(rowval||jsonb_build_object('blocked',
 (rowval->>'suggestion')::timestamptz<=now() or (rowval->>'suggestion')::timestamptz>now()+interval '2 years' or
 (ps.resource_id is not null and not exists(select from partner_resources pr where pr.id=ps.resource_id and pr.active and pr.business_id=wi.business_id))
 or exists(select from partner_sessions y where y.id<>ps.id and (y.resource_id=ps.resource_id or y.order_id=ps.order_id)
 and y.status in ('proposed','confirmed','hospital_review') and y.starts<(rowval->>'suggestion')::timestamptz+(ps.ends-ps.starts)
 and y.ends>(rowval->>'suggestion')::timestamptz)
 )),'[]') from jsonb_array_elements(mb_coordinate(actor,jsonb_build_object('op','dependencies','id',k))) rowval
 join partner_sessions ps on ps.id=(rowval->>'booking')::uuid join workspace_items wi on wi.id=ps.order_id and wi.owner_id=actor);
 elsif op='replacements' and a.role='patient' then
 select * into strict w from workspace_items where id=k and owner_id=actor and kind='partner_order' for share;
 return (select coalesce(jsonb_agg(v),'[]') from (
 select l.id,l.title,l.city,l.price,l.currency,l.price_unit from partner_service_listings l join partner_businesses pb on pb.id=l.business_id and pb.status='approved'
 join partner_businesses old on old.id=w.business_id and old.service_type=pb.service_type
 join user_profiles u on u.id=pb.owner_id and u.is_active and u.role='local_partner'
 where l.business_id<>w.business_id and l.is_active and l.status='approved' and (l.offer_expires_at is null or l.offer_expires_at>now())
 order by l.city,l.title limit 30) v);
 elsif op in ('monitor','reconcile') and a.role='admin' then
 if op='reconcile' then
 perform pg_advisory_xact_lock(hashtextextended(p->>'period',1703));
 select amount into strict baseline from mb_commissions where period=p->>'period';
 select baseline+coalesce(sum(delta),0) into balance from mb_settlement_log where period=p->>'period';
 amount_change:=(p->>'delta')::bigint;
 if balance is distinct from (p->>'balance')::bigint or amount_change=0 or abs(amount_change)>1000000000 or balance+amount_change<0 or (p->>'reference')!~'^[A-Za-z0-9_-]{4,60}$' then raise exception 'Check adjustment';end if;
 insert into mb_settlement_log(period,delta,reference,actor_id) values(p->>'period',amount_change,lower(p->>'reference'),actor);
 end if;
 return jsonb_build_object(
 'ledger',(select coalesce(jsonb_agg(v),'[]') from (select c.period,c.amount,c.amount+coalesce(sum(l.delta),0) balance,count(l.id) adjustments from mb_commissions c left join mb_settlement_log l on l.period=c.period group by c.period order by c.period desc limit 24) v),
 'partners',(select coalesce(jsonb_agg(v),'[]') from (select pb.name,pb.service_type,count(*) orders,count(*) filter(where wi.status='completed') completed,count(*) filter(where wi.status in ('cancelled','declined')) cancelled,count(*) filter(where r.outcome='disputed') disputed,count(*) filter(where wi.status='open' and wi.created_at<now()-interval '2 days') waiting from workspace_items wi join partner_businesses pb on pb.id=wi.business_id left join mb_receipts r on r.order_id=wi.id where wi.kind='partner_order' group by pb.id order by count(*) desc) v),
 'reviews',(select coalesce(jsonb_agg(v),'[]') from (select to_char(reviewed_at,'YYYY-MM') period,agent_id,count(*) reviewed,count(*) filter(where status='rejected') rejected from agent_ops_actions where reviewed_at>now()-interval '12 months' group by 1,2 order by 1 desc,2) v));
 end if;
 raise exception 'Denied';
end $$;
revoke all on function public.mb_device_access(uuid,uuid,text),public.mb_followthrough(uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.mb_device_access(uuid,uuid,text),public.mb_followthrough(uuid,jsonb,uuid) to service_role;
commit;
