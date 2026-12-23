set role service_role;
do $$
declare a uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); org uuid:=gen_random_uuid(); h uuid; c uuid:=gen_random_uuid(); v jsonb; r jsonb;
begin
 assert not has_function_privilege('authenticated','mb_workspace(uuid,jsonb)','execute');
 select id into h from hospitals where is_active limit 1;
 insert into user_profiles(id,role,affiliated_hospital_id) values(a,'patient',null),(other,'patient',null),(org,'provider_owner',h);
 insert into cases values(c,a);
 insert into quotes(case_id,hospital_id,status,is_verified) values(c,h,'accepted',true);
 v:=jsonb_build_object('op','travel','id',c,'value','{"visa":"2030-01-01"}'::jsonb);
 r:=mb_workspace(a,v);
 assert r#>>'{value,visa}'='2030-01-01';
 begin perform mb_workspace(other,v);assert false;exception when raise_exception then null;end;
 begin perform mb_workspace(a,v);assert false;exception when raise_exception then null;end;
 assert mb_workspace(a,v||jsonb_build_object('value',null,'version',r->>'version'))='{}'::jsonb;
 assert mb_workspace(org,'{"op":"template","value":{"days":"4"}}')#>>'{value,days}'='4';
 v:=jsonb_build_object('op','handover','hospital',h,'id',c,'value','["transport"]'::jsonb);
 r:=mb_workspace(org,v);
 begin perform mb_workspace(other,v);assert false;exception when raise_exception then null;end;
 assert mb_workspace(a,v||jsonb_build_object('version',r->>'version','value',true))->>'ack' is not null;
 update quotes set is_verified=false where case_id=c;
 begin perform mb_workspace(org,v-'value');assert false;exception when raise_exception then null;end;
 begin perform mb_workspace(a,'{"op":"insights"}');assert false;exception when raise_exception then null;end;
 assert mb_workspace((select id from user_profiles where role='admin' and is_active limit 1),'{"op":"insights"}')?'stages';
 assert mb_offer_openings()>=0;
 -- The first 80 enrollees are blocked. A separate doctor's queue must progress next tick.
 declare d1 uuid:=gen_random_uuid();d2 uuid:=gen_random_uuid();st timestamptz:=now()+interval '4 days';u uuid;
 begin
 insert into doctors values(d1,true,null,'OK','Verified'),(d2,true,null,'OK','Verified');
 insert into user_profiles(id,role,affiliated_doctor_id) values(gen_random_uuid(),'doctor',d1),(gen_random_uuid(),'doctor',d2);
 insert into doctor_availability values(d1,st,st+interval '30 minutes','available'),(d1,st,st+interval '30 minutes','blocked'),(d2,st,st+interval '30 minutes','available');
 for i in 1..80 loop
 u:=gen_random_uuid();
 insert into user_profiles(id,role) values(u,'patient');
 insert into mb_openings(patient,doctor,joined) values(u,d1,now()-interval '1 day');
 end loop;
 insert into mb_openings(patient,doctor) values(a,d2);
 perform mb_offer_openings();
 assert exists(select from mb_openings where doctor=d2 and state='waiting');
 perform mb_offer_openings();
 assert exists(select from mb_openings where doctor=d2 and state='offered');
 end;
end $$;
reset role;
