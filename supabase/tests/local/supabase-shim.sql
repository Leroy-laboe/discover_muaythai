-- A stand-in for the parts of Supabase the scripts rely on, for tests on an
-- ordinary Postgres. NEVER run this on a Supabase project.
--
-- "db_owner" plays the part of Supabase's "postgres" role: it owns what it creates
-- and skips row policies, but is not a superuser.

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;
create role db_owner login nosuperuser createrole bypassrls;
grant anon, authenticated, service_role to db_owner;

do $$ begin execute format('alter database %I owner to db_owner', current_database()); end $$;
grant all on schema public to db_owner;
grant usage on schema public to anon, authenticated, service_role;
-- The worst case: older projects grant everything new to the API roles.
alter default privileges for role db_owner in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role db_owner in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges for role db_owner in schema public grant execute on functions to anon, authenticated, service_role;

create schema extensions;
create schema auth;
create schema storage;
create schema vault;
create schema net;
create schema cron;
grant usage on schema extensions, auth, storage to anon, authenticated, service_role;
grant usage on schema vault, net, cron to db_owner;
grant all on schema extensions, auth, storage to db_owner;
create extension pgcrypto with schema extensions;

create table auth.users (
  id uuid primary key,
  aud text,
  role text,
  email text unique,
  email_confirmed_at timestamptz,
  created_at timestamptz default now()
);
grant all on auth.users to db_owner;

create function auth.uid() returns uuid language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;
grant execute on function auth.uid() to public;

create table storage.buckets (
  id text primary key,
  name text not null unique,
  owner uuid,
  public boolean default false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz default now()
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text,
  owner uuid,
  owner_id text,
  metadata jsonb,
  created_at timestamptz default now(),
  unique (bucket_id, name)
);
alter table storage.buckets enable row level security;
alter table storage.objects enable row level security;
alter table storage.buckets owner to db_owner;
alter table storage.objects owner to db_owner;
grant all on storage.buckets, storage.objects to anon, authenticated, service_role;

create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, secret text);
create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets;
grant select on vault.decrypted_secrets to db_owner;

-- Keeps the requests instead of sending them.
create table net.sent (id bigint generated always as identity, url text, body jsonb, headers jsonb);
create function net.http_post(
  url text, body jsonb default '{}', params jsonb default '{}',
  headers jsonb default '{"Content-Type": "application/json"}', timeout_milliseconds integer default 5000
) returns bigint language sql security definer as $$
  insert into net.sent (url, body, headers) values (url, body, headers) returning id
$$;
grant execute on function net.http_post(text, jsonb, jsonb, jsonb, integer) to public;
grant select on net.sent to db_owner;

create table cron.job (jobid bigint generated always as identity, jobname text unique, schedule text, command text, active boolean default true);
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql security definer as $$
  insert into cron.job (jobname, schedule, command) values (job_name, schedule, command) returning jobid
$$;
grant execute on function cron.schedule(text, text, text) to db_owner;
grant select on cron.job to db_owner;
