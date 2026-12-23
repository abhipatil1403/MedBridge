-- Expect worker, isolated and rotating true plus protected_tables = 2.
select has_function_privilege('service_role','public.mb_workspace(uuid,jsonb)','execute') as worker,
 not has_function_privilege('authenticated','public.mb_workspace(uuid,jsonb)','execute') and
 not has_function_privilege('anon','public.mb_workspace(uuid,jsonb)','execute') as isolated,
 to_regclass('public.mb_waiting_rotation') is not null and
 has_function_privilege('service_role','public.mb_offer_openings(uuid)','execute') and
 not has_function_privilege('authenticated','public.mb_offer_openings(uuid)','execute') as rotating,
 (select count(*) from pg_class where relnamespace='public'::regnamespace
 and relname in ('mb_workspace_notes','mb_discharge') and relrowsecurity
 and not has_table_privilege('authenticated',oid,'select,insert,update,delete')
 and not has_table_privilege('anon',oid,'select,insert,update,delete')) as protected_tables;
