do $$ declare definition text; begin
 select pg_get_functiondef('public.mb_workspace_action(uuid,text,jsonb)'::regprocedure) into definition;
 definition:=replace(definition, 'if k=''partner_order'' then', 'if k=''partner_order'' then
   if coalesce((p_payload->>''consent'')::boolean,false)<>true then raise exception ''Contact-sharing consent is required''; end if;');
 -- Only create a quote from a complete amount/currency; SQL NULL must not bypass validation.
 definition:=replace(definition,'if nullif(p_payload->''data''->>''amount'','''')::numeric<=0 or length(p_payload->''data''->>''currency'')<>3', 'if coalesce(nullif(p_payload->''data''->>''amount'','''')::numeric,0)<=0 or coalesce(p_payload->''data''->>''currency'','''') !~ ''^[A-Za-z]{3}$''');
 definition:=replace(definition,'if s=''verified'' and (nullif(p_payload->''data''->>''expiresAt'','''')::timestamptz<=now() or p_payload->''data''->>''evidenceUrl'' is null)', 'if s=''verified'' and (coalesce(nullif(p_payload->''data''->>''expiresAt'','''')::timestamptz,''epoch'')<=now() or coalesce(p_payload->''data''->>''evidenceUrl'','''') !~ ''^https://'')');
 execute definition;
end $$;
-- Preserve execution errors and file deletion history in the account's review trail.
alter table public.patient_vault_documents drop constraint if exists patient_vault_documents_owner_id_fkey;
alter table public.patient_vault_documents add constraint patient_vault_documents_owner_id_fkey foreign key(owner_id) references public.user_profiles(id);
