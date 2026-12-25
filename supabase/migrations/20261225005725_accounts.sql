begin;

-- Accounts (specs/003, data-model.md). `auth.users` belongs to Supabase Auth; the only
-- change to it is the trigger below.

create table public.user_profile (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 50),
  role text not null default 'user' check (role = 'user'),
  language text not null check (language in ('ar', 'en')),
  created_at timestamptz not null default now()
);

-- A signed-in person reads their own row. Nobody writes through an API role.
grant select on public.user_profile to authenticated;
create policy user_profile_select_own on public.user_profile
  for select to authenticated
  using ((select auth.uid()) = user_id);

create table internal.session_activity (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  last_seen_at timestamptz not null default now()
);
create index session_activity_user_id_idx on internal.session_activity (user_id);
create index session_activity_last_seen_at_idx on internal.session_activity (last_seen_at);

create table internal.auth_attempt (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('sign_in', 'sign_up', 'confirmation_email')),
  key_hash bytea not null,
  attempted_at timestamptz not null default now()
);
create index auth_attempt_key_idx on internal.auth_attempt (kind, key_hash, attempted_at);
create index auth_attempt_attempted_at_idx on internal.auth_attempt (attempted_at);

-- The automatic rule covers only `public`. With no policy, every API role is refused.
alter table internal.session_activity enable row level security;
alter table internal.auth_attempt enable row level security;

revoke all on schema internal from public, anon, authenticated, service_role;
revoke all on all tables in schema internal from public, anon, authenticated, service_role;
revoke all on all sequences in schema internal from public, anon, authenticated, service_role;

-- Runs in the transaction that creates the account, so no account lacks a profile.
-- The metadata comes from the person: only the name and language are read, never a role.
create function internal.create_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profile (user_id, display_name, language)
  values (new.id, new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'language');
  return new;
end;
$$;

create trigger create_user_profile
  after insert on auth.users
  for each row execute function internal.create_user_profile();

-- FR-007 and FR-022. Profiles and session activity follow the account.
create function internal.delete_expired_accounts()
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from auth.users
    where email_confirmed_at is null and created_at <= now() - interval '7 days';
  -- One hour early, because this runs hourly and 24 hours is the longest allowed.
  delete from internal.auth_attempt where attempted_at <= now() - interval '23 hours';
  delete from internal.session_activity where last_seen_at <= now() - interval '30 days';
$$;

revoke all on function internal.create_user_profile() from public, anon, authenticated, service_role;
revoke all on function internal.delete_expired_accounts() from public, anon, authenticated, service_role;

-- pg_cron works in one database per server.
do $$
begin
  if current_database() = current_setting('cron.database_name', true) then
    create extension if not exists pg_cron;
    perform cron.schedule(
      'delete-expired-accounts', '17 * * * *', 'select internal.delete_expired_accounts()'
    );
  end if;
end;
$$;

commit;
