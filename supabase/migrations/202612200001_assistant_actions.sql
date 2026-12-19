begin;
create table if not exists public.ai_patient_actions (
  id uuid primary key,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  kind text not null check(kind in ('preferences','reminder','partner_order','reschedule','plan')),
  status text not null default 'pending',
  details jsonb not null default '{}',
  due_at timestamptz,
  item_id uuid references public.workspace_items(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists ai_actions_owner on public.ai_patient_actions(user_id,created_at desc);
create index if not exists ai_actions_due on public.ai_patient_actions(due_at) where status='scheduled';
alter table public.ai_patient_actions enable row level security;
revoke all on public.ai_patient_actions from public,anon,authenticated;
grant select on public.ai_patient_actions to service_role;

create or replace function public.mb_patient_action(p_actor uuid,p_id uuid,p_kind text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
  a ai_patient_actions; listing partner_service_listings; slot teleconsultations;
  payload jsonb; result jsonb; due timestamptz;
begin
  if not exists(select 1 from user_profiles where id=p_actor and is_active and role='patient' for share)
    then raise exception 'Patient account required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text, 25));
  select * into a from ai_patient_actions where id=p_id and user_id=p_actor and kind=p_kind;
  if found then return to_jsonb(a); end if;
  if (select count(*) from ai_patient_actions where user_id=p_actor and created_at>now()-interval '1 day')>=60
    then raise exception 'Daily action limit reached'; end if;
  insert into ai_patient_actions(id,user_id,kind) values(p_id,p_actor,p_kind) returning * into a;
  begin
    if p_kind='preferences' then
      update ai_patient_actions set details='{}',status='replaced' where user_id=p_actor and kind=p_kind and status='saved';
      a.status:='saved'; a.details:=jsonb_build_object('text',left(p_input->>'text',500));
    elsif p_kind='plan' then
      a.status:='saved'; a.details:=p_input;
    elsif p_kind='reminder' then
      due:=(p_input->>'when')::timestamptz;
      if due is null or due<=now() or due>now()+interval '2 years' then raise exception 'Invalid reminder time'; end if;
      a.status:='scheduled'; a.due_at:=due; a.details:=jsonb_build_object('text',left(p_input->>'text',180));
    elsif p_kind='partner_order' then
      select * into listing from partner_service_listings where id=(p_input->>'listing')::uuid
        and status='approved' and is_active and (offer_expires_at is null or offer_expires_at>now()) for share;
      if listing.id is null or p_input->'consent' is distinct from 'true'::jsonb
        or p_input->'snapshot' is distinct from jsonb_build_object('title',listing.title,'price',listing.price,
          'currency',listing.currency,'unit',listing.price_unit,'terms',listing.offer_terms,'business',listing.business_id,'city',listing.city)
        then raise exception 'Refresh listing'; end if;
      payload:=jsonb_build_object('kind',p_kind,'title','Service request: '||listing.title,
        'businessId',listing.business_id,'consent',true,'description',left(p_input->>'text',500),
        'data',jsonb_build_object('listingId',listing.id,'listedPrice',listing.price,'currency',listing.currency,
          'priceUnit',listing.price_unit,'offerTerms',listing.offer_terms));
    elsif p_kind='reschedule' then
      select * into slot from teleconsultations where id=(p_input->>'appointment')::uuid and patient_id=p_actor for update;
      due:=(p_input->>'when')::timestamptz;
      if slot.id is null or slot.schedule_version is distinct from (p_input->>'version')::int or due is null
        or slot.starts_at is not distinct from due then raise exception 'Refresh appointment'; end if;
      payload:=jsonb_build_object('kind',p_kind,'title','Appointment time change','consultationId',slot.id,
        'data',jsonb_build_object('proposedStart',due,'timezone',p_input->>'zone'));
    end if;
    if payload is not null then
      result:=mb_workspace_action(p_actor,'create',payload);
      a.item_id:=(result->>'id')::uuid;
      if a.item_id is null then raise exception 'No request created'; end if;
      a.status:='submitted'; a.details:=jsonb_build_object('text',payload->>'title');
    end if;
  exception when others then
    a.status:='failed'; a.details:='{}'; a.item_id:=null; a.due_at:=null;
  end;
  update ai_patient_actions set status=a.status,details=a.details,item_id=a.item_id,due_at=a.due_at where id=p_id;
  return to_jsonb(a);
end $$;

create or replace function public.mb_patient_reminders() returns void language sql security definer set search_path=public,pg_temp as $$
  with due as (
    update ai_patient_actions a set status='delivered' where status='scheduled' and due_at<=now()
      and exists(select 1 from user_profiles u where u.id=a.user_id and u.is_active and u.role='patient')
      returning user_id,details
  )
  insert into notifications(user_id,title,body,link_url)
    select user_id,'MedBridge reminder',details->>'text','/ai' from due;
$$;
revoke all on function public.mb_patient_action(uuid,uuid,text,jsonb), public.mb_patient_reminders() from public,anon,authenticated;
grant execute on function public.mb_patient_action(uuid,uuid,text,jsonb) to service_role;
select cron.schedule('medbridge-patient-reminders','*/5 * * * *','select public.mb_patient_reminders()');
notify pgrst,'reload schema';
commit;
