import { execFileSync } from "node:child_process";
import { mkdtempSync,readFileSync,writeFileSync,rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";

const dir=mkdtempSync(join(tmpdir(),"partner-check-"));
const db=join(dir,"data"), pass=join(dir,"pw");
const port=String(52000+Math.floor(Math.random()*9000));
const env={...process.env,PGPASSWORD:randomUUID()};
const run=(cmd,...args)=>{console.log(cmd);execFileSync(cmd,args,{env,timeout:90000,stdio:["ignore","ignore","inherit"]});};
let started=false;
try {
 writeFileSync(pass,env.PGPASSWORD);
 run("initdb","-D",db,"-E","UTF8","-U","postgres","-A","scram-sha-256","--pwfile="+pass);
 run("pg_ctl","-D",db,"-l",join(dir,"postgres.log"),"-o","-h 127.0.0.1 -p "+port,"-w","start");
 started=true;
 const sql=(...args)=>run("psql","-X","-P","pager=off","-h","127.0.0.1","-p",port,"-U","postgres","-d","postgres","-v","ON_ERROR_STOP=1",...args);
 sql("-c",`
 create role anon; create role authenticated; create role service_role;
 create table user_profiles(id uuid primary key,role text,is_active boolean default true,affiliated_hospital_id uuid);
 create table hospitals(id uuid primary key,city text,is_active boolean,deleted_at timestamptz,retrieved_at timestamptz);
 create table doctors(primary_hospital_id uuid,id uuid primary key default gen_random_uuid(),full_name text default 'Example',is_active boolean default true,deleted_at timestamptz,teleconsult_fee_usd numeric default 100);
 alter table hospitals add column name text default 'Hospital';
 create table agent_ops_jobs(agent_id text,status text,created_at timestamptz,error_code text,summary jsonb);
 alter table user_profiles add column full_name text default 'Test', add column phone text default '123',add column email text default 'test@example.com',add column country text default 'India',add column affiliated_doctor_id uuid;
 create schema auth; create table auth.users(id uuid);
 create table cases(id uuid primary key,case_number text default 'Test',patient_id uuid,shortlisted_hospital_ids uuid[],assigned_coordinator_id uuid,assigned_case_manager_id uuid);
 create table logistics_tasks(id uuid primary key,case_id uuid,partner_id uuid,status text,task_type text,scheduled_at timestamptz);
 create table quotes(case_id uuid,hospital_id uuid,status text,is_verified boolean,id uuid primary key default gen_random_uuid(),total_amount_usd numeric default 100);
 create table teleconsultations(id uuid primary key, doctor_id uuid, patient_id uuid,hospital_id uuid,case_id uuid,status text,schedule_version int,fee_usd numeric default 100,starts_at timestamptz default now(),payment_status text default 'paid');
 create table partner_applications(id uuid primary key default gen_random_uuid(),applicant_user_id uuid,applicant_name text,organization_name text,email text,phone text,city text,country text,partner_type text,services text,consent_at timestamptz,status text default 'pending');
 create table notifications(user_id uuid,title text,body text,link_url text);`);
 // Load the actual application, approval, booking and quote functions with minimal supporting tables.
 const part=(name,first,last)=>{
   const source=readFileSync("supabase/migrations/"+name+".sql","utf8");
   const start=source.indexOf(first),end=source.indexOf(last,start);
   if(start<0||end<0) throw Error("Migration fragment unavailable");
   return source.slice(start,end);
 };
 const partners="202612060002_regional_vault_partners", workspace="202612070001_readiness_workflows";
 for(const chunk of [
   part(partners,"create table if not exists public.partner_businesses","do $$ declare t text"),
   part(partners,"create or replace function public.mb_partner_apply","notify pgrst"),
   part(workspace,"create table if not exists public.caregiver_grants","create table if not exists public.clinical_intakes"),
   part(workspace,"create table if not exists public.workspace_items","create table if not exists public.doctor_availability"),
   part(workspace,"create or replace function public.mb_workspace_readable","create or replace function public.mb_whatsapp_receive"),
   part("202612070008_service_and_retention_guards","do $$","-- Preserve execution errors")
 ]) {
   writeFileSync(join(dir,"fixture.sql"),chunk);
   sql("-f",join(dir,"fixture.sql"));
 }
 sql("-f","supabase/migrations/202612210001_partner_schedule.sql");
 sql("-f","supabase/migrations/202612220001_journey.sql");
 sql("-f","supabase/migrations/202612230001_service_desk.sql");
 sql("-f","supabase/migrations/202612240001_follow_through.sql");
 sql("-c","alter table agent_ops_jobs add column id uuid;create table agent_ops_run_outputs(job_id uuid);");
 sql("-f","supabase/migrations/202612240002_inventory_reports.sql");
 sql("-f","supabase/migrations/202612250001_operations.sql");
 const dispatchCheck=readFileSync("supabase/verify-free-operations.sql","utf8").split("select state,count(*) shifts")[0];
 sql("-c",dispatchCheck);
 sql("-f","supabase/migrations/202612260001_driver.sql");
 sql("-c",dispatchCheck);
 sql("-f","supabase/migrations/202612270001_driver_ledger.sql");
 sql("-f","supabase/migrations/202612280001_capacity.sql");
 sql("-f","supabase/migrations/202612290001_care_records.sql");
 sql("-f","supabase/migrations/202612300001_extensions.sql");
 sql("-c",dispatchCheck);
 sql("-c",`do $$
 declare partner uuid:=gen_random_uuid(); patient uuid:=gen_random_uuid(); admin uuid:=gen_random_uuid();
 provider uuid:=gen_random_uuid(); h uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); w uuid:=gen_random_uuid();
 other uuid:=gen_random_uuid(); label text; payload jsonb; resource uuid; slot uuid; cmd jsonb; listing uuid; cid uuid:=gen_random_uuid(); prior uuid; step text; doc uuid:=gen_random_uuid(); staff uuid:=gen_random_uuid(); visit uuid:=gen_random_uuid(); item uuid;
 begin
 insert into hospitals values(h);
 insert into user_profiles(id,role,is_active,affiliated_hospital_id) values(partner,'local_partner',true,null),(patient,'patient',true,null),(other,'patient',true,null),(admin,'admin',true,null),(provider,'provider_owner',true,h);
 insert into user_profiles(id,role,affiliated_doctor_id) values(doc,'doctor',doc),(staff,'local_partner',null);
 insert into auth.users select id from user_profiles;
 insert into cases(id,patient_id) values(cid,patient);
 insert into mb_push(endpoint,owner_id,keys) values('fixture',patient,'{}');
 insert into mb_push_choices values(patient,array['billing']);
 insert into notifications(user_id,title) values(patient,'Statement updated');
 if exists(select 1 from mb_push where pending is not null) then raise exception 'muted push';end if;
 insert into notifications(user_id,title) values(patient,'Attendance updated');
 if not exists(select 1 from mb_push where pending is not null) then raise exception 'allowed push';end if;
 delete from mb_push where endpoint='fixture';
 for i in 1..55 loop insert into mb_push_log(owner_id,outcome) values(patient,'accepted');end loop;
 if (select count(*) from mb_push_log where owner_id=patient)<>50 then raise exception 'history bound';end if;
 insert into quotes values(cid,h,'accepted',true);
 payload:=jsonb_build_object('scope','billing','source',(select id from quotes where case_id=cid),'day',(now() at time zone 'Asia/Kolkata')::date,'detail','P1','amount','80','action','payment');
 begin perform mb_record(patient,payload);raise exception 'patient entered payment';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 begin perform mb_record(other,payload||'{"action":"list"}');raise exception 'wrong patient';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 perform mb_record(provider,payload);
 begin perform mb_record(provider,payload||'{"detail":"P2"}');raise exception 'overpayment';exception when raise_exception then if sqlerrm<>'Entry exceeds available balance' then raise;end if;end;
 perform mb_record(provider,payload||'{"action":"refund","amount":"10.25","detail":"R1"}');
 begin perform mb_record(provider,payload||'{"action":"refund","detail":"R2"}');raise exception 'overrefund';exception when raise_exception then if sqlerrm<>'Entry exceeds available balance' then raise;end if;end;
 perform mb_record(provider,payload||'{"action":"instalment","detail":"I1"}');
 if jsonb_array_length(mb_record(patient,payload||'{"action":"list"}')->'rows')<>3 then raise exception 'wrong billing history';end if;
 cmd:=jsonb_build_object('caseId',cid,'hospital',h,'note','Example','when',now()+interval '1 day');
 begin perform mb_journey_event(other,cmd||'{"kind":"request"}'); raise exception 'wrong patient admitted';
 exception when others then if sqlerrm<>'Case unavailable' then raise; end if; end;
 prior:=mb_journey_event(patient,cmd||'{"kind":"request"}');
 begin perform mb_journey_event(provider,cmd||jsonb_build_object('kind','discharge','previous',prior)); raise exception 'skipped admission';
 exception when others then if sqlerrm<>'Invalid hospital transition' then raise; end if; end;
 foreach step in array array['scheduled','admitted','treatment','discharge','follow_up','reviewed'] loop
   prior:=mb_journey_event(provider,cmd||jsonb_build_object('kind',step,'previous',prior));
   if step='scheduled' then
     declare booking jsonb:=jsonb_build_object('op','book','unit','OT 1','case_id',cid,'team','A','start',now()+interval '2 days','end',now()+interval '2 days 2 hours');
     begin
       begin perform mb_capacity(patient,booking); raise exception 'patient booked';
       exception when others then if sqlerrm<>'Access denied' then raise;end if;end;
       perform mb_capacity(provider,booking);
       if jsonb_array_length(mb_capacity(patient,jsonb_build_object('op','mine','case_id',cid)))<>1 or
          jsonb_array_length(mb_capacity(other,jsonb_build_object('op','mine','case_id',cid)))<>0 then raise exception 'schedule visibility';end if;
       begin perform mb_capacity(provider,booking||'{"op":"maintenance"}');raise exception 'double booked';
       exception when others then if sqlerrm<>'Room, team or case already booked' then raise;end if;end;
       perform mb_capacity(provider,'{"op":"register","unit":"B1"}');
       perform mb_capacity(provider,'{"op":"block","unit":"b1"}');
       begin perform mb_work_write(provider,jsonb_build_object('kind','bed','source',cid,'label','B1','note','Ward 2'));raise exception 'maintenance bypass';
       exception when others then if sqlerrm<>'Bed unavailable' then raise;end if;end;
       perform mb_capacity(provider,'{"op":"restore","unit":"B1"}');
     end;
   end if;
   if step='discharge' and exists(select 1 from mb_theatre_slots where case_id=cid and cancelled_at is null) then raise exception 'future slot retained';end if;
   if step='admitted' then perform mb_work_write(provider,jsonb_build_object('kind','bed','source',cid,'label','B1','note','Ward 2'));end if;
   if step='discharge' and exists(select 1 from mb_work where kind='bed' and state='active') then raise exception 'bed retained';end if;
 end loop;
 perform mb_journey_event(patient,cmd||'{"kind":"expense","actual":"100.25","estimated":"102","currency":"USD"}');
 if exists(select 1 from journey_events where kind='expense' and hospital_id is not null) then raise exception 'expense shared'; end if;
 insert into teleconsultations(id,patient_id,doctor_id,hospital_id,status) values(visit,patient,doc,h,'completed');
 cmd:=jsonb_build_object('category','exercise','source',visit,'details',jsonb_build_object('Exercise','Fixture','Instructions','Fixture','Frequency','Fixture','Review date',current_date+7));
 begin perform mb_care_write(other,cmd); raise exception 'wrong user';
 exception when others then if sqlerrm<>'Consultation unavailable' then raise; end if; end;
 item:=mb_care_write(doc,cmd);
 perform mb_care_write(patient,jsonb_build_object('category','progress','source',item,'details','{"Status":"Done","Progress note":"Test"}'::jsonb));
 perform mb_care_write(patient,jsonb_build_object('category','review','source',visit,'details','{"Doctor rating":"4","Hospital rating":"5"}'::jsonb));
 perform mb_care_write(patient,jsonb_build_object('category','visa','source',cid,'details','{"Reference":"Example","Status":"Preparing","Due date":"2027-03-20","Next step":"Check"}'::jsonb));
 perform mb_care_write(patient,jsonb_build_object('category','claim','source',cid,'details',jsonb_build_object('Reference','Due','Status','Preparing','Insurer','Demo','Due date',current_date,'Next step','Review')));
 perform mb_remind_desk(); perform mb_remind_desk();
 if (select count(*) from notifications where title='Review due')<>1 then raise exception 'desk reminder';end if;
 insert into logistics_tasks values(visit,cid,partner,'en_route','airport_pickup');
 perform mb_care_write(partner,jsonb_build_object('category','position','source',visit,'details','{"Latitude":"12","Longitude":"79"}'::jsonb));
 cmd:=jsonb_build_object('source',visit,'kind','pickup confirmation','receiver',partner,'action','create','body','At the gate','due',current_date);
 begin perform mb_request(other,cmd);raise exception 'wrong traveller';exception when others then if sqlerrm<>'Invalid assignment or missing consent' then raise; end if;end;
 prior:=mb_request(patient,cmd);
 perform mb_remind_tasks();perform mb_remind_tasks();
 if (select count(*) from notifications where title='Tasks due')<>1 then raise exception 'reminder dedup'; end if;
 cmd:=jsonb_build_object('action','answer','id',prior,'body','Arrived');
 begin perform mb_request(other,cmd);raise exception 'wrong respondent';exception when others then if sqlerrm<>'Action unavailable' then raise; end if;end;
 perform mb_request(partner,cmd);
 perform mb_request(patient,jsonb_build_object('id',prior,'action','close'));
 update logistics_tasks set status='completed' where id=visit;
 if exists(select 1 from care_entries where category='position') then raise exception 'position retained'; end if;
 if exists(select 1 from mb_inbox where viewer=partner and id=prior) then raise exception 'trip visibility'; end if;
 prior:=mb_request(patient,jsonb_build_object('action','create','source',visit,'kind','public review','body','Example','consent','yes'));
 perform mb_request(admin,jsonb_build_object('action','publish','id',prior));
 perform mb_request(patient,jsonb_build_object('action','withdraw','id',prior));
 if exists(select 1 from mb_requests where state='published') then raise exception 'withdrawal failed';end if;
 prior:=mb_request(doc,jsonb_build_object('action','create','source',visit,'receiver',patient,'kind','rehabilitation plan','body','Exercise'));
 perform mb_request(patient,jsonb_build_object('id',prior,'action','answer','body','Completed'));
 if (select count(*) from mb_request_log where request_id=prior)<>2 then raise exception 'audit';end if;
 item:=mb_work_write(doc,jsonb_build_object('kind','programme','source',visit,'label','Test','note','Demo','due',current_date+7));
 payload:=jsonb_build_object('scope','rehab','source',item,'day',(now() at time zone 'Asia/Kolkata')::date,'action','attended','detail','Session');
 perform mb_record(doc,payload);
 begin perform mb_record(doc,payload);raise exception 'duplicate attendance';exception when unique_violation then null;end;
 if jsonb_array_length(mb_record(patient,payload||'{"action":"list"}')->'rows')<>1 then raise exception 'missing attendance';end if;
 begin perform mb_record(patient,payload);raise exception 'self attendance';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 insert into doctors(id) values(doc);
 update teleconsultations set case_id=cid where id=visit;
 insert into caregiver_grants(patient_id,caregiver_id,case_id,scope,expires_at) values(patient,other,cid,'progress',now()+interval '1 day') returning id into resource;
 payload:=jsonb_build_object('id',resource,'op','assess','programme',item,'note','Test entry','pain','5','mobility','4');
 begin perform mb_extension(other,payload);raise exception 'not consented';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 if jsonb_array_length(mb_extension(patient,'{"op":"choices","task":"assessment"}'))<>1 then raise exception 'programme selector';end if;
 begin perform mb_extension(patient,'{"op":"choices","task":"invoice"}');raise exception 'invoice leak';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 perform mb_extension(patient,payload||'{"op":"allow"}');
 perform mb_extension(other,payload);
 if not exists(select 1 from mb_work where assisted_by=other and source=item) then raise exception 'missing attribution';end if;
 update caregiver_grants set revoked_at=now() where id=resource;
 begin perform mb_extension(other,payload);raise exception 'revoked entry';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 if jsonb_array_length(mb_extension(patient,payload||'{"op":"consent"}')->'history')<>3 then raise exception 'history';end if;
 update mb_work set due=current_date-1 where assisted_by=other;
 payload:=jsonb_build_object('id',visit,'op','report','amount','75','reference','ABC123');
 begin perform mb_extension(doc,payload);raise exception 'self payment';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 perform mb_extension(admin,payload);
 perform mb_extension(doc,payload||'{"op":"confirmed"}');
 if mb_extension(doc,'{"op":"statement"}')->0->>'state' is distinct from 'confirmed' then raise exception 'statement';end if;
 begin perform mb_extension(other,'{"op":"providers"}');raise exception 'provider leak';exception when raise_exception then if sqlerrm<>'Access denied' then raise;end if;end;
 update hospitals set is_active=true where id=h;
 perform mb_extension(admin,jsonb_build_object('id',h,'op','accreditation','date',current_date+1,'reference','Test accreditation'));
 perform mb_extension(admin,jsonb_build_object('id',h,'op','closure','reference','Closed for test'));
 if exists(select 1 from hospitals where id=h and is_active) then raise exception 'closure not applied';end if;
 update hospitals set is_active=true where id=h;
 perform mb_extension(admin,jsonb_build_object('id',doc,'op','fee','date',current_date-1,'reference','Test fee'));
 if jsonb_array_length(mb_extension(admin,'{"op":"providers"}'))<2 then raise exception 'provider reviews';end if;
 payload:=jsonb_build_object('kind','assessment','source',item,'label','3/7','note','Demo');
 begin perform mb_work_write(other,payload); raise exception 'other assessment';exception when others then if sqlerrm<>'Check daily scores' then raise;end if;end;
 perform mb_work_write(patient,payload);
 begin perform mb_work_write(patient,payload);raise exception 'duplicate daily';exception when unique_violation then null;end;
 perform mb_work_write(doc,jsonb_build_object('kind','complete','source',item));
 item:=mb_work_write(doc,jsonb_build_object('kind','guide','label','Test','note','Demo'));
 begin perform mb_work_write(doc,jsonb_build_object('source',item,'kind','approve'));raise exception 'self approval';exception when others then if sqlerrm<>'Action unavailable' then raise;end if;end;
 raise notice 'Journey and clinical lifecycle passed';
 begin perform mb_partner_apply(admin,'{}'); raise exception 'admin applied';
 exception when others then if sqlerrm<>'Use your dedicated partner account to apply' then raise; end if; end;
 b:=(mb_partner_apply(partner,'{"name":"Example","city":"Pune","category":"Transport","description":"Local patient transport"}')->>'id')::uuid;
 update partner_applications set status='approved' where applicant_user_id=partner;
 if not exists(select 1 from partner_businesses where id=b and status='approved') then raise exception 'approval failed'; end if;
 item:=mb_work_write(partner,jsonb_build_object('kind','vehicle','label','TEST','note','Demo','due',current_date+30));
 perform mb_work_write(admin,jsonb_build_object('kind','approve','source',item));
 update logistics_tasks set status='en_route' where id=visit;
 declare shiftkey uuid; chauffeur uuid:=gen_random_uuid(); trip uuid:=gen_random_uuid();
 begin
 if has_function_privilege('authenticated','public.mb_dispatch(uuid,jsonb)','execute')
    or has_function_privilege('service_role','public.mb_dispatch_base(uuid,jsonb)','execute') then raise exception 'dispatch privilege leak'; end if;
 insert into user_profiles(id,role,email) values(chauffeur,'driver','driver@example.test');
 insert into logistics_tasks values(trip,cid,partner,'assigned','airport_pickup',now()+interval '3 hours');
 perform mb_dispatch(partner,jsonb_build_object('action','offer','email','driver@example.test','start',now()+interval '1 hour','end',now()+interval '5 hours'));
 select id into strict shiftkey from mb_shifts where driver_id=chauffeur;
 begin perform mb_dispatch(partner,jsonb_build_object('action','accept','shift',shiftkey));raise exception 'self accepted';
 exception when others then if sqlerrm<>'Dispatch unavailable' then raise;end if;end;
 perform mb_dispatch(chauffeur,jsonb_build_object('action','accept','shift',shiftkey));
 begin perform mb_dispatch(partner,jsonb_build_object('action','offer','email','driver@example.test','start',now()+interval '2 hours','end',now()+interval '4 hours'));raise exception 'overlap';
 exception when others then if sqlerrm<>'Invalid shift' then raise;end if;end;
 perform mb_dispatch(partner,jsonb_build_object('action','assign','task',trip,'vehicle',item,'shift',shiftkey,'amount','500.25'));
 begin perform mb_dispatch(chauffeur,jsonb_build_object('action','cancel_shift','shift',shiftkey));raise exception 'cancel occupied shift';
 exception when others then if sqlerrm<>'Shift in use' then raise;end if;end;
 if jsonb_array_length(mb_dispatch(chauffeur,'{"action":"list"}'))<>1 then raise exception 'missing trip';end if;
 begin perform mb_dispatch(patient,jsonb_build_object('action','en_route','task',trip));raise exception 'patient bypass';
 exception when others then if sqlerrm<>'Dispatch unavailable' then raise;end if;end;
 perform mb_dispatch(partner,jsonb_build_object('action','release','task',trip));
 begin perform mb_dispatch(chauffeur,jsonb_build_object('action','en_route','task',trip));raise exception 'revoked bypass';
 exception when others then if sqlerrm<>'Dispatch unavailable' then raise;end if;end;
 perform mb_dispatch(partner,jsonb_build_object('action','assign','task',trip,'vehicle',item,'shift',shiftkey,'amount','500.25'));
 perform mb_dispatch(chauffeur,jsonb_build_object('action','en_route','task',trip));
 perform mb_dispatch(chauffeur,jsonb_build_object('action','pickup','task',trip,'code','112233'));
 if mb_dispatch(chauffeur,jsonb_build_object('action','verify','task',trip,'code','000000'))<>'false'::jsonb then raise exception 'wrong code accepted';end if;
 perform mb_dispatch(chauffeur,jsonb_build_object('action','verify','task',trip,'code','112233'));
 begin perform mb_dispatch(partner,jsonb_build_object('action','release','task',trip));raise exception 'released after pickup';
 exception when others then if sqlerrm<>'Dispatch unavailable' then raise;end if;end;
 perform mb_dispatch(chauffeur,jsonb_build_object('action','completed','task',trip));
 if mb_dispatch(staff,'{"action":"ledger"}')#>'{fees}'<>'[]'::jsonb then raise exception 'another owner saw payment';end if;
 update user_profiles set is_active=false where id=chauffeur;
 begin perform mb_dispatch(chauffeur,'{"action":"ledger"}');raise exception 'inactive driver bypass';
 exception when others then if sqlerrm<>'Dispatch unavailable' then raise;end if;end;
 update user_profiles set is_active=true where id=chauffeur;
 if mb_dispatch(chauffeur,'{"action":"ledger"}')#>>'{fees,0,state}' is distinct from 'due' then raise exception 'missed fee';end if;
 begin perform mb_dispatch(chauffeur,jsonb_build_object('action','report','task',trip,'reference','TEST123'));raise exception 'self payout';
 exception when others then if sqlerrm<>'Dispatch unavailable' then raise;end if;end;
 perform mb_dispatch(partner,jsonb_build_object('action','report','task',trip,'reference','TEST123'));
 perform mb_dispatch(chauffeur,jsonb_build_object('action','dispute','task',trip,'reference','TEST123'));
 begin perform mb_dispatch(partner,jsonb_build_object('action','report','task',trip,'reference','test123'));raise exception 'duplicate reference';
 exception when unique_violation then null;end;
 perform mb_dispatch(partner,jsonb_build_object('action','report','task',trip,'reference','TEST456'));
 begin perform mb_dispatch(chauffeur,jsonb_build_object('action','receipt','task',trip,'reference','TEST123'));raise exception 'stale receipt';
 exception when others then if sqlerrm<>'Dispatch unavailable' then raise;end if;end;
 perform mb_dispatch(chauffeur,jsonb_build_object('action','receipt','task',trip,'reference','TEST456'));
 if not exists(select 1 from mb_driver_fees where task=trip and amount=500.25 and state='received') then raise exception 'wrong amount';end if;
 if mb_dispatch(chauffeur,'{"action":"list"}')<>'[]'::jsonb then raise exception 'stale trip';end if;
 end;
 perform mb_work_write(partner,jsonb_build_object('kind','pickup','source',visit,'vehicle',item,'code','123456'));
 if mb_work_write(partner,jsonb_build_object('kind','verify','source',visit,'code','000000')) is not null then raise exception 'wrong code';end if;
 begin update logistics_tasks set status='completed' where id=visit;raise exception 'bypass';exception when others then if sqlerrm<>'Verify the pickup first' then raise;end if;end;
 if mb_work_write(partner,jsonb_build_object('kind','verify','source',visit,'code','123456')) is null then raise exception 'verification';end if;
 update logistics_tasks set status='completed' where id=visit;
 update user_profiles set email='staff@example.com' where id=staff;
 perform mb_care_write(partner,jsonb_build_object('category','branch','source',b,'details','{"Branch":"Main","City":"Pune","Address":"Example"}'::jsonb));
 cmd:=jsonb_build_object('category','delegate','source',b,'details','{"Branch":"Main","Staff email":"staff@example.com","Access":"Grant"}'::jsonb);
 perform mb_care_write(partner,cmd);
 payload:=jsonb_build_object('category','rota','source',b,'details',jsonb_build_object('Branch','Main','Date',current_date+2,'Shift','Morning'));
 perform mb_care_write(staff,payload);
 perform mb_care_write(partner,jsonb_set(cmd,'{details,Access}','"Revoke"'));
 begin perform mb_care_write(staff,payload); raise exception 'revocation failed';
 exception when others then if sqlerrm<>'Staff access required' then raise; end if; end;
 perform mb_partner_schedule(partner,'{"action":"add","label":"Unit 1"}');
 select id into resource from partner_resources;
 begin perform mb_partner_schedule(patient,'{"action":"inventory"}'); raise exception 'patient read inventory';
 exception when others then if sqlerrm<>'Approved partner required' then raise; end if; end;
 begin perform mb_partner_schedule(partner,jsonb_build_object('action','link','business',b,'hospital',h)); raise exception 'linked without admin';
 exception when others then if sqlerrm<>'Admin required' then raise; end if; end;
 foreach label in array array['Transport','Accommodation','Interpretation','Rehabilitation','Travel agent','Hospital'] loop
 update partner_businesses set service_type=label;
 insert into partner_service_listings(business_id,title,description,category,city,country,status)
 values(b,label,'Test service for partner workflow',label,'Pune','India','approved') returning id into listing;
 w:=(mb_workspace_action(patient,'create',jsonb_build_object('kind','partner_order','title','Test order','businessId',b,'consent',true,'data',jsonb_build_object('listingId',listing)))->>'id')::uuid;
 perform mb_workspace_action(partner,'transition',jsonb_build_object('id',w,'note','Rates','version',1,'status','quoted','data','{"amount":200,"currency":"INR"}'::jsonb));
 perform mb_workspace_action(patient,'transition',jsonb_build_object('id',w,'note','Agreed','version',2,'status','accepted'));
 if label='Hospital' then perform mb_partner_schedule(admin,jsonb_build_object('action','link','business',b,'hospital',h)); end if;
 payload:=jsonb_build_object('action','schedule','order',w,'resource',resource,'starts',now()+interval '2 days','ends',now()+interval '3 days','details',
 (case label when 'Hospital' then '{"Department":"Test","Visit type":"Consult"}'
 when 'Accommodation' then '{"Room type":"Twin","Guests":"2"}'
 when 'Interpretation' then '{"Languages":"Arabic-English","Format":"Video"}'
 when 'Transport' then '{"Pickup":"Airport","Destination":"Hotel","Driver":"A"}'
 when 'Rehabilitation' then '{"Programme":"Mobility","Session goal":"Review"}'
 else '{"From":"DEL","To":"PNQ","Flight number":"XX1"}' end)::jsonb);
 if label<>'Travel agent' then
 cmd:=jsonb_build_object('resource',resource,'starts',now()+interval '2 days','ends',now()+interval '3 days','weeks',2);
 begin perform mb_pause_resource(other,cmd);raise exception 'foreign blackout';exception when others then if sqlerrm<>'Resource unavailable' then raise;end if;end;
 perform mb_pause_resource(partner,cmd);
 begin perform mb_partner_schedule(partner,payload);raise exception 'blackout ignored';exception when others then if sqlerrm<>'Resource blocked for selected dates' then raise;end if;end;
 if (select count(*) from mb_blackouts)<>2 then raise exception 'repeat';end if;
 for prior in select id from mb_blackouts loop
 perform mb_pause_resource(partner,jsonb_build_object('resource',resource,'action','remove','id',prior));
 end loop;
 end if;
 perform mb_partner_schedule(partner,payload);
 select id into slot from partner_sessions where status in ('proposed','hospital_review');
 cmd:=jsonb_build_object('order',w,'session',slot);
 begin perform mb_partner_schedule(partner,payload); raise exception 'overlap accepted';
 exception when others then if sqlerrm<>'This time is already reserved' then raise; end if; end;
 begin perform mb_partner_schedule(other,cmd||'{"action":"read"}'); raise exception 'wrong patient';
 exception when others then if sqlerrm<>'Booking unavailable' then raise; end if; end;
 if label='Hospital' then
 update user_profiles set affiliated_hospital_id=gen_random_uuid() where id=provider;
 begin perform mb_partner_schedule(provider,cmd||'{"action":"approve"}'); raise exception 'wrong hospital';
 exception when others then if sqlerrm<>'Booking unavailable' then raise; end if; end;
 update user_profiles set affiliated_hospital_id=h where id=provider;
 perform mb_partner_schedule(provider,'{"action":"hospital"}');
 perform mb_partner_schedule(provider,cmd||'{"action":"approve"}'); end if;
 perform mb_partner_schedule(patient,cmd||'{"action":"confirm"}');
 perform mb_partner_schedule(partner,'{"action":"inventory"}');
 perform mb_partner_schedule(patient,cmd||'{"action":"read"}');
 begin update workspace_items set status='completed' where id=w; raise exception 'completed with pending sessions';
 exception when others then if sqlerrm<>'Finish or cancel outstanding sessions first' then raise; end if; end;
 if label='Rehabilitation' then
   update partner_sessions set starts=now()-interval '2 days',ends=now()-interval '1 day' where id=slot;
   perform mb_partner_schedule(partner,cmd||'{"action":"complete"}');
   if not exists(select 1 from partner_sessions where id=slot and status='completed') then raise exception 'missing completion'; end if;
 elsif label='Accommodation' then
   update workspace_items set status='cancelled' where id=w;
   if not exists(select 1 from partner_sessions where id=slot and status='cancelled') then raise exception 'room not released'; end if;
   update workspace_items set status='accepted' where id=w;
 else
   perform mb_partner_schedule(partner,cmd||'{"action":"cancel"}');
 end if;
 perform mb_workspace_action(partner,'transition',jsonb_build_object('id',w,'note','Started','version',3,'status','in_progress'));
 perform mb_workspace_action(partner,'transition',jsonb_build_object('id',w,'note','Delivered','version',4,'status','completed'));
 perform mb_journey_event(patient,jsonb_build_object('kind','rating','order',w,'stars',4));
 begin perform mb_journey_event(patient,jsonb_build_object('kind','rating','order',w,'stars',5)); raise exception 'duplicate';
 exception when unique_violation then null; end;
 if not exists(select 1 from partner_rating_summary where listing_id=listing and rating=4 and reviews=1) then raise exception 'rating not published'; end if;
 perform mb_care_write(admin,jsonb_build_object('category','settlement','source',w,'details','{"Commission percent":"10","Settlement reference":"Example"}'::jsonb));
 if not exists(select 1 from care_entries where source_id=w and (details->>'Net')::numeric=180) then raise exception 'net incorrect'; end if;
 select id into item from care_entries where category='settlement' and source_id=w;
 perform mb_work_write(admin,jsonb_build_object('kind','invoice','source',item,'label','Example','note','180'));
 raise notice '% passed', label;
 end loop;
 prior:=mb_request(other,'{"action":"create","kind":"account closure","body":"Demo"}'::jsonb||jsonb_build_object('source',other));
 perform mb_work_write(admin,jsonb_build_object('kind','closure','source',prior,'confirm','yes'));
 if exists(select 1 from user_profiles where id=other and is_active) then raise exception 'closure';end if;
 end $$;`);
 const archive=join(dir,"fixture.dump");
 run("pg_dump","-h","127.0.0.1","-p",port,"-U","postgres","-Fc","-f",archive,"postgres");
 sql("-c","create database restored");
 run("pg_restore","-h","127.0.0.1","-p",port,"-U","postgres","--exit-on-error","-d","restored",archive);
 const inspect=name=>execFileSync("psql",["-X","-h","127.0.0.1","-p",port,"-U","postgres","-d",name,"-At","-c",`select count(*),md5(string_agg(row_to_json(t)::text,',' order by t.visit)) from mb_specialist_payments t;
 select count(*) from mb_consent_events;
 select count(*) from mb_work;
 select count(*) from mb_provider_reviews;
 select has_function_privilege('authenticated','public.mb_extension(uuid,jsonb)','execute'),relrowsecurity from pg_class where oid='public.mb_consent_events'::regclass;`],{env,encoding:"utf8"});
 if(inspect("postgres")!==inspect("restored"))throw Error("Restore mismatch");
 console.log("Disposable restore passed");
} catch(error) {
 if(!started){try{console.error(readFileSync(join(dir,"postgres.log"),"utf8").slice(-600));}catch{}}
 throw error;
} finally {
 if(started) run("pg_ctl","-D",db,"-m","fast","-w","stop");
 rmSync(dir,{recursive:true,force:true});
}

