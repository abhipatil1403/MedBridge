-- Run against the migrated database. All test publications stay inside this rolled-back transaction.
begin;
do $$
declare actor uuid:=gen_random_uuid(); source uuid; evidence uuid; brief uuid; a uuid; stale uuid; token uuid; receipt jsonb; replay jsonb; blocked boolean:=false; payload jsonb;
begin
 insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) values(actor,'agent-sql-'||actor||'@example.invalid','{"full_name":"AGENT-SQL-QA"}','{"provider":"email","providers":["email"]}',now(),now());
 update public.user_profiles set role='admin',is_active=true where id=actor;
 insert into public.agent_ops_sources(name,kind,url,permission_url,permission_note,terms_reviewed_at,enabled,requests_per_day)
 values('AGENT-SQL-QA','world_bank','https://api.worldbank.org/v2/','https://data.worldbank.org','Synthetic transaction fixture only',now(),false,1) returning id into source;
 insert into public.agent_ops_evidence(source_id,external_id,title,url,excerpt,content_hash,review_status) values(source,'qa','Synthetic source','https://data.worldbank.org','Synthetic source evidence, not a real medical claim','hash-current','accepted') returning id into evidence;
 insert into public.agent_ops_briefs(title,audience,instructions,evidence_ids,status) values('Synthetic brief','QA only','Synthetic transaction verification only',array[evidence],'drafted') returning id into brief;
 payload:=jsonb_build_object('brief_id',brief,'slug','qa-'||brief,'title','Synthetic draft','summary','Synthetic transaction test','body','Synthetic transaction verification only; no medical advice or public publication intended.','evidence_ids',jsonb_build_array(evidence),'evidence_hashes',jsonb_build_object(evidence::text,'hash-current'),'citations',jsonb_build_array(jsonb_build_object('id',evidence,'url','https://data.worldbank.org','title','Synthetic source')));
 insert into public.agent_ops_actions(agent_id,dedupe_key,kind,title,payload,quality,status,reviewed_by) values('content','qa-pub:'||brief,'content_publish','Synthetic action',payload,'{"pass":true}','approved',actor) returning id into a;
 token:=(public.mb_agent_action_claim(a)->>'lease_token')::uuid;
 receipt:=public.mb_agent_portal_effect(a,token,payload);
 replay:=public.mb_agent_portal_effect(a,gen_random_uuid(),'{}');
 if receipt<>replay or (select count(*) from public.agent_ops_publications where action_id=a)<>1 then raise exception 'Publication idempotency failed'; end if;
 update public.agent_ops_briefs set status='drafted' where id=brief;
 payload:=jsonb_set(payload,'{evidence_hashes}',jsonb_build_object(evidence::text,'hash-old'));
 insert into public.agent_ops_actions(agent_id,dedupe_key,kind,title,payload,quality,status,reviewed_by) values('content','qa-stale:'||brief,'content_publish','Stale source action',payload,'{"pass":true}','approved',actor) returning id into stale;
 token:=(public.mb_agent_action_claim(stale)->>'lease_token')::uuid;
 begin perform public.mb_agent_portal_effect(stale,token,payload); exception when others then if sqlerrm='Evidence approval changed' then blocked:=true; else raise; end if; end;
 if not blocked then raise exception 'Changed source evidence was not blocked'; end if;
 raise notice 'Publication receipt replay and source-version checks passed; transaction will roll back.';
end $$;
rollback;
