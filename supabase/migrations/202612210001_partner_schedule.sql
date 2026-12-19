-- Service bookings retain their existing quotes, acceptance, dispute and ownership rules.
alter table public.partner_businesses add column if not exists verified_hospital_id uuid references public.hospitals(id);
create table if not exists public.partner_resources (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.partner_businesses(id),
 label text not null check(length(trim(label)) between 2 and 90),
 active boolean not null default true,
 unique(business_id,label)
);
create table if not exists public.partner_sessions (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.workspace_items(id),
 resource_id uuid references public.partner_resources(id),
 hospital_id uuid references public.hospitals(id),
 starts timestamptz not null, ends timestamptz not null check(ends>starts),
 details jsonb not null,
 status text not null check(status in ('hospital_review','proposed','confirmed','completed','cancelled')),
 created_by uuid not null references public.user_profiles(id),
 updated_by uuid not null references public.user_profiles(id),
 updated_at timestamptz not null default now()
);
create index if not exists partner_session_order on public.partner_sessions(order_id,starts);
create index if not exists partner_session_schedule on public.partner_sessions(resource_id,starts,ends);
alter table public.partner_resources enable row level security;
alter table public.partner_sessions enable row level security;
revoke all on public.partner_resources, public.partner_sessions from anon, authenticated, public;
grant all on public.partner_resources, public.partner_sessions to service_role;

create or replace function public.mb_partner_schedule(p_actor uuid,p_input jsonb)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 a user_profiles%rowtype; b partner_businesses%rowtype; w workspace_items%rowtype;
 s partner_sessions%rowtype; r partner_resources%rowtype;
 op text := p_input->>'action'; start_at timestamptz; end_at timestamptz;
 data jsonb := p_input->'details'; fields text[]; field text; destination uuid;
begin
 select * into a from user_profiles where id=p_actor and is_active;
 if not found then raise exception 'Active account required'; end if;
 if op='link' then
   if a.role <> 'admin' then raise exception 'Admin required'; end if;
   update partner_businesses set verified_hospital_id=(p_input->>'hospital')::uuid
   where id=(p_input->>'business')::uuid and service_type='Hospital' and status='approved'
     and verified_hospital_id is null and p_input->>'hospital' is not null;
   if not found then raise exception 'Choose an approved, unlinked hospital partner'; end if;
   return '{"saved":true}';
 end if;
 if op='hospital' and a.role='provider_owner' and a.affiliated_hospital_id is not null then
   return jsonb_build_object('sessions',coalesce((select jsonb_agg(jsonb_build_object(
     'id',x.id,'starts',x.starts,'ends',x.ends,'status',x.status,'details',x.details,'partner',y.name,'order',wi.id
   ) order by x.starts) from partner_sessions x join workspace_items wi on wi.id=x.order_id
   join partner_businesses y on y.id=wi.business_id
   where x.hospital_id=a.affiliated_hospital_id and y.verified_hospital_id=x.hospital_id
     and y.status='approved' and wi.status in ('accepted','in_progress')
     and x.status in ('hospital_review','proposed','confirmed')),'[]'::jsonb));
 end if;
 if op in ('inventory','add','toggle') then
   select * into b from partner_businesses where owner_id=a.id and status='approved' for update;
   if not found or a.role<>'local_partner' then raise exception 'Approved partner required'; end if;
 else
   select * into w from workspace_items where id=(p_input->>'order')::uuid and kind='partner_order' for update;
   if not found then raise exception 'Booking unavailable'; end if;
   select * into b from partner_businesses where id=w.business_id and status='approved' for update;
   if not found or not coalesce((a.role='local_partner' and b.owner_id=a.id) or
      (a.role='patient' and w.owner_id=a.id) or
      (a.role='provider_owner' and a.affiliated_hospital_id=b.verified_hospital_id and op in ('approve','decline')),false)
   then raise exception 'Booking unavailable'; end if;
 end if;
 if b.service_type not in ('Hospital','Accommodation','Travel agent','Travel platform','Transport','Interpretation','Rehabilitation','Care coordination')
 then raise exception 'No scheduling for this service'; end if;
 if op in ('read','inventory') then
   return jsonb_build_object('category',b.service_type,'linked',b.verified_hospital_id is not null,
   'resources',case when a.role='local_partner' then coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label,'active',active) order by label)
     from partner_resources where business_id=b.id),'[]'::jsonb) else '[]'::jsonb end,
   'sessions',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'starts',x.starts,'ends',x.ends,
      'resource',pr.label,'status',x.status,'details',case when op='read' then x.details else null end) order by x.starts)
      from partner_sessions x join workspace_items wi on wi.id=x.order_id left join partner_resources pr on pr.id=x.resource_id
      where wi.business_id=b.id and ((op='read' and x.order_id=w.id) or
        (op='inventory' and x.ends>now() and x.status in ('hospital_review','proposed','confirmed')))), '[]'::jsonb));
 end if;
 if op='add' then
   insert into partner_resources(business_id,label) values(b.id,trim(p_input->>'label'));
   return '{"saved":true}';
 elsif op='toggle' then
   select * into r from partner_resources where business_id=b.id and id=(p_input->>'resource')::uuid;
   if not found then raise exception 'Resource unavailable'; end if;
   if exists(select 1 from partner_sessions where resource_id=r.id and ends>now() and status in ('hospital_review','proposed','confirmed'))
   then raise exception 'Reassign or cancel upcoming bookings first'; end if;
   update partner_resources set active=(p_input->>'active')::boolean where id=r.id;
   return '{"saved":true}';
 end if;
 if w.status not in ('accepted','in_progress') then raise exception 'Accept the service quote before scheduling'; end if;
 if op='schedule' and a.role='local_partner' then
   start_at:=(p_input->>'starts')::timestamptz;
   end_at:=(p_input->>'ends')::timestamptz;
   if start_at is null or end_at is null or not isfinite(start_at) or not isfinite(end_at)
     or start_at<=now() or start_at>now()+interval '2 years' or end_at<=start_at
     or end_at>start_at+(case when b.service_type='Accommodation' then interval '365 days' else interval '48 hours' end)
   then raise exception 'Check the future start and end times'; end if;
   fields:=case b.service_type
     when 'Hospital' then array['Department','Visit type']
     when 'Accommodation' then array['Room type','Guests']
     when 'Transport' then array['Pickup','Destination','Driver']
     when 'Interpretation' then array['Languages','Format']
     when 'Rehabilitation' then array['Programme','Session goal']
     when 'Care coordination' then array['Programme','Session goal']
     else array['From','To','Flight number'] end;
   if jsonb_typeof(data) is distinct from 'object' or data - fields <> '{}'::jsonb then raise exception 'Invalid service details'; end if;
   foreach field in array fields loop
     if jsonb_typeof(data->field) is distinct from 'string' or length(trim(data->>field)) not between 1 and 140
     then raise exception 'Complete all service details'; end if;
   end loop;
   if b.service_type='Accommodation' and data->>'Guests' !~ '^[1-9][0-9]?$' then raise exception 'Enter guest count'; end if;
   if b.service_type='Hospital' and b.verified_hospital_id is null then raise exception 'Ask an admin to verify your hospital link'; end if;
   if b.service_type not in ('Travel agent','Travel platform') then
     select * into r from partner_resources where id=(p_input->>'resource')::uuid and business_id=b.id and active;
     if not found then raise exception 'Choose an active resource'; end if;
   end if;
   if exists(select 1 from partner_sessions x where (x.resource_id=r.id or x.order_id=w.id)
     and x.status in ('hospital_review','proposed','confirmed') and x.starts<end_at and x.ends>start_at)
   then raise exception 'This time is already reserved'; end if;
   insert into partner_sessions(order_id,resource_id,hospital_id,starts,ends,details,status,created_by,updated_by)
   values(w.id,r.id,b.verified_hospital_id,start_at,end_at,data,
      case when b.service_type='Hospital' then 'hospital_review' else 'proposed' end,a.id,a.id) returning * into s;
 else
   select * into s from partner_sessions where order_id=w.id and id=(p_input->>'session')::uuid for update;
   if not found then raise exception 'Schedule unavailable'; end if;
   if a.role='provider_owner' and s.status='hospital_review' and s.hospital_id=a.affiliated_hospital_id and op in ('approve','decline') then
     s.status:=case when op='approve' then 'proposed' else 'cancelled' end;
   elsif a.role='patient' and s.status='proposed' and op='confirm' and s.starts>now() then s.status:='confirmed';
   elsif a.role in ('patient','local_partner') and op='cancel' and s.status in ('hospital_review','proposed','confirmed') then s.status:='cancelled';
   elsif a.role='local_partner' and op='complete' and s.status='confirmed' and s.ends<=now() then s.status:='completed';
   else raise exception 'This change is unavailable'; end if;
   update partner_sessions set status=s.status,updated_at=now(),updated_by=a.id where id=s.id;
 end if;
 if s.hospital_id is not null and s.status in ('hospital_review','confirmed','cancelled') then
   insert into notifications(user_id,title,body,link_url)
   select id,'Partner visit update',replace(s.status,'_',' '),'/provider'
     from user_profiles where role='provider_owner' and affiliated_hospital_id=s.hospital_id and is_active;
 end if;
 if a.role='provider_owner' then
   insert into notifications(user_id,title,body,link_url)
   values(w.owner_id,'Hospital visit update',replace(s.status,'_',' '),'/workspace/services?item='||w.id);
 end if;
 destination:=case when a.role='local_partner' then w.owner_id else b.owner_id end;
 insert into notifications(user_id,title,body,link_url)
 values(destination,'Service schedule updated',replace(s.status,'_',' '),'/workspace/services?item='||w.id);
 return '{"saved":true}';
end $$;
revoke all on function public.mb_partner_schedule(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_partner_schedule(uuid,jsonb) to service_role;

create or replace function public.mb_close_schedule() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if new.kind='partner_order' and (tg_op='INSERT' or old.status<>new.status) then
  if tg_op='INSERT' or new.status in ('accepted','cancelled','disputed','resolved') then
    insert into notifications(user_id,title,body,link_url)
    select owner_id,'Partner service booking',replace(new.status,'_',' '),'/workspace/services?item='||new.id
    from partner_businesses where id=new.business_id and status='approved';
  end if;
  if new.status='completed' and exists(select 1 from partner_sessions where order_id=new.id and status in ('hospital_review','proposed','confirmed')) then
    raise exception 'Finish or cancel outstanding sessions first';
  elsif new.status in ('cancelled','rejected','resolved','closed') then
    update partner_sessions set status='cancelled',updated_at=now() where order_id=new.id and status in ('hospital_review','proposed','confirmed');
  end if;
 end if;
 return new;
end $$;
drop trigger if exists partner_schedule_close on public.workspace_items;
create trigger partner_schedule_close after insert or update of status on public.workspace_items for each row execute function public.mb_close_schedule();
