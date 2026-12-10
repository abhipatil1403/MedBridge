-- All remaining action adapters; no email transport is invoked.
insert into agent_ops_contacts(id,name,organization,email,kind,country,permission_reference,outreach_allowed)
values('10000000-0000-4000-8000-000000000001','Synthetic contact','Test NGO','test@example.invalid','ngo','India','TEST-ONLY',true);
insert into agent_ops_campaigns(id,name,goal,audience_kind,status)
values('10000000-0000-4000-8000-000000000002','Synthetic campaign','Test goal','ngo','active');
insert into agent_ops_sources(id,name,kind,url,permission_url,permission_note,terms_reviewed_at)
values('10000000-0000-4000-8000-000000000003','Synthetic source','html','https://example.invalid/research','https://example.invalid/permission','TEST-ONLY',now());
insert into agent_ops_evidence(id,source_id,external_id,title,url,excerpt,content_hash,review_status)
values('10000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000003','synthetic','Test evidence','https://example.invalid/evidence','Synthetic evidence only','test-hash','accepted');
insert into agent_ops_briefs(id,title,audience,instructions,evidence_ids)
values('10000000-0000-4000-8000-000000000005','Test article','Test readers','Synthetic content only',array['10000000-0000-4000-8000-000000000004'::uuid]);
insert into agent_ops_ledger(id,direction,counterparty_id,reference,description,amount_minor,currency,due_at,created_by,evidence_reference)
values('10000000-0000-4000-8000-000000000006','receivable','00000000-0000-4000-8000-000000000002','TEST-INVOICE','Synthetic obligation',100,'USD',now()+interval '1 day','00000000-0000-4000-8000-000000000001','TEST-ONLY');
insert into agent_ops_actions(id,agent_id,dedupe_key,kind,title,payload,quality) values
 ('10000000-0000-4000-8000-000000000007','outreach','test-email','email','Synthetic email','{"contact_id":"10000000-0000-4000-8000-000000000001","campaign_id":"10000000-0000-4000-8000-000000000002","subject":"Test","body":"A synthetic message. No transport is invoked."}','{"pass":true}'),
 ('10000000-0000-4000-8000-000000000008','content','test-article','content_publish','Synthetic article','{"brief_id":"10000000-0000-4000-8000-000000000005","slug":"synthetic-test-only","title":"Test","summary":"Synthetic only","body":"Synthetic article only","evidence_ids":["10000000-0000-4000-8000-000000000004"],"evidence_hashes":{"10000000-0000-4000-8000-000000000004":"test-hash"},"citations":[]}','{"pass":true}'),
 ('10000000-0000-4000-8000-000000000009','finance','test-reminder','portal_notification','Synthetic reminder','{"context":"ledger_due","entity_id":"10000000-0000-4000-8000-000000000006","user_id":"00000000-0000-4000-8000-000000000002","subject":"Test","body":"Synthetic notification only","link":"/account"}','{"pass":true}');
-- Helpers are local to this psql connection.
create function pg_temp.check(p boolean,label text) returns void language plpgsql as $$ begin if p is distinct from true then raise exception 'FAIL: %',label;end if;end $$;
create function pg_temp.approve(i uuid) returns void language plpgsql as $$ declare s jsonb;begin s:=mb_agent_review_assess(i);perform mb_agent_review_decide('00000000-0000-4000-8000-000000000001',i,'approved',(s#>>'{action,revision}')::integer,s->>'basis_hash','Test decision');end $$;
do $$ declare email uuid:='10000000-0000-4000-8000-000000000007'; article uuid:='10000000-0000-4000-8000-000000000008'; reminder uuid:='10000000-0000-4000-8000-000000000009'; s jsonb; job jsonb; admin uuid:='00000000-0000-4000-8000-000000000001';begin
 update agent_ops_briefs set status='drafted';
 s:=mb_agent_review_assess(article);
 perform pg_temp.check((s->>'can_approve')::boolean and not(s->>'regenerate')::boolean,'normal queued-to-drafted lifecycle does not invalidate generated article');
 perform pg_temp.approve(article);perform pg_temp.approve(email);perform pg_temp.approve(reminder);
 update agent_ops_campaigns set priority=priority+1;
 perform pg_temp.check((mb_agent_review_assess(email)->>'approval_current')::boolean,'campaign scheduling priority is irrelevant to email content');
 update agent_ops_contacts set outreach_allowed=false;update agent_ops_contacts set outreach_allowed=true;
 perform pg_temp.check(not(mb_agent_review_assess(email)->>'approval_current')::boolean,'restored outreach permission requires re-review');
 perform pg_temp.approve(email);
 update agent_ops_evidence set review_status='rejected';update agent_ops_evidence set review_status='accepted';
 perform pg_temp.check(not(mb_agent_review_assess(article)->>'approval_current')::boolean,'restored source acceptance requires re-review');
 -- Rebind/rebuild an article through a targeted job, preserving old history.
 s:=mb_agent_review_assess(article);
 job:=mb_agent_review_rebuild(admin,article,(s#>>'{action,revision}')::integer);
 perform pg_temp.check((job->>'queued')::boolean,'replacement is queued');
 perform pg_temp.check((select checkpoint#>>'{rebuild,brief_id}' from agent_ops_jobs where id=(job->>'job_id')::uuid)='10000000-0000-4000-8000-000000000005','replacement job targets only its original brief');
 perform pg_temp.check((select status from agent_ops_actions where id=article)='rejected','old draft cannot execute after replacement request');
 perform pg_temp.check((select status from agent_ops_briefs where id='10000000-0000-4000-8000-000000000005')='queued','brief queued for fresh model generation');
 update agent_ops_ledger set status='paid';
 perform pg_temp.check((mb_agent_review_assess(reminder)->>'blocked')::boolean,'paid obligation blocks reminder');
 perform pg_temp.check((select count(*) from notifications)=0,'blocked notification was never inserted');
end $$;
select 'PASS: outreach, publication, replacement jobs and portal notifications' as result;
