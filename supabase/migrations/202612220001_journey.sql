begin;
create table if not exists public.journey_events (
 id uuid primary key default gen_random_uuid(),
 case_id uuid not null references public.cases(id),
 actor_id uuid not null references public.user_profiles(id),
 hospital_id uuid references public.hospitals(id),
 kind text not null check(kind in ('request','scheduled','admitted','treatment','discharge','follow_up','reviewed','withdrawn','expense','visa','recovery','insurance')),
 note text not null check(length(trim(note)) between 1 and 600),
 occurs_at timestamptz, estimated numeric(12,2), actual numeric(12,2), currency text,
 created_at timestamptz not null default clock_timestamp()
);
create index if not exists journey_case on public.journey_events(case_id,created_at desc);
create table if not exists public.booking_feedback (
 order_id uuid primary key references public.workspace_items(id),
 listing_id uuid not null references public.partner_service_listings(id),
 stars int not null check(stars between 1 and 5),
 created_at timestamptz not null default now()
);
alter table public.journey_events enable row level security;
alter table public.booking_feedback enable row level security;
revoke all on public.journey_events,public.booking_feedback from public,anon,authenticated;
grant select,insert on public.journey_events,public.booking_feedback to service_role;
create or replace view public.partner_rating_summary with (security_invoker=true) as
 select listing_id,round(avg(stars),1) as rating,count(*) as reviews from public.booking_feedback group by listing_id;
revoke all on public.partner_rating_summary from public,anon,authenticated;
grant select on public.partner_rating_summary to service_role;

create or replace function public.mb_journey_event(p_actor uuid,p_data jsonb)
returns uuid language plpgsql security invoker set search_path=public,pg_temp as $$
declare
 a user_profiles%rowtype; c cases%rowtype; prev journey_events%rowtype;
 k text:=p_data->>'kind'; h uuid; dest uuid; event_id uuid;
 at_time timestamptz:=nullif(p_data->>'when','')::timestamptz;
begin
 select * into a from user_profiles where id=p_actor and is_active;
 if not found then raise exception 'Active account required'; end if;
 if k='rating' and a.role='patient' then
   insert into booking_feedback(order_id,listing_id,stars)
    select id,(data->>'listingId')::uuid,(p_data->>'stars')::integer from workspace_items
    where owner_id=a.id and id=(p_data->>'order')::uuid and kind='partner_order' and status='completed'
    returning order_id into event_id;
   if not found then raise exception 'Complete the booking first'; end if;
   return event_id;
 end if;
 select * into c from cases where id=(p_data->>'caseId')::uuid for update;
 if not found or c.patient_id is null then raise exception 'Case unavailable'; end if;
 if a.role='patient' and c.patient_id=a.id and k in ('expense','visa','insurance','recovery') then
   if k='expense' and (coalesce(p_data->>'currency','') !~ '^[A-Z]{3}$'
     or coalesce(p_data->>'estimated','') !~ '^[0-9]{1,9}([.][0-9]{1,2})?$'
     or coalesce(p_data->>'actual','') !~ '^[0-9]{1,9}([.][0-9]{1,2})?$')
   then raise exception 'Enter a currency and non-negative amounts'; end if;
 else
   h:=(p_data->>'hospital')::uuid;
   if not exists(select 1 from quotes where case_id=c.id and hospital_id=h and status='accepted' and is_verified)
   then raise exception 'Accepted verified quote required'; end if;
   select * into prev from journey_events where case_id=c.id and hospital_id is not null order by created_at desc limit 1;
   if prev.id is distinct from (p_data->>'previous')::uuid then raise exception 'Journey changed. Refresh and try again'; end if;
   if prev.kind is not null and prev.kind<>'withdrawn' and prev.hospital_id<>h then raise exception 'Different hospital already selected'; end if;
   if a.role='patient' and c.patient_id=a.id then
     if not coalesce((k='request' and (prev.id is null or prev.kind='withdrawn')) or
       (k='withdrawn' and prev.kind in ('request','scheduled')),false) then raise exception 'Invalid admission request'; end if;
   elsif a.role='provider_owner' and a.affiliated_hospital_id=h then
     if not coalesce((prev.kind='request' and k in ('scheduled','withdrawn')) or
        (prev.kind='scheduled' and k in ('scheduled','admitted','withdrawn')) or
        (prev.kind='admitted' and k in ('treatment','discharge')) or
        (prev.kind='treatment' and k in ('treatment','discharge')) or
        (prev.kind in ('discharge','reviewed') and k='follow_up') or
        (prev.kind='follow_up' and k in ('reviewed','follow_up')),false)
     then raise exception 'Invalid hospital transition'; end if;
     if k in ('scheduled','follow_up') and (at_time is null or not isfinite(at_time) or at_time<=now())
       then raise exception 'Choose a future time'; end if;
   else raise exception 'Case unavailable'; end if;
 end if;
 insert into journey_events(case_id,actor_id,hospital_id,kind,note,occurs_at,estimated,actual,currency)
 values(c.id,a.id,h,k,trim(p_data->>'note'),at_time,
   case when k='expense' then (p_data->>'estimated')::numeric end,
   case when k='expense' then (p_data->>'actual')::numeric end,
   case when k='expense' then p_data->>'currency' end) returning id into event_id;
 if h is not null then
   insert into notifications(user_id,title,body,link_url)
   select id,'Care journey updated',replace(k,'_',' '),'/workspace/journey?case='||c.id
   from user_profiles where is_active and id<>a.id and (id=c.patient_id or id=c.assigned_coordinator_id
     or id=c.assigned_case_manager_id or (role='provider_owner' and affiliated_hospital_id=h));
 end if;
 return event_id;
end $$;
revoke all on function public.mb_journey_event(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_journey_event(uuid,jsonb) to service_role;
create or replace view public.medbridge_operations_summary with (security_invoker=true) as
 select (select count(distinct city) from hospitals where is_active and deleted_at is null) as active_hospital_cities,
 (select count(*) from hospitals where is_active and deleted_at is null and (retrieved_at is null or retrieved_at<now()-interval '180 days')) as hospitals_due_for_source_review,
 (select count(*) from doctors where primary_hospital_id is null) as specialists_without_hospital,
 (select count(*) from partner_businesses where status='pending') as pending_businesses,
 (select count(*) from workspace_items where kind='partner_order' and status='open') as awaiting_partner_quote,
 (select count(*) from workspace_items where kind='partner_order' and status='completed') as completed_bookings,
 (select count(*) from workspace_items where kind='partner_order' and status='disputed') as service_disputes,
 (select count(*) from partner_sessions where status='hospital_review') as hospital_visit_requests,
 (select count(*) from partner_sessions where status='proposed' and starts<=now()) as expired_proposals;
create or replace view public.medbridge_latest_agent_jobs with (security_invoker=true) as
 select distinct on (agent_id) agent_id,status,created_at,error_code,summary
 from agent_ops_jobs order by agent_id,created_at desc;
revoke all on public.medbridge_operations_summary,public.medbridge_latest_agent_jobs from public,anon,authenticated;
grant select on public.medbridge_operations_summary,public.medbridge_latest_agent_jobs to service_role;
notify pgrst,'reload schema';
commit;
