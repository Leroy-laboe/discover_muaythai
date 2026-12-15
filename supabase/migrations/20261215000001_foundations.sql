-- ---------------------------------------------------------------------------
-- 01  Foundations: extensions, schemas, default privileges, types
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto with schema extensions;
create schema if not exists vault;
create extension if not exists supabase_vault with schema vault;
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- Everything the API must never serve: staff, enquiries, consent, limits, and the
-- functions that run with elevated rights. Do NOT add "private" to the exposed
-- schemas in the project's API settings.
create schema private;
comment on schema private is 'Not exposed through the API. Staff, enquiries, consent, limits and elevated functions.';
revoke all on schema private from public;
-- Needed to call the few functions granted one by one below. No table in this
-- schema is ever granted to these roles.
grant usage on schema private to authenticated, service_role;

-- Nothing created from here on is reachable until it is granted explicitly.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated, service_role;
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;

create type public.publication_status as enum ('draft', 'in_review', 'published', 'archived');
create type public.time_scope as enum ('current', 'planned', 'historical');
create type public.enquiry_type as enum ('service', 'academy', 'partnership', 'support', 'general');
create type private.staff_role as enum ('editor', 'approver', 'admin');

-- Lower-case words joined by hyphens, as used in web addresses.
create domain public.slug as text
  check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(value) <= 100);

-- Where a button or link may go: this site, https, email or phone. Rules out
-- "javascript:" and "//other-site" addresses.
create domain public.link_target as text
  check (value ~ '^(/([^/\\]|$)|#|https://|mailto:|tel:)' and value !~ '\s' and length(value) <= 2000);

-- Dates are judged in Malaysian time, not the server's UTC.
create function private.today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Kuala_Lumpur')::date $$;

create function private.set_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end
$$;
