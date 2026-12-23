set role service_role;
do $$
declare p uuid:=gen_random_uuid();other uuid:=gen_random_uuid();owner uuid:=gen_random_uuid();org uuid:=gen_random_uuid();h uuid;worker uuid:=gen_random_uuid();s1 uuid:=gen_random_uuid();s2 uuid:=gen_random_uuid();c uuid:=gen_random_uuid();r jsonb;v jsonb;staff uuid:=gen_random_uuid();
begin
 assert not has_function_privilege('anon','mb_followthrough(uuid,jsonb,uuid)','execute');
 assert not has_function_privilege('anon','mb_device_access(uuid,uuid,text)','execute');
 assert not has_function_privilege('authenticated','mb_device_access(uuid,uuid,text)','execute');
 assert (select count(*) from pg_class where relnamespace='public'::regnamespace
   and relname in ('mb_floors','mb_devices','mb_receipts','mb_settlement_log')
   and relrowsecurity and not has_table_privilege('authenticated',oid,'select,insert,update,delete')
   and not has_table_privilege('anon',oid,'select,insert,update,delete'))=4;
 assert not has_function_privilege('authenticated','mb_followthrough(uuid,jsonb,uuid)','execute');
 select id into h from hospitals where is_active limit 1;
 insert into user_profiles(id,role,affiliated_hospital_id) values(p,'patient',null),(other,'patient',null),(owner,'provider_owner',h),(worker,'local_partner',null),(staff,'admin',null);
 assert mb_device_access(p,s1,'mobile');
 assert mb_device_access(p,s2,'desktop');
 assert not mb_device_access(other,s1,'mobile');
 v:=jsonb_build_object('op','blockDevice','id',(select id from mb_devices where session_key=s2));
 begin perform mb_followthrough(p,v,s2);assert false;exception when raise_exception then null;end;
 assert jsonb_array_length(mb_followthrough(p,v,s1))=1;
 assert not mb_device_access(p,s2,'desktop');
 insert into mb_bed_inventory(hospital,label) values(h,'test bed');
 v:='{"op":"place","positions":{"test bed":1}}';
 assert mb_followthrough(owner,v)->'positions'=v->'positions';
 begin perform mb_followthrough(owner,v);assert false;exception when raise_exception then null;end;
 begin perform mb_followthrough(p,v);assert false;exception when raise_exception then null;end;
 insert into cases values(c,p);
 insert into partner_businesses(id,owner_id,status,service_type,name) values(org,worker,'approved','Transport','Mock');
 insert into workspace_items(id,business_id,owner_id,kind,status,case_id,title) values(c,org,p,'partner_order','completed',c,'Travel');
 v:=jsonb_build_object('op','attest','id',c,'outcome','received');
 begin perform mb_followthrough(other,v);assert false;exception when raise_exception then null;end;
 assert mb_followthrough(p,v)->>'state'='received';
 begin perform mb_followthrough(p,v);assert false;exception when unique_violation then null;end;
 assert mb_followthrough(worker,v||'{"op":"receipt"}')->>'state'='received';
 assert jsonb_array_length(mb_followthrough(p,v||'{"op":"replay"}'))=1;
 assert mb_followthrough(p,v||'{"op":"impact"}')='[]'::jsonb;
 begin perform mb_followthrough(other,v||'{"op":"impact"}');assert false;exception when raise_exception then null;end;
 assert mb_followthrough(p,v||'{"op":"replacements"}')='[]'::jsonb;
 begin perform mb_followthrough(other,v||'{"op":"replay"}');assert false;exception when raise_exception then null;end;
 v:='{"op":"reconcile","balance":1250,"period":"2001-04","delta":-100,"reference":"TEST01"}';
 begin perform mb_followthrough(worker,v);assert false;exception when raise_exception then null;end;
 assert mb_followthrough(staff,v)#>>'{ledger,0,balance}'='1150';
 begin perform mb_followthrough(staff,v);assert false;exception when raise_exception then null;end;
end $$;
reset role;
