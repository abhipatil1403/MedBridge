begin;
do $$
declare a uuid; s uuid; c uuid; target uuid; rejected boolean; review jsonb;
begin
 select id into a from user_profiles where role='admin' and is_active limit 1;
 if a is null then raise exception 'Admin fixture missing'; end if;
 insert into agent_ops_sources(name,kind,url,permission_url,permission_note,terms_reviewed_at,interval_seconds,requests_per_day,config)
 values('Test map source','osm_providers','https://overpass-api.de/api/interpreter','https://www.openstreetmap.org/copyright','Open data with licence and attribution',now(),604800,1,'{"city":"Pune"}') returning id into s;
 c:=mb_agent_provider_stage(s,null,'osm:node:1','{"name":"Sample hospital","kind":"hospital","discovery_city":"Pune","source_url":"https://www.openstreetmap.org/node/1","attribution":"OSM","license":"ODbL"}');
 if mb_agent_provider_stage(s,null,'osm:node:1','{"name":"Changed name"}')<>c then raise exception 'Deduplication failed'; end if;
 if (select record->>'name' from agent_ops_provider_candidates where id=c)<>'Sample hospital' then raise exception 'Snapshot changed'; end if;
 review:='{"name":"Sample hospital","city":"Pune","kind":"hospital","official_url":"https://hospital.example/profile","note":"Official branch identity reviewed"}';
 rejected:=false;begin perform mb_agent_provider_decide(gen_random_uuid(),c,1,'publish',review);exception when others then rejected:=true;end;
 if not rejected then raise exception 'Non-admin published'; end if;
 target:=mb_agent_provider_decide(a,c,1,'publish',review);
 if not exists(select 1 from hospitals where id=target) then raise exception 'Catalogue insert missing'; end if;
 if not exists(select 1 from catalogue_provider_provenance where candidate_id=c) then raise exception 'Provenance missing'; end if;
 rejected:=false;begin perform mb_agent_provider_decide(a,c,1,'publish',review);exception when others then rejected:=true;end;
 if not rejected then raise exception 'Replay published twice'; end if;
 c:=mb_agent_provider_stage(s,null,'osm:node:2','{"name":"Practice","kind":"doctor_practice","source_url":"https://www.openstreetmap.org/node/2"}');
 rejected:=false;begin perform mb_agent_provider_decide(a,c,1,'publish',review||'{"kind":"doctor","name":"Practice","registration_reference":"checked registry","specialty":"Cardiology"}');exception when others then rejected:=true;end;
 if not rejected then raise exception 'Map practice became individual doctor'; end if;
 insert into agent_ops_sources(name,kind,url,permission_url,permission_note,terms_reviewed_at,interval_seconds,requests_per_day,config)
 values('Official doctor profile','official_providers','https://official.example/doctor','https://official.example/terms','Permission reviewed for structured profile data',now(),604800,2,'{"city":"Pune"}') returning id into s;
 c:=mb_agent_provider_stage(s,null,'official:doctor','{"name":"Test clinician","kind":"doctor","discovery_city":"Pune","source_url":"https://official.example/doctor"}');
 target:=mb_agent_provider_decide(a,c,1,'publish','{"name":"Test clinician","city":"Pune","kind":"doctor","official_url":"https://official.example/doctor","specialty":"Cardiology","registration_reference":"https://registry.example/record/1","note":"Reviewed identity and registration source","service_claims":[{"name":"Cardiology consultation","url":"https://official.example/services"}]}');
 if not exists(select 1 from doctors where id=target and specialty='Cardiology') then raise exception 'Reviewed doctor not published'; end if;
 if (select jsonb_array_length(service_claims) from catalogue_provider_provenance where candidate_id=c)<>1 then raise exception 'Service provenance lost'; end if;
 if has_function_privilege('authenticated','mb_agent_provider_decide(uuid,uuid,integer,text,jsonb)','execute') then raise exception 'Browser promotion exposed'; end if;
 if jsonb_array_length(mb_agent_provider_coverage())<1 then raise exception 'Coverage absent'; end if;
end $$;
rollback;
