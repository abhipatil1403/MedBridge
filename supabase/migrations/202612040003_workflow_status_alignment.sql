-- Align RPC transitions with the deployed quote_requests check constraint.
-- Replacing this function preserves its existing service-role-only grants.
begin;
do $repair$
declare definition text;
begin
  definition := pg_get_functiondef('public.mb_workflow(text,uuid,jsonb)'::regprocedure);
  definition := replace(definition,
    'update public.quote_requests set status = ''submitted''',
    'update public.quote_requests set status = ''quote_submitted''');
  execute definition;
end
$repair$;

-- An unreleased provider draft is deliberately distinct from a submitted draft.
alter table public.quotes drop constraint if exists quotes_status_check;
alter table public.quotes add constraint quotes_status_check
  check (status in ('provider_draft','draft','sent','accepted','declined','expired'));

-- Retain every deployed sender kind and permit authenticated hospital-desk
-- messages and the application's assistant identifier. No access grants change.
alter table public.case_messages drop constraint if exists case_messages_sender_type_check;
alter table public.case_messages add constraint case_messages_sender_type_check
  check (sender_type in ('patient','family','ai_bot','coordinator','system','doctor','case_manager','ai_assistant'));
commit;
