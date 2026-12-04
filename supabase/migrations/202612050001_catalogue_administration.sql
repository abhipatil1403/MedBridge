begin;

create table if not exists public.treatment_directory (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 slug text not null unique,
 specialty text not null,
 description text,
 is_active boolean not null default true,
 deleted_at timestamptz,
 catalogue_version integer not null default 1,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.treatment_directory enable row level security;
revoke all on public.treatment_directory from anon, authenticated;
grant all on public.treatment_directory to service_role;

alter table public.hospitals add column if not exists is_active boolean not null default true;
alter table public.hospitals add column if not exists deleted_at timestamptz;
alter table public.hospitals add column if not exists catalogue_version integer not null default 1;
alter table public.doctors add column if not exists is_active boolean not null default true;
alter table public.doctors add column if not exists deleted_at timestamptz;
alter table public.doctors add column if not exists catalogue_version integer not null default 1;
alter table public.cost_estimates add column if not exists is_active boolean not null default true;
alter table public.cost_estimates add column if not exists deleted_at timestamptz;
alter table public.cost_estimates add column if not exists catalogue_version integer not null default 1;

create or replace function public.mb_catalogue_control_guard() returns trigger language plpgsql set search_path=public as $$
begin
 if (new.is_active is distinct from old.is_active or new.deleted_at is distinct from old.deleted_at)
    and current_user not in ('postgres','service_role','supabase_admin')
    and not exists(select 1 from public.user_profiles where id=auth.uid() and role='admin' and is_active) then
   raise exception 'Administrator access required to change catalogue visibility';
 end if;
 new.catalogue_version := old.catalogue_version + 1;
 return new;
end $$;
drop trigger if exists mb_hospital_catalogue_guard on public.hospitals;
create trigger mb_hospital_catalogue_guard before update on public.hospitals for each row execute function public.mb_catalogue_control_guard();
drop trigger if exists mb_doctor_catalogue_guard on public.doctors;
create trigger mb_doctor_catalogue_guard before update on public.doctors for each row execute function public.mb_catalogue_control_guard();
drop trigger if exists mb_price_catalogue_guard on public.cost_estimates;
create trigger mb_price_catalogue_guard before update on public.cost_estimates for each row execute function public.mb_catalogue_control_guard();
drop trigger if exists mb_treatment_catalogue_guard on public.treatment_directory;
create trigger mb_treatment_catalogue_guard before update on public.treatment_directory for each row execute function public.mb_catalogue_control_guard();

insert into public.treatment_directory(name,slug,specialty,description) values
 ('Knee replacement','knee-replacement','Orthopedics','Compare hospital options and request an individual treatment estimate.'),
 ('Hip replacement','hip-replacement','Orthopedics','Find hospital options and ask for a personalised treatment quote.'),
 ('Cardiac bypass','cardiac-bypass','Cardiology','Request a hospital review of your records and an itemised care estimate.'),
 ('Cancer treatment','cancer-treatment','Oncology','Share your records to discuss suitable hospital and specialist options.'),
 ('Liver transplant','liver-transplant','Transplant care','Request specialist assessment and hospital-specific eligibility and cost information.'),
 ('Kidney transplant','kidney-transplant','Transplant care','Ask for specialist review and a personalised hospital estimate.'),
 ('Spine surgery','spine-surgery','Spine care','Compare hospital options and request review of your existing reports.'),
 ('IVF & fertility','ivf','Fertility care','Explore specialist options and request a personalised treatment estimate.')
on conflict(slug) do nothing;

do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='treatment_directory') then
  alter publication supabase_realtime add table public.treatment_directory;
 end if;
end $$;
notify pgrst, 'reload schema';
commit;
