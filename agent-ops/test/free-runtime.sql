begin;
update agent_ops_settings set paused=false where id;
do $$
declare t uuid; r agent_ops_free_runtime; item jsonb; content_job uuid := gen_random_uuid(); finance_job uuid := gen_random_uuid();
begin
 if has_function_privilege('anon','public.mb_agent_free_begin()','execute') or
    has_function_privilege('authenticated','public.mb_agent_free_claim(text)','execute') then raise exception 'Free runtime RPC exposed'; end if;
 if has_table_privilege('authenticated','public.agent_ops_free_runtime','select') then raise exception 'Budget table exposed'; end if;
 t:=mb_agent_free_begin(); if t is null then raise exception 'Initial reservation failed'; end if;
 if mb_agent_free_begin() is not null then raise exception 'Concurrent duplicate accepted'; end if;
 if mb_agent_free_finish(gen_random_uuid(),0,0) then raise exception 'Wrong lease released reservation'; end if;
 if not mb_agent_free_finish(t,1000,100) then raise exception 'Reservation did not settle'; end if;
 select * into r from agent_ops_free_runtime where id;
 if r.reserved_ms<>1000 or r.cpu_ms<>100 or r.runs<>1 then raise exception 'Reservation accounting incorrect'; end if;
 if mb_agent_free_begin() is not null then raise exception 'Same-slot duplicate accepted'; end if;
 update agent_ops_free_runtime set last_slot=null,reserved_ms=2160000 where id;
 if mb_agent_free_begin() is not null then raise exception 'Wall budget exceeded'; end if;
 update agent_ops_free_runtime set reserved_ms=0,cpu_ms=120000 where id;
 if mb_agent_free_begin() is not null then raise exception 'CPU budget exceeded'; end if;
 update agent_ops_free_runtime set day=day-1 where id;
 t:=mb_agent_free_begin(); if t is null then raise exception 'UTC daily rollover failed'; end if;
 perform mb_agent_free_finish(t,1,1);
 update agent_ops_free_runtime set last_slot=null where id;
 update agent_ops_settings set paused=true where id;
 if mb_agent_free_begin() is not null then raise exception 'Paused system acquired quota'; end if;
 update agent_ops_settings set paused=false where id;
 -- Existing fixtures cannot influence eligible queue selection.
 update agent_ops_jobs set available_at=now()+interval '1 day' where status='queued';
 update agent_ops_agents set enabled=(id in ('finance','content'));
 insert into agent_ops_jobs(id,agent_id,dedupe_key,priority,status,started_at) values
   (gen_random_uuid(),'finance','free-test-completed',100,'succeeded',now());
 insert into agent_ops_jobs(id,agent_id,dedupe_key,priority) values
   (finance_job,'finance','free-test-finance',100),(content_job,'content','free-test-content',1);
 item:=mb_agent_free_claim('free-test');
 if item->>'agent_id'<>'content' then raise exception 'Low-priority agent starved'; end if;
 if not mb_agent_free_yield((item->>'id')::uuid,(item->>'lease_token')::uuid,'{"saved":true}') then raise exception 'Yield failed'; end if;
 if (select attempts from agent_ops_jobs where id=content_job)<>0 or
    not (select checkpoint->>'saved'='true' from agent_ops_jobs where id=content_job) then raise exception 'Yield lost progress or retry'; end if;
 if mb_agent_free_yield(content_job,gen_random_uuid(),'{}') then raise exception 'Wrong owner yielded a job'; end if;
 perform mb_agent_free_prune();
end $$;
rollback;
