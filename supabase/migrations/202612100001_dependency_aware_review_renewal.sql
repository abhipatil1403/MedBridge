begin;

-- Private review records. These do not grant a new ability to contact a patient,
-- move money, or bypass the portal's existing effect checks.
alter table public.agent_ops_actions
 add column review_basis jsonb,
 add column approval_basis jsonb,
 add column review_expires_at timestamptz,
 add column approval_reviewer_epoch bigint,
 add column review_state text not null default 'unbound'
   check(review_state in ('unbound','current','review_required','regenerate','blocked')),
 add column review_changes jsonb not null default '{}',
 add column review_link_generation bigint not null default 0;
create table public.agent_ops_review_records (
 id bigint generated always as identity primary key,
 action_id uuid not null references public.agent_ops_actions(id),
 revision integer not null, reviewer_id uuid not null references public.user_profiles(id),
 decision text not null check(decision in ('approved','rejected')),
 basis jsonb not null, basis_hash text not null,
 created_at timestamptz not null default now()
);
create table public.agent_ops_review_links (
 left_id uuid not null references public.agent_ops_actions(id),
 right_id uuid not null references public.agent_ops_actions(id),
 reason text not null, created_by uuid not null references public.user_profiles(id),
 created_at timestamptz not null default now(), primary key(left_id,right_id),
 check(left_id<right_id)
);
create table public.agent_ops_review_epochs (
 scope text primary key, generation bigint not null default 1
);
create table public.agent_ops_review_constraints (
 id uuid primary key default gen_random_uuid(), label text not null,
 action_ids uuid[] not null check(cardinality(action_ids) between 1 and 20),
 predicate jsonb not null, enabled boolean not null default true,
 created_by uuid not null references public.user_profiles(id),
 created_at timestamptz not null default now()
);
do $$ declare t text; begin
 foreach t in array array['agent_ops_review_records','agent_ops_review_links','agent_ops_review_epochs','agent_ops_review_constraints'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
  execute format('grant select on public.%I to service_role',t);
 end loop;
end $$;

-- One declared serialization point for this low-volume adapter. BEFORE STATEMENT
-- triggers acquire it before row locks, including inserts and negative queries.
-- This is intentionally coarse; it is not a distributed transaction protocol.
create function public.mb_agent_review_fence() returns trigger
 language plpgsql security definer set search_path=public,pg_temp as $$
begin perform pg_advisory_xact_lock(174921,1); return null; end $$;
create function public.mb_agent_review_epoch() returns trigger
 language plpgsql security definer set search_path=public,pg_temp as $$
declare oldj jsonb:=case when tg_op='INSERT' then '{}'::jsonb else to_jsonb(old) end;
 newj jsonb:=case when tg_op='DELETE' then '{}'::jsonb else to_jsonb(new) end;
 key text; fields text[];
begin
 fields:=case tg_table_name
  when 'user_profiles' then array['is_active','role']
  when 'cases' then array['patient_id','stage','emergency_flagged']
  when 'agent_ops_contacts' then array['outreach_allowed','suppressed_at','email','permission_reference']
  when 'agent_ops_campaigns' then array['status']
  when 'agent_ops_sources' then array['enabled','terms_reviewed_at']
  when 'agent_ops_evidence' then array['review_status']
  else array[]::text[] end;
 foreach key in array fields loop
  if oldj->key is distinct from newj->key then
   insert into agent_ops_review_epochs(scope) values(tg_table_name||':'||coalesce(newj->>'id',oldj->>'id'))
   on conflict(scope) do update set generation=agent_ops_review_epochs.generation+1;
   exit;
  end if;
 end loop;
 return null;
end $$;
do $$ declare t text; begin
 foreach t in array array['user_profiles','cases','case_messages','teleconsultations','quotes','notifications',
 'agent_ops_actions','agent_ops_contacts','agent_ops_campaigns','agent_ops_evidence','agent_ops_sources',
 'agent_ops_briefs','agent_ops_ledger','agent_ops_settings','agent_ops_review_links','agent_ops_review_constraints',
 'partner_service_enquiries','partner_service_listings','partner_businesses'] loop
  execute format('create trigger agent_review_fence before insert or update or delete or truncate on public.%I for each statement execute function public.mb_agent_review_fence()',t);
 end loop;
 foreach t in array array['user_profiles','cases','agent_ops_contacts','agent_ops_campaigns','agent_ops_sources','agent_ops_evidence'] loop
  execute format('create trigger agent_review_epoch after insert or update or delete on public.%I for each row execute function public.mb_agent_review_epoch()',t);
 end loop;
end $$;

create function public.mb_agent_review_pick(p_value jsonb,p_keys text[]) returns jsonb
 language sql immutable set search_path=public,pg_temp as $$
 select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) from jsonb_each(case when jsonb_typeof(p_value)='object' then p_value else '{}'::jsonb end) where key=any(p_keys)
$$;
create function public.mb_agent_review_local(a public.agent_ops_actions) returns jsonb
 language plpgsql volatile security definer set search_path=public,pg_temp as $$
declare p jsonb:=a.payload; material jsonb:='{}'; computation jsonb:='{}';
 allowed boolean:=true; reasons jsonb:='[]'; c jsonb; person jsonb; latest jsonb;
 consult jsonb; quote jsonb; campaign jsonb; source jsonb; item jsonb; records jsonb; epoch bigint;
begin
 if a.kind='case_reply' then
  select to_jsonb(x) into c from cases x where id=(p->>'case_id')::uuid;
  select to_jsonb(x) into person from user_profiles x where id=(c->>'patient_id')::uuid;
  select mb_agent_review_pick(to_jsonb(x),array['id','sender_type','message_text','emergency_triggered']) into latest
   from case_messages x where case_id=(p->>'case_id')::uuid and sender_type<>'system' order by created_at desc,id desc limit 1;
  material:=jsonb_build_object('case',mb_agent_review_pick(c,array['id','patient_id','case_number','stage','preferred_language','emergency_flagged']),
   'recipient',mb_agent_review_pick(person,array['id','full_name','country','timezone','preferred_language']),
   'question',latest);
  computation:=jsonb_build_object('question',latest);
  if p->'routes' ?| array['appointment','payment'] then
   select mb_agent_review_pick(to_jsonb(x),array['id','payment_status','workflow_state','starts_at','status']) into consult
    from teleconsultations x where case_id=(p->>'case_id')::uuid order by created_at desc,id desc limit 1;
   computation:=computation||jsonb_build_object('consultation',consult);
   material:=material||jsonb_build_object('consultation',consult);
   if p ? 'consultation_snapshot' and mb_agent_review_pick(coalesce(p->'consultation_snapshot','{}'),array['id','payment_status','workflow_state','starts_at'])
     is distinct from mb_agent_review_pick(consult,array['id','payment_status','workflow_state','starts_at']) then
    allowed:=false; reasons:=reasons||'"Refresh the appointment facts used to prepare this draft"'::jsonb;
   end if;
   if consult->>'status'='cancelled' or consult->>'workflow_state'='cancelled' then allowed:=false; reasons:=reasons||'"Appointment cancelled"'::jsonb; end if;
  end if;
  if p->'routes' ? 'payment' then
   select mb_agent_review_pick(to_jsonb(x),array['id','status','is_verified','total_amount_usd','valid_until','inclusions','exclusions','hospital_id']) into quote
    from quotes x where case_id=(p->>'case_id')::uuid order by created_at desc,id desc limit 1;
   computation:=computation||jsonb_build_object('quote',quote); material:=material||jsonb_build_object('quote',quote);
   if p ? 'quote_snapshot' and mb_agent_review_pick(coalesce(p->'quote_snapshot','{}'),array['id','status','is_verified'])
    is distinct from mb_agent_review_pick(quote,array['id','status','is_verified']) then
    allowed:=false;reasons:=reasons||'"Refresh the hospital facts used to prepare this draft"'::jsonb;
   end if;
   if quote->>'status' in ('sent','accepted') and quote->>'valid_until' is not null and (quote->>'valid_until')::date<current_date then
    allowed:=false; reasons:=reasons||'"Hospital estimate expired"'::jsonb;
   end if;
  end if;
  if c is null or person is null or not coalesce((person->>'is_active')::boolean,false) or c->>'stage'='10_closed'
   or coalesce((c->>'emergency_flagged')::boolean,false) or latest is null or latest->>'sender_type'<>'patient'
   or latest->>'id' is distinct from p->>'message_id' or coalesce((latest->>'emergency_triggered')::boolean,false) then
   allowed:=false; reasons:=reasons||'"Conversation or recipient is no longer eligible"'::jsonb;
  end if;
  if person->>'preferred_language' is not null and lower(person->>'preferred_language') not in ('en','english',lower(coalesce(p->>'language',''))) then
   allowed:=false; reasons:=reasons||'"Review a translation for the current preferred language"'::jsonb;
  end if;
 elsif a.kind='email' then
  select to_jsonb(x) into person from agent_ops_contacts x where id=(p->>'contact_id')::uuid;
  select to_jsonb(x) into campaign from agent_ops_campaigns x where id=(p->>'campaign_id')::uuid;
  material:=jsonb_build_object('contact',mb_agent_review_pick(person,array['id','name','organization','email','country','language','permission_reference']),
    'campaign',mb_agent_review_pick(campaign,array['id','name','goal','audience_kind','country','daily_limit']));
  computation:=material;
  if person is null or campaign is null or not coalesce((person->>'outreach_allowed')::boolean,false)
   or person->>'suppressed_at' is not null or campaign->>'status'<>'active' then
   allowed:=false; reasons:=reasons||'"Outreach permission or campaign unavailable"'::jsonb;
  end if;
 elsif a.kind='portal_notification' then
  select to_jsonb(x) into person from user_profiles x where id=(p->>'user_id')::uuid;
  material:=jsonb_build_object('recipient',mb_agent_review_pick(person,array['id','full_name','country','timezone','preferred_language','role']));
  if person is null or not coalesce((person->>'is_active')::boolean,false) then allowed:=false; reasons:=reasons||'"Recipient unavailable"'::jsonb; end if;
  if p->>'context'='consultation_due' then
   select mb_agent_review_pick(to_jsonb(x),array['id','patient_id','payment_status','workflow_state','payment_due_at','status','fee_usd','starts_at']) into item
    from teleconsultations x where id=(p->>'entity_id')::uuid;
   if item is null or item->>'patient_id' is distinct from p->>'user_id' or item->>'payment_status'<>'unpaid'
    or item->>'workflow_state'<>'awaiting_payment' or coalesce((item->>'payment_due_at')::timestamptz,clock_timestamp())<=clock_timestamp() or item->>'status'='cancelled' then allowed:=false; end if;
  elsif p->>'context'='ledger_due' then
   select mb_agent_review_pick(to_jsonb(x),array['id','counterparty_id','direction','amount_minor','currency','status','due_at']) into item from agent_ops_ledger x where id=(p->>'entity_id')::uuid;
   if item is null or item->>'counterparty_id' is distinct from p->>'user_id' or item->>'status'<>'open' or item->>'direction'<>'receivable' then allowed:=false; end if;
  elsif p->>'context'='partner_enquiry' then
   select jsonb_build_object('id',e.id,'status',e.status,'listing_id',e.listing_id,'owner_id',b.owner_id) into item
    from partner_service_enquiries e join partner_service_listings l on l.id=e.listing_id join partner_businesses b on b.id=l.business_id where e.id=(p->>'entity_id')::uuid;
   if item is null or item->>'status'<>'new' or item->>'owner_id' is distinct from p->>'user_id' then allowed:=false; end if;
  else allowed:=false; reasons:=reasons||'"Unsupported notification context"'::jsonb;
  end if;
  material:=material||jsonb_build_object('obligation',item);computation:=jsonb_build_object('obligation',item);
 elsif a.kind='content_publish' then
  select mb_agent_review_pick(to_jsonb(x),array['id','title','audience','instructions','evidence_ids','status']) into item from agent_ops_briefs x where id=(p->>'brief_id')::uuid;
  select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'title',e.title,'url',e.url,'excerpt',e.excerpt,'content_hash',e.content_hash,
   'accepted',e.review_status='accepted','evidence_epoch',coalesce((select generation from agent_ops_review_epochs where scope='agent_ops_evidence:'||e.id),0),
   'source_enabled',s.enabled,'source_review',s.terms_reviewed_at,
   'source_epoch',coalesce((select generation from agent_ops_review_epochs where scope='agent_ops_sources:'||s.id),0)) order by e.id),'[]') into records
   from agent_ops_evidence e join agent_ops_sources s on s.id=e.source_id where e.id in(select value::uuid from jsonb_array_elements_text(p->'evidence_ids'));
  if item is null or item->>'status'<>'drafted' or jsonb_array_length(records)<>jsonb_array_length(p->'evidence_ids') then allowed:=false; end if;
  if exists(select 1 from jsonb_array_elements(records) e where not coalesce((e->>'accepted')::boolean,false)
    or not coalesce((e->>'source_enabled')::boolean,false) or coalesce((e->>'source_review')::timestamptz,'-infinity')<clock_timestamp()-interval '90 days'
    or e->>'content_hash' is distinct from p->'evidence_hashes'->>(e->>'id')) then allowed:=false; end if;
  material:=jsonb_build_object('brief',item,'evidence',records);
  -- The worker marks a brief drafted after proposing it. This lifecycle change
  -- must not pretend that the source text used for generation changed.
  computation:=jsonb_build_object('brief',item-'status','evidence',records);
 else allowed:=false; reasons:=reasons||'"Unsupported action kind"'::jsonb;
 end if;
 select coalesce(sum(generation),0) into epoch from agent_ops_review_epochs where scope=any(array[
  'user_profiles:'||coalesce(c->>'patient_id',p->>'user_id',''), 'cases:'||coalesce(p->>'case_id',''),
  'agent_ops_contacts:'||coalesce(p->>'contact_id',''),'agent_ops_campaigns:'||coalesce(p->>'campaign_id','')]);
 if not allowed and reasons='[]'::jsonb then reasons:='["Current source conditions do not permit this action"]'; end if;
 return jsonb_build_object('policy',1,'effect',jsonb_build_object('kind',a.kind,'payload',p),
  'material',material,'compute',computation,'allowed',allowed,'reasons',reasons,'authority_epoch',epoch,'link_generation',a.review_link_generation);
end $$;

-- Finite predicate vocabulary; no dynamic SQL, code evaluation or model verdicts.
create function public.mb_agent_review_inputs(p jsonb,facts jsonb,depth integer default 0) returns boolean
 language plpgsql immutable set search_path=public,pg_temp as $$
declare x jsonb;
begin
 if depth>32 or jsonb_typeof(p)<>'object' then return false; end if;
 if p->>'op' in ('all','any') then
  if jsonb_typeof(p->'args')<>'array' or jsonb_array_length(p->'args') not between 1 and 100 then return false; end if;
  for x in select value from jsonb_array_elements(p->'args') loop if not coalesce(mb_agent_review_inputs(x,facts,depth+1),false) then return false; end if; end loop;
  return true;
 elsif p->>'op'='not' then return coalesce(mb_agent_review_inputs(p->'arg',facts,depth+1),false);
 elsif p->>'op'='sum_lte' then
  if jsonb_typeof(p->'keys')<>'array' or jsonb_array_length(p->'keys') not between 1 and 100 then return false; end if;
  for x in select value from jsonb_array_elements(p->'keys') loop
   if jsonb_typeof(x) is distinct from 'string' or not facts ? (x#>>'{}') or jsonb_typeof(facts->(x#>>'{}')) is distinct from 'number' then return false; end if;
  end loop;
  return coalesce(case when p ? 'limitKey' then facts ? (p->>'limitKey') and jsonb_typeof(facts->(p->>'limitKey'))='number' else jsonb_typeof(p->'limit')='number' end,false);
 end if;
 if jsonb_typeof(p->'key') is distinct from 'string' or not facts ? (p->>'key') then return false; end if;
 if p->>'op'='eq' then return p ? 'value'; end if;
 if p->>'op'='in' then return coalesce(jsonb_typeof(p->'values')='array' and jsonb_array_length(p->'values')<=100,false); end if;
 if p->>'op' in ('lte','gte') then return coalesce(jsonb_typeof(facts->(p->>'key'))='number' and jsonb_typeof(p->'value')='number',false); end if;
 return coalesce(p->>'op'='exists',false);
exception when others then return false;
end $$;
create function public.mb_agent_review_predicate(p jsonb,facts jsonb) returns boolean
 language plpgsql immutable set search_path=public,pg_temp as $$
declare x jsonb; v jsonb; total numeric:=0; limit_value numeric; result boolean;
begin
 if not coalesce(mb_agent_review_inputs(p,facts),false) then return false; end if;
 if p->>'op' in ('all','any') then
  result:=p->>'op'='all';
  for x in select value from jsonb_array_elements(p->'args') loop
   if p->>'op'='all' then result:=mb_agent_review_predicate(x,facts) and result;
   else result:=mb_agent_review_predicate(x,facts) or result; end if;
  end loop; return result;
 elsif p->>'op'='not' then return not mb_agent_review_predicate(p->'arg',facts);
 elsif p->>'op'='sum_lte' then
  for x in select value from jsonb_array_elements(p->'keys') loop
   if not facts ? (x#>>'{}') or jsonb_typeof(facts->(x#>>'{}'))<>'number' then return false; end if;
   total:=total+(facts->>(x#>>'{}'))::numeric;
  end loop;
  if p ? 'limitKey' then
   if not facts ? (p->>'limitKey') or jsonb_typeof(facts->(p->>'limitKey'))<>'number' then return false; end if;
   limit_value:=(facts->>(p->>'limitKey'))::numeric;
  else limit_value:=(p->>'limit')::numeric; end if;
  return coalesce(total<=limit_value,false);
 end if;
 if not facts ? (p->>'key') then return false; end if;
 v:=facts->(p->>'key');
 if p->>'op'='eq' then return v=p->'value';
 elsif p->>'op'='exists' then return v<>'null'::jsonb;
 elsif p->>'op'='in' then return exists(select 1 from jsonb_array_elements(p->'values') x where x.value=v);
 elsif p->>'op' in ('lte','gte') then
  if jsonb_typeof(v)<>'number' or jsonb_typeof(p->'value')<>'number' then return false; end if;
  return case when p->>'op'='lte' then (v#>>'{}')::numeric<=(p->>'value')::numeric else (v#>>'{}')::numeric>=(p->>'value')::numeric end;
 end if;
 return false;
exception when others then return false;
end $$;

create function public.mb_agent_review_snapshot(a public.agent_ops_actions) returns jsonb
 language plpgsql volatile security definer set search_path=public,pg_temp as $$
declare own jsonb; peers jsonb:='[]'; facts jsonb:='{}'; constraints jsonb:='[]';
 member public.agent_ops_actions; observation jsonb; rule record; ids uuid[];
begin
 own:=mb_agent_review_local(a);
 with recursive connected(id) as (
  select a.id union select case when l.left_id=c.id then l.right_id else l.left_id end
   from connected c join agent_ops_review_links l on c.id in(l.left_id,l.right_id)
 ) select array_agg(id order by id) into ids from connected;
 if cardinality(ids)>50 then return own||jsonb_build_object('allowed',false,'reasons',jsonb_build_array('Review group exceeds 50 actions')); end if;
 for member in select * from agent_ops_actions where id=any(ids) order by id loop
  observation:=case when member.id=a.id then own else mb_agent_review_local(member) end;
  if member.id<>a.id then peers:=peers||jsonb_build_array(jsonb_build_object('id',member.id,'effect',observation->'effect','material',observation->'material','compute',observation->'compute','allowed',observation->'allowed','authority_epoch',observation->'authority_epoch','link_generation',member.review_link_generation)); end if;
  facts:=facts||jsonb_build_object('eligible:'||member.id,observation->'allowed','quote_total:'||member.id,observation#>'{material,quote,total_amount_usd}');
 end loop;
 for rule in select * from agent_ops_review_constraints where enabled and action_ids && ids order by id loop
  observation:=jsonb_build_object('id',rule.id,'label',rule.label,'predicate',rule.predicate,'facts',facts,'passed',mb_agent_review_predicate(rule.predicate,facts));
  constraints:=constraints||jsonb_build_array(observation);
 end loop;
 return own||jsonb_build_object('linked',peers,'constraints',constraints,
  'allowed',coalesce((own->>'allowed')::boolean,false)
    and not exists(select 1 from jsonb_array_elements(peers) p where not coalesce((p->>'allowed')::boolean,false))
    and not exists(select 1 from jsonb_array_elements(constraints) p where not coalesce((p->>'passed')::boolean,false)));
end $$;

create function public.mb_agent_review_seed() returns trigger
 language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if tg_op='UPDATE' and new.payload is not distinct from old.payload and new.kind=old.kind and new.revision=old.revision then return new; end if;
 if tg_op='UPDATE' then
  if old.status not in ('proposed','stale') then raise exception 'Only pending drafts can change'; end if;
  new.revision:=greatest(new.revision,old.revision+1);
 end if;
 new.review_basis:=mb_agent_review_snapshot(new); new.approval_basis:=null;new.review_expires_at:=null;
 new.review_state:=case when coalesce((new.review_basis->>'allowed')::boolean,false) then 'review_required' else 'blocked' end;
 new.reviewed_by:=null;new.reviewed_at:=null;
 return new;
end $$;
create trigger agent_review_seed before insert or update of payload,kind on public.agent_ops_actions
 for each row execute function public.mb_agent_review_seed();

create function public.mb_agent_review_assess(p_id uuid) returns jsonb
 language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; current_basis jsonb; anchor jsonb; changes jsonb; regen boolean; blocked boolean; changed boolean;
begin
 perform pg_advisory_xact_lock(174921,1);
 select * into a from agent_ops_actions where id=p_id for update;
 if a.id is null then raise exception 'Draft no longer exists'; end if;
 current_basis:=mb_agent_review_snapshot(a);
 if a.review_basis is null and a.status in ('proposed','stale') then
  update agent_ops_actions set review_basis=current_basis where id=a.id returning * into a;
 end if;
 anchor:=coalesce(a.approval_basis,a.review_basis);
 regen:=anchor is null or anchor->'compute' is distinct from current_basis->'compute';
 blocked:=not coalesce((current_basis->>'allowed')::boolean,false);
 changed:=anchor is distinct from current_basis or (a.status='approved' and (
  coalesce(a.review_expires_at,clock_timestamp())<=clock_timestamp()
  or a.approval_reviewer_epoch is distinct from coalesce((select generation from agent_ops_review_epochs where scope='user_profiles:'||a.reviewed_by),0)
  or not exists(select 1 from user_profiles where id=a.reviewed_by and role='admin' and is_active)));
 select coalesce(jsonb_agg(key order by key),'[]') into changes from jsonb_each(current_basis) c where anchor->c.key is distinct from c.value;
 if a.status in ('proposed','approved','stale') then
  if a.status='approved' and (changed or blocked) then
   update agent_ops_actions set status='proposed',revision=revision+1,reviewed_by=null,reviewed_at=null,approval_basis=null,review_expires_at=null,
    review_state=case when blocked then 'blocked' when regen then 'regenerate' else 'review_required' end,
    review_changes=jsonb_build_object('changed',changes,'previous_approval_retained',false,'regenerate',regen)
    where id=a.id returning * into a;
   insert into agent_ops_audit(event,entity_id,details) values('review_invalidated',a.id::text,jsonb_build_object('changed',changes,'revision',a.revision));
  else
   update agent_ops_actions set review_state=case when blocked then 'blocked' when regen then 'regenerate' when status='approved' then 'current' else 'review_required' end,
    review_changes=jsonb_build_object('changed',changes,'previous_approval_retained',status='approved' and not changed,'regenerate',regen)
    where id=a.id returning * into a;
  end if;
 end if;
 return jsonb_build_object('action',to_jsonb(a),'basis',current_basis,
  'basis_hash',encode(sha256(convert_to(current_basis::text,'UTF8')),'hex'),
  'can_approve',a.status='proposed' and not blocked and not regen,
  'approval_current',a.approval_basis is not null and a.approval_basis=current_basis and coalesce(a.review_expires_at,clock_timestamp())>clock_timestamp()
   and a.approval_reviewer_epoch=coalesce((select generation from agent_ops_review_epochs where scope='user_profiles:'||a.reviewed_by),0)
   and exists(select 1 from user_profiles where id=a.reviewed_by and role='admin' and is_active),
  'regenerate',regen,'blocked',blocked,'changes',changes,
  'message',case when blocked then 'Current evidence or a linked condition blocks execution.' when regen then 'Relevant evidence changed. Refresh the draft and review the new content.' when a.status='approved' then 'The existing review still covers this exact action and evidence.' else 'Review this exact action and the current evidence before approving.' end);
end $$;

create function public.mb_agent_review_decide(p_actor uuid,p_id uuid,p_decision text,p_expected_revision integer,p_expected_basis text,p_note text default '') returns jsonb
 language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; assessment jsonb; basis jsonb; fingerprint text;
begin
 perform pg_advisory_xact_lock(174921,1);
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role='admin') then raise exception 'Administrator access required'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'Choose a decision'; end if;
 assessment:=mb_agent_review_assess(p_id);a:=jsonb_populate_record(null::agent_ops_actions,assessment->'action');
 if a.status<>'proposed' or a.revision<>p_expected_revision then raise exception 'This draft changed. Reopen and review the current version.'; end if;
 basis:=assessment->'basis';fingerprint:=assessment->>'basis_hash';
 if p_decision='approved' then
  if p_expected_basis is null or fingerprint<>p_expected_basis then raise exception 'Review evidence changed. Reopen the draft before approval.'; end if;
  if not (assessment->>'can_approve')::boolean then raise exception 'Review evidence requires refresh or is blocked'; end if;
  if not coalesce((a.quality->>'pass')::boolean,false) then raise exception 'Resolve quality issues before approval'; end if;
 end if;
 update agent_ops_actions set status=p_decision,reviewed_by=p_actor,reviewed_at=clock_timestamp(),review_note=left(p_note,1000),
  approval_reviewer_epoch=coalesce((select generation from agent_ops_review_epochs where scope='user_profiles:'||p_actor),0),
  review_basis=basis,approval_basis=case when p_decision='approved' then basis else null end,
  review_expires_at=case when p_decision='approved' then clock_timestamp()+interval '24 hours' else null end,
  review_state=case when p_decision='approved' then 'current' else review_state end where id=p_id returning * into a;
 insert into agent_ops_review_records(action_id,revision,reviewer_id,decision,basis,basis_hash) values(a.id,a.revision,p_actor,p_decision,basis,fingerprint);
 insert into agent_ops_audit(actor_id,event,entity_id,details) values(p_actor,'action_'||p_decision,p_id::text,jsonb_build_object('kind',a.kind,'revision',a.revision,'basis_hash',fingerprint));
 return to_jsonb(a);
end $$;
-- Preserve the old RPC shape for rejections; approval without a displayed basis
-- token must not bypass the new review protocol.
create or replace function public.mb_agent_review(p_actor uuid,p_id uuid,p_decision text,p_expected_revision integer,p_note text default '') returns jsonb
 language sql security definer set search_path=public,pg_temp as $$
 select mb_agent_review_decide(p_actor,p_id,p_decision,p_expected_revision,null,p_note)
$$;

create function public.mb_agent_review_link(p_actor uuid,p_id uuid,p_related uuid[],p_reason text,p_expected_revision integer,p_predicate jsonb default null) returns jsonb
 language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; peer uuid; ids uuid[]; old_ids uuid[];
begin
 perform pg_advisory_xact_lock(174921,1);
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role='admin') then raise exception 'Administrator access required'; end if;
 if cardinality(p_related)>19 or length(trim(p_reason))<10 then raise exception 'Provide at most 19 related actions and a meaningful reason'; end if;
 select * into a from agent_ops_actions where id=p_id for update;
 if a.id is null or a.status not in ('proposed','approved','stale') or a.revision<>p_expected_revision then raise exception 'This draft changed. Reopen it.'; end if;
 select array_agg(distinct id) into ids from unnest(p_related||array[p_id]) id;
 if (select count(*) from agent_ops_actions where id=any(ids) and status in ('proposed','approved','stale'))<>cardinality(ids) then raise exception 'Choose existing pending actions'; end if;
 select array_agg(case when left_id=p_id then right_id else left_id end) into old_ids from agent_ops_review_links where p_id in(left_id,right_id);
 delete from agent_ops_review_links where p_id in(left_id,right_id);
 foreach peer in array p_related loop
  if peer<>p_id then insert into agent_ops_review_links(left_id,right_id,reason,created_by) values(least(p_id,peer),greatest(p_id,peer),left(p_reason,1000),p_actor) on conflict(left_id,right_id) do update set reason=excluded.reason; end if;
 end loop;
 update agent_ops_review_constraints set enabled=false where p_id=any(action_ids) and enabled;
 if p_predicate is not null then
  if pg_column_size(p_predicate)>12000 then raise exception 'Constraint is too large'; end if;
  insert into agent_ops_review_constraints(label,action_ids,predicate,created_by) values(left(p_reason,160),ids,p_predicate,p_actor);
 end if;
 update agent_ops_actions set review_link_generation=review_link_generation+1 where id=any(ids||coalesce(old_ids,'{}'));
 foreach peer in array ids||coalesce(old_ids,'{}') loop perform mb_agent_review_assess(peer); end loop;
 insert into agent_ops_audit(actor_id,event,entity_id,details) values(p_actor,'review_links_updated',p_id::text,jsonb_build_object('related_ids',p_related,'reason',left(p_reason,1000)));
 return mb_agent_review_assess(p_id);
end $$;

create function public.mb_agent_review_guard(p_id uuid) returns void
 language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; basis jsonb;
begin
 perform pg_advisory_xact_lock(174921,1);
 select * into a from agent_ops_actions where id=p_id;
 if a.id is null or a.status not in ('approved','executing') or (a.status='executing' and coalesce(a.lease_until,clock_timestamp())<=clock_timestamp()) then
  raise exception 'Review approval or execution lease unavailable';
 end if;
 basis:=mb_agent_review_snapshot(a);
 if a.approval_basis is null or a.approval_basis is distinct from basis or not coalesce((basis->>'allowed')::boolean,false)
  or coalesce(a.review_expires_at,clock_timestamp())<=clock_timestamp() then
  raise exception 'Review evidence changed or approval is missing';
 end if;
 if not exists(select 1 from user_profiles where id=a.reviewed_by and role='admin' and is_active)
  or a.approval_reviewer_epoch is distinct from coalesce((select generation from agent_ops_review_epochs where scope='user_profiles:'||a.reviewed_by),0)
 then raise exception 'Reviewer access changed'; end if;
end $$;
create function public.mb_agent_review_reopen(p_actor uuid,p_id uuid,p_expected_revision integer) returns jsonb
 language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions;
begin
 perform pg_advisory_xact_lock(174921,1);
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role='admin') then raise exception 'Administrator access required'; end if;
 select * into a from agent_ops_actions where id=p_id for update;
 if a.status<>'stale' or a.revision<>p_expected_revision then raise exception 'This draft changed or cannot be reopened'; end if;
 update agent_ops_actions set status='proposed',revision=revision+1,approval_basis=null,reviewed_by=null,reviewed_at=null,review_expires_at=null where id=p_id;
 insert into agent_ops_audit(actor_id,event,entity_id) values(p_actor,'review_reopened',p_id::text);
 return mb_agent_review_assess(p_id);
end $$;
create or replace function public.mb_agent_action_claim(p_id uuid) returns jsonb
 language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions;
begin
 perform pg_advisory_xact_lock(174921,1);
 if (select paused from agent_ops_settings where id) then return null; end if;
 perform mb_agent_review_assess(p_id);
 select * into a from agent_ops_actions where id=p_id for update;
 if a.status<>'approved' then return null; end if;
 perform mb_agent_review_guard(p_id);
 update agent_ops_actions set status='executing',lease_token=gen_random_uuid(),lease_until=clock_timestamp()+interval '90 seconds' where id=p_id returning * into a;
 return to_jsonb(a);
end $$;
alter function public.mb_agent_portal_effect(uuid,uuid,jsonb) rename to mb_agent_portal_effect_legacy_v7;
create function public.mb_agent_portal_effect(p_id uuid,p_token uuid,p_payload jsonb) returns jsonb
 language plpgsql security definer set search_path=public,pg_temp as $$
declare receipt jsonb;
begin
 perform pg_advisory_xact_lock(174921,1);
 select result into receipt from agent_ops_effects where action_id=p_id;
 if receipt is not null then return receipt; end if;
 if (select paused from agent_ops_settings where id) then raise exception 'Operations paused'; end if;
 perform mb_agent_review_guard(p_id);
 return mb_agent_portal_effect_legacy_v7(p_id,p_token,p_payload);
end $$;
revoke all on function public.mb_agent_portal_effect_legacy_v7(uuid,uuid,jsonb) from public,anon,authenticated,service_role;

create function public.mb_agent_review_health() returns jsonb language sql security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('version',1,'policy','review-renewal/1','atomic_scope','single PostgreSQL database','external_delivery_atomic',false)
$$;
create function public.mb_agent_review_rebuild(p_actor uuid,p_id uuid,p_expected_revision integer) returns jsonb
 language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; job uuid; peers uuid[]; basis jsonb;
begin
 perform pg_advisory_xact_lock(174921,1);
 if not exists(select 1 from user_profiles where id=p_actor and is_active and role='admin') then raise exception 'Administrator access required'; end if;
 select * into a from agent_ops_actions where id=p_id for update;
 if a.id is null or a.status not in ('proposed','stale') or a.revision<>p_expected_revision then raise exception 'This draft changed. Reopen it.'; end if;
 if a.kind not in ('email','content_publish') then raise exception 'This draft cannot be rebuilt by the model'; end if;
 if a.kind='content_publish' then
  update agent_ops_briefs set status='queued' where id=(a.payload->>'brief_id')::uuid and status in ('queued','drafted');
  if not found then raise exception 'Content brief unavailable for rebuilding'; end if;
 end if;
 select array_agg(case when left_id=p_id then right_id else left_id end) into peers from agent_ops_review_links where p_id in(left_id,right_id);
 delete from agent_ops_review_links where p_id in(left_id,right_id);
 update agent_ops_review_constraints set enabled=false where p_id=any(action_ids);
 update agent_ops_actions set review_link_generation=review_link_generation+1 where id=any(coalesce(peers,'{}'));
 basis:=mb_agent_review_snapshot(a);
 update agent_ops_actions set status='rejected',approval_basis=null,reviewed_by=p_actor,reviewed_at=clock_timestamp(),review_note='Replacement draft requested',review_expires_at=null where id=p_id;
 insert into agent_ops_review_records(action_id,revision,reviewer_id,decision,basis,basis_hash)
 values(a.id,a.revision,p_actor,'rejected',basis,encode(sha256(convert_to(basis::text,'UTF8')),'hex'));
 insert into agent_ops_jobs(agent_id,dedupe_key,priority,max_attempts,checkpoint)
 values(a.agent_id,'review-rebuild:'||a.id||':'||a.revision,a.priority,3,jsonb_build_object('rebuild',jsonb_build_object('action_id',a.id,'revision',a.revision,'brief_id',a.payload->>'brief_id','campaign_id',a.payload->>'campaign_id','contact_id',a.payload->>'contact_id'))) returning id into job;
 insert into agent_ops_audit(actor_id,event,entity_id,details) values(p_actor,'replacement_requested',p_id::text,jsonb_build_object('job_id',job,'previous_links_removed',true));
 return jsonb_build_object('queued',true,'job_id',job);
end $$;
-- Existing approvals are not retroactively certified. They must be reviewed once
-- against an explicitly displayed basis after this migration.
update agent_ops_actions set status='proposed',revision=revision+1,reviewed_by=null,reviewed_at=null,approval_basis=null,
 review_state='unbound' where status='approved';

do $$ declare f record; begin
 for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname like 'mb_agent_review_%' loop
  execute format('revoke all on function %s from public,anon,authenticated,service_role',f.signature);
 end loop;
end $$;
grant execute on function public.mb_agent_review_assess(uuid),public.mb_agent_review_decide(uuid,uuid,text,integer,text,text),
 public.mb_agent_review_link(uuid,uuid,uuid[],text,integer,jsonb),public.mb_agent_review_health(),
 public.mb_agent_review_reopen(uuid,uuid,integer),
 public.mb_agent_review_rebuild(uuid,uuid,integer),
 public.mb_agent_review_guard(uuid),public.mb_agent_review(uuid,uuid,text,integer,text),
 public.mb_agent_action_claim(uuid),public.mb_agent_portal_effect(uuid,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
