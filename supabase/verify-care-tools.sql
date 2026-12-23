-- Read-only verification. Expected true, true, 4 and true.
with functions as (
 select unnest(array['public.mb_slot_free(uuid,uuid,timestamp with time zone)','public.mb_offer_openings(uuid)','public.mb_care_tools(uuid,jsonb)']) as signature
), tables as (
 select oid,relrowsecurity from pg_class where relnamespace='public'::regnamespace and relname in ('mb_packages','mb_openings','mb_trip_stops','mb_commissions')
)
select (select bool_and(has_function_privilege('service_role',signature,'execute')) from functions) as worker,
(select bool_and(not has_function_privilege('anon',signature,'execute') and not has_function_privilege('authenticated',signature,'execute')) from functions) as isolated,
(select count(*) from tables where relrowsecurity and not has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE') and not has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE')) as protected_tables,
has_table_privilege('service_role','public.mb_care_records','select') and has_table_privilege('service_role','public.mb_driver_dispatch','select') as dependencies;
