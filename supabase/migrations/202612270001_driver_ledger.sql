-- Apply after 202612260001_driver.sql. No payment provider or bank credentials.
begin;
create table public.mb_shifts (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.user_profiles,
 driver_id uuid not null references public.user_profiles,
 starts timestamptz not null, ends timestamptz not null,
 state text not null default 'offered' check(state in ('offered','accepted','cancelled')),
 check(ends>starts and ends<=starts+interval '24 hours')
);
create index mb_shift_owner on public.mb_shifts(owner_id,ends);
create index mb_shift_driver on public.mb_shifts(driver_id,ends);
create table public.mb_driver_fees (
 task uuid primary key references public.logistics_tasks(id),
 shift_id uuid not null references public.mb_shifts(id),
 slot timestamptz not null,
 vehicle uuid not null references public.mb_work(id),
 amount numeric(12,2) not null check(amount>0),
 state text not null default 'assigned' check(state in ('assigned','due','reported','disputed','received')),
 reference text, changed timestamptz not null default now()
);
create unique index mb_shift_slot on public.mb_driver_fees(shift_id,slot) where state='assigned';
create unique index mb_car_slot on public.mb_driver_fees(vehicle,slot) where state='assigned';
create table public.mb_driver_history (
 id bigint generated always as identity primary key, actor uuid not null, subject uuid not null,
 event text not null, reference text, amount numeric(12,2), created_at timestamptz default now()
);
create unique index mb_reference_once on public.mb_driver_history(actor,lower(reference)) where event='report';
alter table public.mb_shifts enable row level security;
alter table public.mb_driver_fees enable row level security;
alter table public.mb_driver_history enable row level security;
revoke all on public.mb_shifts,public.mb_driver_fees,public.mb_driver_history from public,anon,authenticated;

-- Complete before mb_trip_check clears the code and mb_release removes the assignment.
create function public.mb_fee_transition() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare f mb_driver_fees; s mb_shifts;
begin
 if tg_table_name='mb_driver_dispatch' then
   delete from mb_driver_fees where task=old.task and state='assigned';
   return old;
 end if;
 select * into f from mb_driver_fees where task=old.id and state='assigned' for update;
 if not found then return new; end if;
 if new.status='completed' then
   select * into strict s from mb_shifts where id=f.shift_id and state='accepted';
   if new.partner_id is distinct from s.owner_id or old.case_id is distinct from new.case_id
      or old.task_type is distinct from new.task_type or not exists(
     select 1 from mb_pickup x join mb_driver_dispatch d on d.task=x.task
     where x.task=old.id and x.verified_at is not null and x.vehicle=f.vehicle
      and d.driver_id=s.driver_id and d.owner_id=s.owner_id and d.vehicle=f.vehicle
   ) then raise exception 'Verify the pickup first'; end if;
   update mb_driver_fees set state='due',changed=now() where task=old.id;
   insert into mb_driver_history(actor,subject,event,amount) values(s.driver_id,old.id,'earned',f.amount);
   insert into notifications(user_id,title,body,link_url) values
   (s.owner_id,'Driver payout due','Review completed transfers.','/workspace/care-services'),
   (s.driver_id,'Transfer completed','Review your earnings.','/driver');
 elsif new.scheduled_at is distinct from old.scheduled_at and new.partner_id=old.partner_id and new.status in ('assigned','delayed','en_route') then
   raise exception 'Release the driver before rescheduling';
 end if;
 return new;
end $$;
revoke all on function public.mb_fee_transition() from public,anon,authenticated;
create trigger mb_fee_before before update on public.logistics_tasks for each row execute function public.mb_fee_transition();
create trigger mb_fee_clear after delete on public.mb_driver_dispatch for each row execute function public.mb_fee_transition();

alter function public.mb_dispatch(uuid,jsonb) rename to mb_dispatch_base;
revoke all on function public.mb_dispatch_base(uuid,jsonb) from public,anon,authenticated,service_role;
create function public.mb_dispatch(actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare op text:=p->>'action'; r text; who uuid; sid uuid; st timestamptz; en timestamptz;
 s mb_shifts; f mb_driver_fees; l logistics_tasks; ref text; fee numeric; recipient uuid; subj uuid;
begin
 if op='accept' then perform pg_advisory_xact_lock(hashtextextended(actor::text,27)); end if;
 select role::text into r from user_profiles where id=actor and is_active for share;
 if r is null or r not in ('driver','local_partner') then raise exception 'Dispatch unavailable'; end if;
 if op='ledger' then
   return jsonb_build_object('shifts',(
     select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'name',u.full_name,'start',m.starts,'end',m.ends,'state',m.state,
       'busy',exists(select 1 from mb_driver_fees b where b.shift_id=m.id and b.state='assigned')) order by m.starts),'[]'::jsonb)
     from mb_shifts m join user_profiles u on u.id=case when r='driver' then m.owner_id else m.driver_id end
     where ((r='driver' and m.driver_id=actor) or (r='local_partner' and m.owner_id=actor))
       and m.state<>'cancelled' and (m.ends>now() or exists(select 1 from mb_driver_fees b where b.shift_id=m.id and b.state='assigned'))
   ),'fees',(
     select coalesce(jsonb_agg(jsonb_build_object('id',b.task,'name',u.full_name,'slot',b.slot,'amount',b.amount,'state',b.state,'reference',b.reference) order by b.changed desc),'[]'::jsonb)
     from mb_driver_fees b join mb_shifts m on m.id=b.shift_id
     join user_profiles u on u.id=case when r='driver' then m.owner_id else m.driver_id end
     where (r='driver' and m.driver_id=actor) or (r='local_partner' and m.owner_id=actor)
   ));
 end if;
 if op='offer' and r='local_partner' then
   if not exists(select 1 from partner_businesses where owner_id=actor and service_type='Transport' and status='approved') then raise exception 'Dispatch unavailable';end if;
   select id into strict who from user_profiles where is_active and role::text='driver' and lower(email)=lower(trim(p->>'email')) for update;
   st:=(p->>'start')::timestamptz; en:=(p->>'end')::timestamptz;
   if not isfinite(st) or not isfinite(en) or st<now() or st>now()+interval '180 days' or exists(select 1 from mb_shifts where owner_id=actor and driver_id=who and state<>'cancelled' and starts<en and ends>st)
     then raise exception 'Invalid shift'; end if;
   insert into mb_shifts(owner_id,driver_id,starts,ends) values(actor,who,st,en) returning id into subj;
   recipient:=who;
 elsif op in ('accept','cancel_shift','assign') then
   sid:=(p->>'shift')::uuid;
   if op='assign' then
     select * into strict l from logistics_tasks where id=(p->>'task')::uuid and partner_id=actor and status in ('assigned','delayed') for update;
   end if;

   select * into strict s from mb_shifts where id=sid and state<>'cancelled' and ends>now() for update;
   subj:=sid;
   if op='accept' and not exists(select 1 from user_profiles u join partner_businesses b on u.id=b.owner_id
     where u.id=s.owner_id and u.role='local_partner' and u.is_active and b.status='approved' and b.service_type='Transport')
     then raise exception 'Dispatch unavailable';end if;
   if op='accept' and r='driver' and s.driver_id=actor and s.state='offered' then
     if exists(select 1 from mb_shifts where driver_id=actor and state='accepted' and starts<s.ends and ends>s.starts) then raise exception 'Shift conflict';end if;
     update mb_shifts set state='accepted' where id=sid;
     recipient:=s.owner_id;
   elsif op='cancel_shift' and ((r='driver' and actor=s.driver_id) or (r='local_partner' and actor=s.owner_id)) then
     if exists(select 1 from mb_driver_fees where shift_id=sid and state='assigned') then raise exception 'Shift in use';end if;
     update mb_shifts set state='cancelled' where id=sid;
     recipient:=case when actor=s.driver_id then s.owner_id else s.driver_id end;
   elsif op='assign' and r='local_partner' and s.owner_id=actor and s.state='accepted' and l.scheduled_at>=s.starts and l.scheduled_at<s.ends
       and p->>'amount' ~ '^[0-9]{1,9}([.][0-9]{1,2})?$' then
     fee:=(p->>'amount')::numeric;
     perform mb_dispatch_base(actor,p||jsonb_build_object('email',(select email from user_profiles where id=s.driver_id and role::text='driver' and is_active for share)));
     if not exists(select 1 from mb_driver_dispatch where task=l.id and driver_id=s.driver_id) then raise exception 'Dispatch unavailable';end if;
     insert into mb_driver_fees(task,shift_id,slot,vehicle,amount) values(l.id,sid,l.scheduled_at,(p->>'vehicle')::uuid,fee);
     subj:=l.id;
   else raise exception 'Dispatch unavailable';end if;
 elsif op in ('report','receipt','dispute') then
   select * into strict f from mb_driver_fees where task=(p->>'task')::uuid for update;
   select * into strict s from mb_shifts where id=f.shift_id;
   subj:=f.task; fee:=f.amount;
   if op='report' and r='local_partner' and actor=s.owner_id and f.state in ('due','disputed') and trim(p->>'reference') ~ '^[A-Za-z0-9][A-Za-z0-9./_-]{3,63}$' then
     ref:=trim(p->>'reference');
     update mb_driver_fees set state='reported',reference=ref,changed=now() where task=f.task;
     recipient:=s.driver_id;
   elsif op in ('receipt','dispute') and r='driver' and actor=s.driver_id and f.state='reported' and f.reference=p->>'reference' then
     ref:=f.reference;
     update mb_driver_fees set state=case when op='receipt' then 'received' else 'disputed' end,changed=now() where task=f.task;
     recipient:=s.owner_id;
   else raise exception 'Dispatch unavailable';end if;
 else
   if op='release' then
     perform 1 from logistics_tasks where id=(p->>'task')::uuid and partner_id=actor for update;
     if not found or exists(select 1 from mb_pickup where task=(p->>'task')::uuid and verified_at is not null)
       then raise exception 'Dispatch unavailable'; end if;
   end if;
   return mb_dispatch_base(actor,p);
 end if;
 insert into mb_driver_history(actor,subject,event,reference,amount) values(actor,subj,op,ref,fee);
 if recipient is not null then
   insert into notifications(user_id,title,body,link_url) values(recipient,'Transport update','Check shifts and payouts.',case when r='driver' then '/workspace/care-services' else '/driver' end);
 end if;
 return 'true'::jsonb;
end $$;
revoke all on function public.mb_dispatch(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_dispatch(uuid,jsonb) to service_role;
commit;
