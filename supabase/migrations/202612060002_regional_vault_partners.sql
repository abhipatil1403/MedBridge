begin;
alter table public.user_profiles add column if not exists country_code text;
alter table public.user_profiles add column if not exists timezone text;
alter table public.user_profiles add column if not exists preferred_currency text;
alter table public.user_profiles add column if not exists region_preferences_reviewed_at timestamptz;

create table if not exists public.patient_vault_documents (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.user_profiles(id) on delete cascade,
 file_name text not null, label text not null check(length(label) between 1 and 160),
 group_name text not null default 'My reports' check(length(group_name) between 1 and 100),
 tags text[] not null default '{}', description text not null default '' check(length(description)<=1000),
 storage_path text not null unique, storage_bucket text not null default 'case-documents',
 file_size bigint not null check(file_size between 1 and 20971520), created_at timestamptz not null default now()
);
create index if not exists patient_vault_owner on public.patient_vault_documents(owner_id,created_at desc);
alter table public.case_documents add column if not exists vault_document_id uuid references public.patient_vault_documents(id) on delete set null;
create unique index if not exists case_vault_document_once on public.case_documents(case_id,vault_document_id);

alter table public.partner_applications add column if not exists applicant_user_id uuid references public.user_profiles(id) on delete set null;
alter table public.partner_applications drop constraint if exists partner_applications_partner_type_check;
alter table public.partner_applications add constraint partner_applications_partner_type_check check(partner_type in ('Transport','Interpretation','Accommodation','Hospital','Care coordination','Travel platform','Travel agent','Rehabilitation','Other services'));
create table if not exists public.partner_businesses (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null unique references public.user_profiles(id) on delete cascade,
 application_id uuid not null unique references public.partner_applications(id), name text not null,
 service_type text not null, city text not null, country text not null, website text,
 contact_email text not null, contact_phone text not null, description text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create table if not exists public.partner_service_listings (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.partner_businesses(id) on delete cascade,
 title text not null check(length(title) between 3 and 160), description text not null check(length(description) between 20 and 2000),
 category text not null, city text not null, country text not null,
 price numeric check(price>=0), currency text not null default 'INR', price_unit text not null default 'per service',
 booking_url text, coupon_code text check(length(coupon_code)<=50), offer_terms text check(length(offer_terms)<=1000),
 offer_expires_at timestamptz, is_active boolean not null default true,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 review_note text, reviewed_by uuid references public.user_profiles(id), reviewed_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists partner_listing_business on public.partner_service_listings(business_id);
create table if not exists public.partner_service_enquiries (
 id uuid primary key default gen_random_uuid(), listing_id uuid not null references public.partner_service_listings(id),
 patient_id uuid not null references public.user_profiles(id), case_id uuid references public.cases(id) on delete set null,
 name text not null, email text not null, phone text, message text not null check(length(message) between 10 and 1500),
 status text not null default 'new' check(status in ('new','contacted','closed')),
 created_at timestamptz not null default now()
);
create index if not exists partner_enquiry_listing on public.partner_service_enquiries(listing_id,created_at desc);
do $$ declare t text; begin foreach t in array array['patient_vault_documents','partner_businesses','partner_service_listings','partner_service_enquiries'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
end loop; end $$;

create or replace function public.mb_partner_apply(p_actor uuid,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.user_profiles; app public.partner_applications; business public.partner_businesses; begin
 select * into a from public.user_profiles where id=p_actor and role='local_partner' and is_active;
 if a.id is null then raise exception 'Use your dedicated partner account to apply'; end if;
 perform pg_advisory_xact_lock(hashtext('partner-application'),hashtext(p_actor::text));
 if exists(select 1 from public.partner_businesses where owner_id=p_actor) then raise exception 'Your business application is already available in your partner dashboard'; end if;
 insert into public.partner_applications(applicant_user_id,applicant_name,organization_name,email,phone,city,country,partner_type,services,consent_at)
 values(a.id,a.full_name,p_payload->>'name',a.email,a.phone,p_payload->>'city',a.country,p_payload->>'category',p_payload->>'description',now()) returning * into app;
 insert into public.partner_businesses(owner_id,application_id,name,service_type,city,country,website,contact_email,contact_phone,description)
 values(a.id,app.id,app.organization_name,app.partner_type,app.city,app.country,nullif(p_payload->>'website',''),app.email,app.phone,app.services) returning * into business;
 return to_jsonb(business);
end $$;
revoke all on function public.mb_partner_apply(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.mb_partner_apply(uuid,jsonb) to service_role;

create or replace function public.mb_partner_application_decision() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update public.partner_businesses set status=new.status where application_id=new.id;
 return new;
end $$;
drop trigger if exists partner_business_decision on public.partner_applications;
create trigger partner_business_decision after update of status on public.partner_applications for each row execute function public.mb_partner_application_decision();
notify pgrst,'reload schema';
commit;
