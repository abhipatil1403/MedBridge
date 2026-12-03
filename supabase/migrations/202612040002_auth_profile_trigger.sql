-- Fix SQLSTATE 42804 during Auth signup: JSON metadata produces text, while
-- user_profiles.role is public.user_role. Public registration is patient-only.
begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles (
    id, email, full_name, role, phone, country
  ) values (
    new.id,
    new.email,
    coalesce(nullif(btrim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    'patient'::public.user_role,
    nullif(btrim(new.raw_user_meta_data->>'phone'), ''),
    nullif(btrim(new.raw_user_meta_data->>'country'), '')
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    phone = coalesce(excluded.phone, public.user_profiles.phone),
    country = coalesce(excluded.country, public.user_profiles.country);
  return new;
end;
$$;

commit;
