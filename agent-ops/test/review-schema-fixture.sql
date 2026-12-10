-- Disposable local PostgreSQL only. No real users, messages or credentials.
create extension if not exists pgcrypto;
do $$ begin
 if not exists(select from pg_roles where rolname='anon') then create role anon; end if;
 if not exists(select from pg_roles where rolname='authenticated') then create role authenticated; end if;
 if not exists(select from pg_roles where rolname='service_role') then create role service_role; end if;
end $$;
create table public.user_profiles(id uuid primary key,full_name text,email text,role text not null,is_active boolean not null default true,country text,timezone text,preferred_language text,avatar_url text);
create table public.cases(id uuid primary key default gen_random_uuid(),patient_id uuid references user_profiles(id),case_number text,stage text default '2_qualification',emergency_flagged boolean default false,preferred_language text,created_at timestamptz default now());
create table public.case_messages(id uuid primary key default gen_random_uuid(),case_id uuid references cases(id),sender_id uuid,sender_type text,channel text,message_text text,emergency_triggered boolean default false,created_at timestamptz default clock_timestamp());
create table public.teleconsultations(id uuid primary key default gen_random_uuid(),case_id uuid references cases(id),patient_id uuid,payment_status text,workflow_state text,starts_at timestamptz,payment_due_at timestamptz,fee_usd numeric,status text,created_at timestamptz default clock_timestamp());
create table public.quotes(id uuid primary key default gen_random_uuid(),case_id uuid references cases(id),status text,is_verified boolean,total_amount_usd numeric,valid_until date,inclusions text[],exclusions text[],hospital_id uuid,created_at timestamptz default clock_timestamp(),updated_at timestamptz default now());
create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid references user_profiles(id),title text,body text,link_url text);
create table public.partner_businesses(id uuid primary key default gen_random_uuid(),owner_id uuid);
create table public.partner_service_listings(id uuid primary key default gen_random_uuid(),business_id uuid references partner_businesses(id));
create table public.partner_service_enquiries(id uuid primary key default gen_random_uuid(),listing_id uuid references partner_service_listings(id),status text);
