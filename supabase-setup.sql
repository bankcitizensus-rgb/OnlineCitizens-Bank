create table if not exists public.citizens_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  username text unique,
  app_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.citizens_profiles is
  'Citizens Bank per-user profile and prototype application data. Never store passwords or payment credentials here.';
comment on column public.citizens_profiles.app_data is
  'Per-user app snapshot. Client excludes full account numbers, routing numbers, card numbers, and CVVs.';

alter table public.citizens_profiles enable row level security;

revoke all on public.citizens_profiles from anon, authenticated;
grant select, insert, update on public.citizens_profiles to authenticated;

drop policy if exists "Users can read their own Citizens profile" on public.citizens_profiles;
create policy "Users can read their own Citizens profile"
  on public.citizens_profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can create their own Citizens profile" on public.citizens_profiles;
create policy "Users can create their own Citizens profile"
  on public.citizens_profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own Citizens profile" on public.citizens_profiles;
create policy "Users can update their own Citizens profile"
  on public.citizens_profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.set_citizens_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists citizens_profile_updated_at on public.citizens_profiles;
create trigger citizens_profile_updated_at
  before update on public.citizens_profiles
  for each row execute function public.set_citizens_profile_updated_at();

create or replace function public.create_citizens_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.citizens_profiles (id, email, full_name, username)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'username', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_aubrey_auth_user_created on auth.users;
drop trigger if exists on_citizens_auth_user_created on auth.users;
create trigger on_citizens_auth_user_created
  after insert on auth.users
  for each row execute function public.create_citizens_profile_for_auth_user();
