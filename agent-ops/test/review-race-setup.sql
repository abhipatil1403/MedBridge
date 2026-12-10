insert into cases(id,patient_id,case_number) values('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000002','RACE-ONLY');
insert into case_messages(id,case_id,sender_type,message_text) values('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000010','patient','Payment question for a synthetic concurrency test.');
insert into quotes(case_id,status,is_verified,total_amount_usd) values('00000000-0000-4000-8000-000000000010','sent',true,100);
insert into agent_ops_actions(id,agent_id,dedupe_key,kind,title,payload,quality) values
 ('00000000-0000-4000-8000-000000000012','enquiries','race-only','case_reply','Race test',
 '{"case_id":"00000000-0000-4000-8000-000000000010","message_id":"00000000-0000-4000-8000-000000000011","language":"English","routes":["payment"],"body":"Synthetic administrative reply for concurrency testing only."}','{"pass":true}');
do $$ declare s jsonb; begin
 s:=mb_agent_review_assess('00000000-0000-4000-8000-000000000012');
 perform mb_agent_review_decide('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000012','approved',(s#>>'{action,revision}')::integer,s->>'basis_hash','Race test');
 perform mb_agent_action_claim('00000000-0000-4000-8000-000000000012');
end $$;
