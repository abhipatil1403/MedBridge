-- No public driver registration. Compare enum values as text throughout this transaction.
do $$ begin
 if to_regtype('public.user_role') is not null then
   alter type public.user_role add value if not exists 'driver';
 end if;
end $$;

create table public.mb_driver_dispatch (
 task uuid primary key references public.logistics_tasks(id) on delete cascade,
 owner_id uuid not null references public.user_profiles(id),
 driver_id uuid not null references public.user_profiles(id),
 vehicle uuid not null references public.mb_work(id)
);
create index mb_dispatch_driver on public.mb_driver_dispatch(driver_id);
create table public.mb_driver_events (
 task uuid not null, actor uuid not null, action text not null, created_at timestamptz default now()
);
alter table public.mb_driver_dispatch enable row level security;
alter table public.mb_driver_events enable row level security;
revoke all on public.mb_driver_dispatch,public.mb_driver_events from public,anon,authenticated;

create function public.mb_release_dispatch() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if old.partner_id is distinct from new.partner_id or new.status not in ('assigned','en_route','delayed')
   or old.task_type is distinct from new.task_type or old.case_id is distinct from new.case_id then
   delete from mb_driver_dispatch where task=new.id;
   delete from mb_pickup where task=new.id and verified_at is null;
 end if;
 return new;
end $$;
revoke all on function public.mb_release_dispatch() from public,anon,authenticated;
create trigger mb_release after update on public.logistics_tasks for each row execute function public.mb_release_dispatch();

create function public.mb_dispatch(actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
 op text:=p->>'action'; role_name text; l logistics_tasks; d mb_driver_dispatch;
 recipient uuid; car uuid; result jsonb:='true'; patient uuid;
begin
 select role::text into role_name from user_profiles where id=actor and is_active for share;
 if role_name is null or role_name not in ('driver','local_partner') then raise exception 'Dispatch unavailable'; end if;
 if op='list' then
   return (select coalesce(jsonb_agg(jsonb_build_object(
     'id',t.id,'city',to_jsonb(t)->>'city','time',to_jsonb(t)->>'scheduled_at','type',t.task_type,
     'status',t.status,'vehicle',v.label,'driver',u.full_name,
     'verified',x.verified_at is not null,'pending',x.expires>now() and x.code is not null
   )), '[]'::jsonb)
   from mb_driver_dispatch m join logistics_tasks t on t.id=m.task and t.partner_id=m.owner_id
   join user_profiles u on u.id=m.driver_id join user_profiles o on o.id=m.owner_id
   join mb_work v on v.id=m.vehicle and v.author=m.owner_id and v.kind='vehicle'
   left join mb_pickup x on x.task=t.id and x.vehicle=m.vehicle
   where t.status in ('assigned','delayed','en_route') and t.task_type in ('airport_pickup','hospital_transfer')
   and ((role_name='local_partner' and actor=m.owner_id) or
    (role_name='driver' and actor=m.driver_id and o.is_active and o.role='local_partner'
      and v.due>=current_date and v.state='approved'
      and exists(select 1 from partner_businesses where owner_id=m.owner_id and status='approved' and service_type='Transport'))));
 end if;
 select * into l from logistics_tasks where id=(p->>'task')::uuid and partner_id is not null
 and status in ('assigned','en_route','delayed') and task_type in ('airport_pickup','hospital_transfer') for update;
 if not found then raise exception 'Dispatch unavailable'; end if;
 select * into d from mb_driver_dispatch where task=l.id and owner_id=l.partner_id for update;
 if role_name='local_partner' and actor=l.partner_id and op='release' and d.task is not null then
   delete from mb_driver_dispatch where task=l.id;
   delete from mb_pickup where task=l.id and verified_at is null;
   insert into mb_driver_events values(l.id,actor,op,now());
   return result;
 end if;
 perform 1 from user_profiles where id=l.partner_id and is_active and role='local_partner' for share;
 if not found then raise exception 'Dispatch unavailable'; end if;
 perform 1 from partner_businesses where owner_id=l.partner_id and status='approved' and service_type='Transport' for share;
 if not found then raise exception 'Dispatch unavailable'; end if;
 if role_name='local_partner' and actor=l.partner_id and op='assign' and d.task is null
   and not exists(select 1 from mb_pickup where task=l.id) then
   select id into strict recipient from user_profiles where role::text='driver' and is_active and lower(email)=lower(trim(p->>'email')) for share;
   car:=(p->>'vehicle')::uuid;
 elsif role_name='driver' and d.driver_id=actor then
   car:=d.vehicle;
 else raise exception 'Dispatch unavailable'; end if;
 perform 1 from mb_work where id=car and author=l.partner_id and state='approved' and kind='vehicle' and due>=current_date for share;
 if not found then raise exception 'Dispatch unavailable'; end if;
 if recipient is not null then
   insert into mb_driver_dispatch values(l.id,actor,recipient,car);
   insert into notifications(user_id,title,body,link_url) values(recipient,'Transfer assigned','Check your assignments.','/driver');
 elsif op in ('pickup','verify') and p->>'code' ~ '^[0-9]{6}$' and
    not exists(select 1 from mb_pickup where task=l.id and vehicle is distinct from car) then
   result:=to_jsonb(mb_work_write(l.partner_id,jsonb_build_object('kind',op,'source',l.id,'vehicle',car,'code',p->>'code')) is not null);
 elsif (op='en_route' and l.status in ('assigned','delayed')) or (op='delayed' and l.status in ('assigned','en_route'))
    or (op='completed' and l.status='en_route' and exists(select 1 from mb_pickup where task=l.id and vehicle=car and verified_at is not null)) then
   if op='completed' then update logistics_tasks set status='completed' where id=l.id;
   elsif op='delayed' then update logistics_tasks set status='delayed' where id=l.id;
   else update logistics_tasks set status='en_route' where id=l.id; end if;
   select patient_id into patient from cases where id=l.case_id;
   insert into notifications(user_id,title,body,link_url) values(patient,'Transfer update',replace(op,'_',' '),'/workspace/care-services');
 else raise exception 'Dispatch unavailable'; end if;
 insert into mb_driver_events values(l.id,actor,op,now());
 return result;
end $$;
revoke all on function public.mb_dispatch(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_dispatch(uuid,jsonb) to service_role;
