-- Read-only post-migration verification
select to_regprocedure('public.mb_coordinate(uuid,jsonb)') as coordination,
       has_function_privilege('service_role','public.mb_coordinate(uuid,jsonb)','execute') as worker,
       not has_function_privilege('anon','public.mb_coordinate(uuid,jsonb)','execute')
       and not has_function_privilege('authenticated','public.mb_coordinate(uuid,jsonb)','execute') as isolated,
       (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity
        and relname in ('mb_moves','mb_adjustments','mb_passes','mb_points','mb_plans')) as protected_tables,
       (select count(*) from mb_points) as map_pins;
select h.name,h.city,p.lat,p.lon,p.evidence,p.reviewed_at
from public.mb_points p join public.hospitals h on h.id=p.hospital_id order by h.city,h.name;
