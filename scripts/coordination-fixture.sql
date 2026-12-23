-- Minimal disposable schema for scripts/test-coordination.py only
create role anon;
create role authenticated;
create role service_role bypassrls;
create table hospitals(id uuid primary key,name text,city text,is_active boolean default true,deleted_at timestamptz);
create table user_profiles(id uuid primary key,role text,is_active boolean default true,affiliated_hospital_id uuid);
create table cases(id uuid primary key,patient_id uuid);
create table quotes(case_id uuid,hospital_id uuid,status text,is_verified boolean,total_amount_usd numeric);
create table journey_events(case_id uuid,hospital_id uuid,kind text,created_at timestamptz default now(),actor_id uuid);
create table mb_work(id uuid,hospital uuid,label text,kind text,state text,source uuid,author uuid);
create table notifications(user_id uuid,title text,body text,link_url text);
create table ai_sessions(id uuid primary key);
create table mb_care_records(scope text,action text,cents bigint);
create table partner_sessions(id uuid primary key,order_id uuid,resource_id uuid,status text,hospital_id uuid,starts timestamptz,ends timestamptz,updated_by uuid,updated_at timestamptz);
create table partner_businesses(id uuid primary key,owner_id uuid,status text,service_type text);
create table workspace_items(id uuid primary key,business_id uuid,owner_id uuid,kind text,status text,case_id uuid,title text);
create table partner_resources(id uuid primary key,active boolean,business_id uuid);
grant all on all tables in schema public to service_role;
insert into hospitals(id,name,city) values(gen_random_uuid(),'Ruby Hall Clinic','Pune');
