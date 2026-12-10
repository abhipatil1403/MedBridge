-- Synthetic integration checks. The runner destroys this entire local database.
create function pg_temp.check(p boolean,label text) returns void language plpgsql as $$
begin if p is distinct from true then raise exception 'FAIL: %',label; end if; end $$;
insert into user_profiles(id,full_name,role,preferred_language) values
 ('00000000-0000-4000-8000-000000000001','Synthetic administrator','admin','en'),
 ('00000000-0000-4000-8000-000000000002','Synthetic patient','patient','en');
insert into cases(id,patient_id,case_number) values('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','TEST-ONLY');
insert into case_messages(id,case_id,sender_type,message_text) values('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000003','patient','Please help with payment and appointments.');
insert into quotes(case_id,status,is_verified,total_amount_usd) values('00000000-0000-4000-8000-000000000003','sent',true,100);
insert into agent_ops_actions(id,agent_id,dedupe_key,kind,title,payload,quality)
select ('00000000-0000-4000-8000-00000000000'||n)::uuid,'enquiries','test-'||n,'case_reply','Synthetic draft',
 jsonb_build_object('case_id','00000000-0000-4000-8000-000000000003','message_id','00000000-0000-4000-8000-000000000004','language','English','routes',jsonb_build_array(route),'body','Synthetic administrative reply for database testing only.'),'{"pass":true}'::jsonb
from (values(5,'payment'),(6,'care_team'),(7,'appointment')) x(n,route);
create function pg_temp.approve(i uuid) returns void language plpgsql as $$
declare s jsonb; begin s:=mb_agent_review_assess(i); perform mb_agent_review_decide('00000000-0000-4000-8000-000000000001',i,'approved',(s#>>'{action,revision}')::integer,s->>'basis_hash','Test decision');end $$;
do $$ declare a uuid:='00000000-0000-4000-8000-000000000005'; b uuid:='00000000-0000-4000-8000-000000000006'; c uuid:='00000000-0000-4000-8000-000000000007'; admin uuid:='00000000-0000-4000-8000-000000000001'; s jsonb; original jsonb; claimed jsonb; receipt jsonb; denied boolean;
begin
 perform pg_temp.check((mb_agent_review_health()->>'version')::integer=1,'migration health');
 perform pg_temp.approve(a);perform pg_temp.approve(b);perform pg_temp.approve(c);
 update user_profiles set avatar_url='irrelevant' where role='patient';
 perform pg_temp.check((mb_agent_review_assess(a)->>'approval_current')::boolean,'irrelevant avatar preserves review');
 perform mb_agent_review_link(admin,a,array[b],'Payment and coordinator reply share a decision',1,null);
 perform pg_temp.approve(a);perform pg_temp.approve(b);
 update quotes set total_amount_usd=120;
 s:=mb_agent_review_assess(a);perform pg_temp.check((s->>'regenerate')::boolean,'quote change regenerates payment draft');
 s:=mb_agent_review_assess(b);perform pg_temp.check(not(s->>'regenerate')::boolean and not(s->>'approval_current')::boolean,'linked review renewed without computation');
 perform pg_temp.check((mb_agent_review_assess(c)->>'approval_current')::boolean,'independent appointment preserved');
 -- Refresh binds the new computation even when generated wording is identical.
 update agent_ops_actions set payload=payload,revision=revision+1 where id=a;
 perform pg_temp.approve(a);perform pg_temp.approve(b);
 s:=mb_agent_review_assess(b);
 update user_profiles set timezone='Asia/Kolkata' where role='patient';
 denied:=false;
 begin perform mb_agent_review_decide(admin,b,'approved',(s#>>'{action,revision}')::integer,s->>'basis_hash','');exception when raise_exception then denied:=true;end;
 perform pg_temp.check(denied,'stale browser basis rejected');
 perform mb_agent_review_assess(a);perform mb_agent_review_assess(b);perform mb_agent_review_assess(c);
 perform pg_temp.approve(a);perform pg_temp.approve(b);perform pg_temp.approve(c);
 update user_profiles set is_active=false where role='patient';update user_profiles set is_active=true where role='patient';
 perform pg_temp.check(not(mb_agent_review_assess(c)->>'approval_current')::boolean,'reinstatement cannot revive recipient approval');
 perform pg_temp.approve(c);
 update user_profiles set is_active=false where id=admin;update user_profiles set is_active=true where id=admin;
 perform pg_temp.check(not(mb_agent_review_assess(c)->>'approval_current')::boolean,'reinstatement cannot revive reviewer authority');
 perform pg_temp.approve(c);
 update agent_ops_actions set review_expires_at=now()-interval '1 second' where id=c;
 perform pg_temp.check(not(mb_agent_review_assess(c)->>'approval_current')::boolean,'expiry renews review');
 s:=mb_agent_review_assess(c);denied:=false;
 begin perform mb_agent_review(admin,c,'approved',(s#>>'{action,revision}')::integer,'');exception when raise_exception then denied:=true;end;
 perform pg_temp.check(denied,'legacy approval cannot omit displayed basis');
 perform pg_temp.approve(c);claimed:=mb_agent_action_claim(c);
 perform pg_temp.check(claimed->>'status'='executing','current approval can be claimed');
 insert into case_messages(case_id,sender_type,message_text) values('00000000-0000-4000-8000-000000000003','patient','A new question arrived.');
 denied:=false;
 begin perform mb_agent_portal_effect(c,(claimed->>'lease_token')::uuid,claimed->'payload');exception when raise_exception then denied:=true;end;
 perform pg_temp.check(denied and not exists(select from agent_ops_effects where action_id=c),'new message blocks commit after claim');
 -- Remove only that synthetic new message and establish a fresh pending revision.
 delete from case_messages where message_text='A new question arrived.';
 update agent_ops_actions set status='stale' where id=c;
 s:=mb_agent_review_reopen(admin,c,(select revision from agent_ops_actions where id=c));
 perform pg_temp.approve(c);claimed:=mb_agent_action_claim(c);
 receipt:=mb_agent_portal_effect(c,(claimed->>'lease_token')::uuid,claimed->'payload');
 perform pg_temp.check(receipt=mb_agent_portal_effect(c,(claimed->>'lease_token')::uuid,claimed->'payload'),'effect receipt is idempotent');
 perform pg_temp.check((select count(*) from agent_ops_effects where action_id=c)=1,'one effect receipt');
 perform pg_temp.check(not mb_agent_review_predicate('{"op":"not","arg":{"op":"exists","key":"missing"}}','{}'),'negated missing input fails closed');
 perform pg_temp.check(not mb_agent_review_predicate('{"op":"not","arg":{"op":"lte","key":"bad","value":1}}','{"bad":"not a number"}'),'negated malformed numeric input fails closed');
 perform pg_temp.check(mb_agent_review_predicate('{"op":"sum_lte","keys":["a","b"],"limit":50}','{"a":20,"b":25}'),'aggregate condition');
 perform pg_temp.check(not mb_agent_review_predicate('{"op":"sum_lte","keys":["a","b"],"limit":40}','{"a":20,"b":25}'),'aggregate limit blocks');
 perform pg_temp.check(not has_function_privilege('service_role','mb_agent_portal_effect_legacy_v7(uuid,uuid,jsonb)','EXECUTE'),'legacy effect bypass revoked');
 perform pg_temp.check(not has_function_privilege('anon','mb_agent_review_assess(uuid)','EXECUTE'),'browser cannot read evidence RPC');
 perform pg_temp.check(not has_table_privilege('service_role','agent_ops_review_records','UPDATE'),'decision history cannot be overwritten');
 perform pg_temp.check((select count(*) from agent_ops_review_records)>5,'durable review history');
end $$;
select 'PASS: database renewal, commit guard, expiry, authority epochs, history and permissions' as result;
