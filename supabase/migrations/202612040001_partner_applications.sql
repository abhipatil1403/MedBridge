-- Public submissions are validated by the server; applicant details are private.
begin;
create table if not exists public.partner_applications (
 id uuid primary key default gen_random_uuid(),
 applicant_name text not null,
 organization_name text not null,
 email text not null,
 phone text not null,
 city text not null,
 country text not null,
 partner_type text not null check (partner_type in ('Transport','Interpretation','Accommodation','Hospital','Care coordination')),
 services text not null,
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 consent_at timestamptz not null,
 created_at timestamptz not null default now()
);
alter table public.partner_applications enable row level security;
revoke all on table public.partner_applications from anon, authenticated;
grant all on table public.partner_applications to service_role;
create index if not exists partner_applications_created_at_idx on public.partner_applications(created_at desc);
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='partner_applications') then
 alter publication supabase_realtime add table public.partner_applications;
 end if;
end $$;
commit;
