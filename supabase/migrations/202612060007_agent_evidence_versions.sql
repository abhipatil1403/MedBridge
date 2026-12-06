begin;
create or replace function public.mb_agent_portal_effect(p_id uuid,p_token uuid,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a agent_ops_actions; r jsonb; recipient uuid; c public.cases; e uuid; begin
 select * into a from agent_ops_actions where id=p_id for update;
 select result into r from agent_ops_effects where action_id=p_id;
 if r is not null then return r; end if;
 if a.status<>'executing' or a.lease_token is distinct from p_token or a.lease_until<now() or a.payload<>p_payload then raise exception 'Action lease or reviewed payload changed'; end if;
 if not exists(select 1 from user_profiles where id=a.reviewed_by and is_active and role='admin') then raise exception 'Reviewer access changed'; end if;
 if a.kind='portal_notification' then
  recipient:=(a.payload->>'user_id')::uuid;
  if not exists(select 1 from user_profiles where id=recipient and is_active) then raise exception 'Recipient unavailable'; end if;
  if a.payload->>'context'='consultation_due' and not exists(select 1 from teleconsultations where id=(a.payload->>'entity_id')::uuid and patient_id=recipient and payment_status='unpaid' and workflow_state='awaiting_payment' and payment_due_at>now() and status<>'cancelled') then raise exception 'Payment reminder is no longer relevant'; end if;
  if a.payload->>'context'='ledger_due' and not exists(select 1 from agent_ops_ledger where id=(a.payload->>'entity_id')::uuid and counterparty_id=recipient and direction='receivable' and status='open') then raise exception 'Ledger reminder is no longer relevant'; end if;
  insert into notifications(user_id,title,body,link_url) values(recipient,left(a.payload->>'subject',160),left(a.payload->>'body',3000),a.payload->>'link') returning id into e;
 elsif a.kind='case_reply' then
  select * into c from cases where id=(a.payload->>'case_id')::uuid for update;
  if c.id is null or not exists(select 1 from case_messages where id=(a.payload->>'message_id')::uuid and case_id=c.id and sender_type='patient') then raise exception 'Case context changed'; end if;
  if exists(select 1 from case_messages where case_id=c.id and created_at>(select created_at from case_messages where id=(a.payload->>'message_id')::uuid) and sender_type in ('coordinator','provider','doctor','admin')) then raise exception 'The care team has already replied'; end if;
  insert into case_messages(case_id,sender_id,sender_type,channel,message_text) values(c.id,a.reviewed_by,'coordinator','web_chatbot',a.payload->>'body') returning id into e;
 elsif a.kind='content_publish' then
  if not exists(select 1 from agent_ops_briefs where id=(a.payload->>'brief_id')::uuid and status='drafted') then raise exception 'Content brief changed'; end if;
  if exists(select 1 from jsonb_array_elements_text(a.payload->'evidence_ids') x where not exists(select 1 from agent_ops_evidence where id=x.value::uuid and review_status='accepted' and content_hash=(a.payload->'evidence_hashes'->>x.value))) then raise exception 'Evidence approval changed'; end if;
  insert into agent_ops_publications(action_id,slug,title,summary,body,citations,reviewed_by) values(a.id,a.payload->>'slug',a.payload->>'title',a.payload->>'summary',a.payload->>'body',a.payload->'citations',a.reviewed_by) returning id into e;
  update agent_ops_briefs set status='published' where id=(a.payload->>'brief_id')::uuid;
 else raise exception 'Unsupported portal effect'; end if;
 r:=jsonb_build_object('id',e,'kind',a.kind);
 insert into agent_ops_effects(action_id,kind,result) values(a.id,a.kind,r);
 update agent_ops_actions set status='succeeded',finished_at=now(),result=r,lease_until=null where id=a.id;
 return r;
end $$;
notify pgrst,'reload schema';
commit;
