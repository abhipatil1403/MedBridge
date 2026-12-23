with routines(signature) as (
 values ('public.mb_followthrough(uuid,jsonb,uuid)'), ('public.mb_device_access(uuid,uuid,text)')
)
select bool_and(has_function_privilege('service_role',signature,'execute')) as worker,
 bool_and(not has_function_privilege('anon',signature,'execute')
 and not has_function_privilege('authenticated',signature,'execute')) as isolated,
 (select count(*) from pg_class where relnamespace='public'::regnamespace
 and relname in ('mb_floors','mb_receipts','mb_devices','mb_settlement_log')
 and relrowsecurity and not has_table_privilege('authenticated',oid,'select,insert,update,delete')
 and not has_table_privilege('anon',oid,'select,insert,update,delete')) as protected_tables
from routines;
