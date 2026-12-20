begin;
-- Resolve both ends from existing assignments, including when a booking changes hands.
create or replace view public.mb_routes with (security_invoker=true) as
 select c.patient_id sender, coalesce(c.assigned_coordinator_id,c.assigned_case_manager_id) receiver,
 c.id source, x.kind, 'Case '||coalesce(to_jsonb(c)->>'case_number',left(c.id::text,8)) label from cases c
 cross join unnest(array['visa documents','insurance documents','travel change','budget review']) x(kind)
 where exists (select 1 from user_profiles cp where cp.id=coalesce(c.assigned_coordinator_id,c.assigned_case_manager_id)
 and cp.is_active and cp.role in ('coordinator','case_manager'))
 union all
 select c.patient_id,u.id,c.id,'quote clarification','Hospital '||coalesce((select to_jsonb(h)->>'name' from hospitals h where h.id=q.hospital_id),left(q.hospital_id::text,8))||' · '||coalesce(to_jsonb(c)->>'case_number',left(c.id::text,8))
 from cases c join quotes q on q.case_id=c.id and q.is_verified and q.status in ('sent','accepted')
 join user_profiles u on u.affiliated_hospital_id=q.hospital_id and u.role='provider_owner' and u.is_active
 union all
 select u.id,c.patient_id,c.id,x.kind,'Admission '||coalesce(to_jsonb(c)->>'case_number',left(c.id::text,8))
 from cases c join quotes q on q.case_id=c.id and q.is_verified and q.status='accepted'
 join user_profiles u on u.affiliated_hospital_id=q.hospital_id and u.role='provider_owner' and u.is_active
 cross join unnest(array['admission checklist','room and department','procedure appointment','discharge instructions']) x(kind)
 union all
 select u.id,t.patient_id,t.id,x.kind,'Consultation '||coalesce(to_jsonb(t)->>'starts_at',left(t.id::text,8))
 from teleconsultations t join user_profiles u on u.affiliated_doctor_id=t.doctor_id and u.role='doctor' and u.is_active
 cross join unnest(array['investigation request','rehabilitation plan','specialist follow-up']) x(kind)
 where t.status='completed'
 union all
 select c.patient_id,l.partner_id,l.id,'pickup confirmation','Transfer '||coalesce(to_jsonb(l)->>'city','')
 from logistics_tasks l join cases c on c.id=l.case_id
 join user_profiles u on u.id=l.partner_id and u.role='local_partner' and u.is_active
 where l.status='en_route' and l.task_type in ('airport_pickup','hospital_transfer')
 union all
 select w.owner_id,b.owner_id,w.id,'booking change','Booking '||w.title
 from workspace_items w join partner_businesses b on b.id=w.business_id and b.status='approved'
 join user_profiles bp on bp.id=b.owner_id and bp.is_active and bp.role='local_partner'
 where w.kind='partner_order' and w.status in ('open','accepted','quoted','confirmed')
 union all
 select t.patient_id,null::uuid,t.id,'public review','Completed visit '||coalesce(to_jsonb(t)->>'starts_at',left(t.id::text,8))
 from teleconsultations t where t.status='completed'
 union all
 select u.id,null::uuid,u.id,'account closure','Account'
 from user_profiles u where u.is_active;
create table public.mb_requests(
 id uuid primary key default gen_random_uuid(),sender uuid not null references user_profiles(id),
 receiver uuid references user_profiles(id),source uuid not null,kind text not null,
 body text not null check(length(trim(body)) between 1 and 1200),
 due date, state text not null default 'open' check(state in ('open','answered','closed','withdrawn','published','declined')),
 reply text,created_at timestamptz not null default clock_timestamp(),changed_at timestamptz not null default clock_timestamp(),
 reminded_at timestamptz
);
create unique index mb_open_request on mb_requests(sender,source,kind,coalesce(receiver,sender)) where state in ('open','answered','published');
create index mb_incoming on mb_requests(receiver,state);
create table public.mb_request_log(
 id bigint generated always as identity primary key,request_id uuid references mb_requests(id),actor uuid references user_profiles(id),
 state text not null, recorded_at timestamptz not null default clock_timestamp()
);
alter table mb_requests enable row level security;
alter table mb_request_log enable row level security;
revoke all on mb_requests,mb_request_log,mb_routes from public,anon,authenticated;
grant select,insert,update on mb_requests to service_role;
grant select,insert on mb_request_log to service_role;
grant select on mb_routes to service_role;

create or replace function public.mb_request(actor uuid,p jsonb) returns uuid
language plpgsql security invoker set search_path=public,pg_temp as $$
declare a user_profiles%rowtype; r mb_requests%rowtype; route mb_routes%rowtype;
 action text:=p->>'action'; msg text:=trim(p->>'body'); dest uuid;
begin
 select * into a from user_profiles where id=actor and is_active;
 if not found or a.role not in ('patient','doctor','provider_owner','case_manager','coordinator','local_partner','admin') then raise exception 'Access denied'; end if;
 if action='create' then
   select * into route from mb_routes where sender=actor and source=(p->>'source')::uuid and kind=p->>'kind'
     and receiver is not distinct from (p->>'receiver')::uuid;
   if not found or route.kind in ('visa documents','insurance documents','travel change','budget review','pickup confirmation','booking change','public review','quote clarification') and a.role<>'patient'
     or (route.kind='public review' and (p->>'consent') is distinct from 'yes')
     or (route.receiver is not null and not exists(select 1 from user_profiles where id=route.receiver and is_active))
     then raise exception 'Invalid assignment or missing consent'; end if;
   insert into mb_requests(sender,receiver,source,kind,body,due)
    values(actor,route.receiver,route.source,route.kind,msg,nullif(p->>'due','')::date) returning * into r;
   dest:=r.receiver;
 else
   select * into r from mb_requests where id=(p->>'id')::uuid for update;
   if not found then raise exception 'Unavailable'; end if;
   if action='withdraw' and r.sender=actor and r.state in ('open','published','answered') then
     r.state:='withdrawn';dest:=r.receiver;
   elsif action='close' and r.sender=actor and r.state='answered' then
     r.state:='closed';dest:=r.receiver;
   elsif action in ('publish','decline') and a.role='admin' and r.sender<>actor and r.kind='public review'
     and (r.state='open' or (action='decline' and r.state='published')) then
     r.state:=case when action='publish' then 'published' else 'declined' end; dest:=r.sender;
   elsif action='answer' and r.state='open' and r.kind<>'public review'
     and ((r.receiver=actor and exists(select 1 from mb_routes v where v.sender=r.sender and v.receiver=actor and v.kind=r.kind and v.source=r.source))
       or (r.kind='account closure' and a.role='admin' and r.sender<>actor)) then
     if coalesce(length(msg),0) not between 1 and 1200 then raise exception 'Response required';end if;
     r.state:='answered';r.reply:=msg;dest:=r.sender;
   else raise exception 'Action unavailable'; end if;
   update mb_requests set state=r.state,reply=r.reply,changed_at=clock_timestamp() where id=r.id;
 end if;
 insert into mb_request_log(request_id,actor,state) values(r.id,actor,r.state);
 if dest is not null or (r.receiver is null and action='create') then
   insert into notifications(user_id,title,body,link_url)
   select id,'Task update','Review your task inbox.','/workspace/inbox' from user_profiles
   where is_active and (id=dest or (dest is null and role='admin' and id<>actor));
 end if;
 return r.id;
end $$;
revoke all on function mb_request(uuid,jsonb) from public,anon,authenticated;
grant execute on function mb_request(uuid,jsonb) to service_role;

create or replace view public.mb_inbox with (security_invoker=true) as
 select r.sender viewer,r.* from mb_requests r
 union all select r.receiver,r.* from mb_requests r where exists
 (select 1 from mb_routes v where v.sender=r.sender and v.receiver=r.receiver and v.kind=r.kind and v.source=r.source)
 union all select u.id,r.* from mb_requests r join user_profiles u on u.role='admin' and u.is_active and u.id<>r.sender
 where r.receiver is null and r.state<>'withdrawn';
revoke all on mb_inbox from public,anon,authenticated;
grant select on mb_inbox to service_role;
create or replace function public.mb_remind_tasks() returns void language sql security invoker set search_path=public,pg_temp as $$
 with due as (update mb_requests r set reminded_at=now()
 where r.state='open' and r.due<=current_date and r.reminded_at is null and exists
 (select 1 from mb_routes v where v.sender=r.sender and v.receiver=r.receiver and v.source=r.source and v.kind=r.kind)
 returning r.receiver)
 insert into notifications(user_id,title,body,link_url)
 select distinct u.id,'Tasks due','Check your open requests.','/workspace/inbox' from due join user_profiles u on u.id=due.receiver and u.is_active;
$$;
revoke all on function mb_remind_tasks() from public,anon,authenticated;
grant execute on function mb_remind_tasks() to service_role;
create table public.mb_date_alerts(
 entry_id uuid primary key references care_entries(id) on delete cascade,
 sent_at timestamptz not null default now()
);
alter table mb_date_alerts enable row level security;
revoke all on mb_date_alerts from public,anon,authenticated;
grant select,insert on mb_date_alerts to service_role;
create function public.mb_remind_desk() returns void language sql security invoker set search_path=public,pg_temp as $$
 with latest as (
   select distinct on (author,source_id,category,details->>'Reference') id,author,recipient,details,category
   from care_entries where category in ('visa','claim')
   order by author,source_id,category,details->>'Reference',created_at desc,id desc
 ), upcoming as (
   select id,author target from latest where details->>'Status'<>'Closed' and (details->>'Due date')::date<=current_date
   union all
   select id,recipient from care_entries where category in ('exercise','note','medication') and (details->>'Review date')::date=current_date
 ), sent as (
   insert into mb_date_alerts(entry_id) select id from upcoming on conflict do nothing returning entry_id
 )
 insert into notifications(user_id,title,body,link_url)
 select distinct u.id,'Review due','Check your service desk for dates and next steps.','/workspace/desk'
 from upcoming join sent on entry_id=upcoming.id join user_profiles u on u.id=target and u.is_active and u.role='patient';
$$;
revoke all on function mb_remind_desk() from public,anon,authenticated;
grant execute on function mb_remind_desk() to service_role;
do $$ begin
 if exists(select 1 from pg_extension where extname='pg_cron') then
   perform cron.schedule('medbridge-task-reminders','15 6 * * *','select public.mb_remind_tasks();select public.mb_remind_desk()');
 end if;
end $$;
notify pgrst,'reload schema';
commit;
