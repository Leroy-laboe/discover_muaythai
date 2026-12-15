-- ===========================================================================
-- Discover Muaythai: complete database setup
--
-- For an EMPTY Supabase project. Paste into the SQL Editor and run once.
-- Everything is one transaction: if any step fails, nothing is created.
-- Contains no content, staff accounts, keys or passwords, and nothing is dropped.
--
-- Built from supabase/migrations by supabase/build-setup.mjs. Change the
-- migrations, not this file. Contents:
--   20261215000001_foundations.sql
--   20261215000002_staff.sql
--   20261215000003_publishing.sql
--   20261215000004_media.sql
--   20261215000005_organisation.sql
--   20261215000006_academy_and_impact.sql
--   20261215000007_news_and_involvement.sql
--   20261215000008_page_content.sql
--   20261215000009_chatbot.sql
--   20261215000010_links_consent_revisions.sql
--   20261215000011_workflow.sql
--   20261215000012_enquiries_and_limits.sql
--   20261215000013_storage.sql
--   20261215000014_search.sql
--   20261215000015_website_refresh.sql
--   20261215000016_scheduled_jobs.sql
-- ===========================================================================

begin;

-- ---------------------------------------------------------------------------
-- Before: is this an empty Supabase project?
-- ---------------------------------------------------------------------------
do $$
declare
  v_found text;
begin
  if to_regclass('auth.users') is null or to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null
     or (select count(*) from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) <> 3 then
    raise exception 'STOPPED: this does not look like a Supabase project. Nothing was created.';
  end if;

  if to_regnamespace('private') is not null then
    raise exception 'STOPPED: a "private" schema already exists, so the setup may have been run before. Nothing was changed.';
  end if;

  select string_agg(c.relname, ', ') into v_found
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
    and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e');
  if v_found is not null then
    raise exception 'STOPPED: the "public" schema is not empty (%). Nothing was changed.', v_found;
  end if;

  select string_agg(id, ', ') into v_found
  from storage.buckets where id in ('site-media', 'media-drafts', 'consent-documents');
  if v_found is not null then
    raise exception 'STOPPED: these storage buckets already exist: %. Nothing was changed.', v_found;
  end if;
end
$$;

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

-- ---------------------------------------------------------------------------
-- 02  Staff, audit log, role checks, first-admin setup
-- ---------------------------------------------------------------------------

-- One row per staff login. A person with a login but no row here can read nothing.
create table private.staff_profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  display_name text not null check (length(trim(display_name)) between 1 and 120),
  role private.staff_role not null default 'editor',
  can_handle_enquiries boolean not null default false,
  can_manage_consent boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table private.staff_profiles enable row level security;
comment on table private.staff_profiles is 'Staff roles and permissions. Deactivate people (is_active); never delete them, so approvals stay traceable.';

create trigger set_updated_at before update on private.staff_profiles
  for each row execute function private.set_updated_at();

-- Append-only record of approvals, access changes and access to private data.
create table private.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references private.staff_profiles (id) on delete restrict,
  action text not null,
  entity_type text,
  entity_id uuid,
  is_self_approval boolean not null default false,
  details jsonb,
  created_at timestamptz not null default clock_timestamp()
);
alter table private.audit_log enable row level security;
create index audit_log_created_at_idx on private.audit_log (created_at desc);
create index audit_log_entity_idx on private.audit_log (entity_type, entity_id);
create index audit_log_actor_idx on private.audit_log (actor_id);
comment on column private.audit_log.actor_id is 'Empty when the system acted (scheduled jobs, first-admin setup).';
comment on column private.audit_log.is_self_approval is 'The approver also created the record or made its last edit.';

create function private.protect_audit_log() returns trigger
language plpgsql set search_path = ''
as $$
begin
  -- Only private.purge_expired_data() removes rows, once they are past their retention period.
  if tg_op = 'DELETE' and coalesce(current_setting('private.purging', true), '') = 'on' then
    return old;
  end if;
  raise exception 'The audit log cannot be changed' using errcode = '42501';
end
$$;
create trigger protect_audit_log before update or delete on private.audit_log
  for each row execute function private.protect_audit_log();

-- Role checks. They look the person up on every request, so a change of role or a
-- deactivation applies at once, and nothing stored in the login itself is trusted.
create function private.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from private.staff_profiles s where s.id = (select auth.uid()) and s.is_active)
$$;

create function private.is_editor() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.staff_profiles s
    where s.id = (select auth.uid()) and s.is_active and s.role in ('editor', 'approver', 'admin')
  )
$$;

create function private.is_approver() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.staff_profiles s
    where s.id = (select auth.uid()) and s.is_active and s.role in ('approver', 'admin')
  )
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.staff_profiles s
    where s.id = (select auth.uid()) and s.is_active and s.role = 'admin'
  )
$$;

create function private.can_handle_enquiries() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.staff_profiles s
    where s.id = (select auth.uid()) and s.is_active and (s.can_handle_enquiries or s.role = 'admin')
  )
$$;

create function private.can_manage_consent() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.staff_profiles s
    where s.id = (select auth.uid()) and s.is_active and (s.can_manage_consent or s.role = 'admin')
  )
$$;

-- Used inside the row policies, which run as the signed-in person.
grant execute on function
  private.is_staff(), private.is_editor(), private.is_approver(), private.is_admin(),
  private.can_handle_enquiries(), private.can_manage_consent()
to authenticated;

-- The signed-in person, if they are active staff.
create function private.current_staff_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select s.id from private.staff_profiles s where s.id = (select auth.uid()) and s.is_active
$$;

create function private.log_action(
  p_action text,
  p_entity_type text default null,
  p_entity_id uuid default null,
  p_is_self_approval boolean default false,
  p_details jsonb default null
) returns void
language sql security definer set search_path = ''
as $$
  insert into private.audit_log (actor_id, action, entity_type, entity_id, is_self_approval, details)
  values (private.current_staff_id(), p_action, p_entity_type, p_entity_id, p_is_self_approval, p_details)
$$;

-- There is always at least one active admin.
create function private.keep_an_admin() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_loses_admin boolean := old.role = 'admin' and old.is_active;
begin
  if v_loses_admin and tg_op = 'UPDATE' then
    v_loses_admin := new.role <> 'admin' or not new.is_active;
  end if;
  if v_loses_admin then
    -- One change at a time, so two admins can't remove each other at once.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('dmt.staff_admins'));
    if not exists (
      select 1 from private.staff_profiles s where s.id <> old.id and s.role = 'admin' and s.is_active
    ) then
      raise exception 'There must be at least one active admin' using errcode = '23514';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;
create trigger keep_an_admin before update or delete on private.staff_profiles
  for each row execute function private.keep_an_admin();

-- Turns an existing, confirmed login into the first admin. It works once, only
-- from the SQL Editor (no API role may call it), and names nobody in advance.
create function private.bootstrap_first_admin(p_email text, p_display_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_confirmed timestamptz;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('dmt.staff_admins'));
  if exists (select 1 from private.staff_profiles) then
    raise exception 'Staff accounts already exist. An admin adds people with set_staff_access().' using errcode = '42501';
  end if;

  select u.id, u.email_confirmed_at into v_id, v_confirmed
  from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'No login found for that email address. Add the person first (Authentication > Users).';
  end if;
  if v_confirmed is null then
    raise exception 'That login is not confirmed yet: the person has not accepted their invitation.';
  end if;

  insert into private.staff_profiles (id, display_name, role) values (v_id, trim(p_display_name), 'admin');
  perform private.log_action('first_admin_created', 'staff_profiles', v_id);
  return v_id;
end
$$;
comment on function private.bootstrap_first_admin(text, text) is 'Run once from the SQL Editor, when the person''s login is confirmed. Refuses if any staff account exists.';

-- Adds a member of staff (whose login must already be confirmed) or changes one.
create function private.set_staff_access(
  p_email text,
  p_display_name text,
  p_role text,
  p_can_handle_enquiries boolean,
  p_can_manage_consent boolean,
  p_is_active boolean
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_confirmed timestamptz;
begin
  if not private.is_admin() then
    raise exception 'Only an admin can manage staff' using errcode = '42501';
  end if;
  select u.id, u.email_confirmed_at into v_id, v_confirmed
  from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_id is null or v_confirmed is null then
    raise exception 'No confirmed login for that email address. Add the person first (Authentication > Users).';
  end if;
  if v_id = (select auth.uid()) then
    raise exception 'Another admin must change your own access' using errcode = '42501';
  end if;

  insert into private.staff_profiles as s
    (id, display_name, role, can_handle_enquiries, can_manage_consent, is_active)
  values
    (v_id, trim(p_display_name), p_role::private.staff_role, p_can_handle_enquiries, p_can_manage_consent, p_is_active)
  on conflict (id) do update set
    display_name = excluded.display_name,
    role = excluded.role,
    can_handle_enquiries = excluded.can_handle_enquiries,
    can_manage_consent = excluded.can_manage_consent,
    is_active = excluded.is_active;

  perform private.log_action('set_staff_access', 'staff_profiles', v_id, false, jsonb_build_object(
    'role', p_role,
    'can_handle_enquiries', p_can_handle_enquiries,
    'can_manage_consent', p_can_manage_consent,
    'is_active', p_is_active
  ));
  return v_id;
end
$$;

create function private.list_staff()
returns table (
  id uuid, email text, display_name text, role text,
  can_handle_enquiries boolean, can_manage_consent boolean, is_active boolean, created_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can see staff accounts' using errcode = '42501';
  end if;
  return query
    select s.id, u.email::text, s.display_name, s.role::text,
           s.can_handle_enquiries, s.can_manage_consent, s.is_active, s.created_at
    from private.staff_profiles s join auth.users u on u.id = s.id
    order by s.display_name;
end
$$;

-- What the signed-in person may do (the admin area shows or hides its tools by it).
create function private.my_access()
returns table (
  id uuid, display_name text, role text, can_handle_enquiries boolean, can_manage_consent boolean
)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.display_name, s.role::text,
         s.can_handle_enquiries or s.role = 'admin', s.can_manage_consent or s.role = 'admin'
  from private.staff_profiles s
  where s.id = (select auth.uid()) and s.is_active
$$;

-- Names only, so the admin area can show who created or approved something.
create function private.staff_names()
returns table (id uuid, display_name text)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.display_name from private.staff_profiles s where private.is_staff()
$$;

create function private.get_audit_log(p_limit integer, p_before timestamptz)
returns table (
  id uuid, created_at timestamptz, actor text, action text,
  entity_type text, entity_id uuid, is_self_approval boolean, details jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can read the audit log' using errcode = '42501';
  end if;
  return query
    select a.id, a.created_at, s.display_name, a.action, a.entity_type, a.entity_id, a.is_self_approval, a.details
    from private.audit_log a left join private.staff_profiles s on s.id = a.actor_id
    where p_before is null or a.created_at < p_before
    order by a.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end
$$;

-- The API only reaches thin functions in "public". They run as the caller and hold
-- no rights themselves; the checks above are made in "private".
create function public.set_staff_access(
  p_email text,
  p_display_name text,
  p_role text default 'editor',
  p_can_handle_enquiries boolean default false,
  p_can_manage_consent boolean default false,
  p_is_active boolean default true
) returns uuid
language sql security invoker set search_path = ''
as $$ select private.set_staff_access(p_email, p_display_name, p_role, p_can_handle_enquiries, p_can_manage_consent, p_is_active) $$;

create function public.list_staff()
returns table (
  id uuid, email text, display_name text, role text,
  can_handle_enquiries boolean, can_manage_consent boolean, is_active boolean, created_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$ select * from private.list_staff() $$;

create function public.my_access()
returns table (
  id uuid, display_name text, role text, can_handle_enquiries boolean, can_manage_consent boolean
)
language sql stable security invoker set search_path = ''
as $$ select * from private.my_access() $$;

create function public.staff_names()
returns table (id uuid, display_name text)
language sql stable security invoker set search_path = ''
as $$ select * from private.staff_names() $$;

create function public.get_audit_log(p_limit integer default 50, p_before timestamptz default null)
returns table (
  id uuid, created_at timestamptz, actor text, action text,
  entity_type text, entity_id uuid, is_self_approval boolean, details jsonb
)
language sql stable security invoker set search_path = ''
as $$ select * from private.get_audit_log(p_limit, p_before) $$;

grant execute on function
  private.set_staff_access(text, text, text, boolean, boolean, boolean),
  private.list_staff(), private.my_access(), private.staff_names(),
  private.get_audit_log(integer, timestamptz),
  public.set_staff_access(text, text, text, boolean, boolean, boolean),
  public.list_staff(), public.my_access(), public.staff_names(),
  public.get_audit_log(integer, timestamptz)
to authenticated;

-- ---------------------------------------------------------------------------
-- 03  Publishing: the rules every content table shares
-- ---------------------------------------------------------------------------

-- draft -> in_review -> published -> archived -> draft
-- Runs for everyone, including the dashboard's table editor: publishing always
-- needs the login of an approver, which is what gets stamped on the record.
create function private.guard_publication() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff uuid := private.current_staff_id();
  -- Set only by private.approve_revision(): who proposed the change being applied.
  v_revision_author uuid := nullif(current_setting('private.revision_author', true), '')::uuid;
  -- Set only while consent is being withdrawn or has run out.
  v_consent_ended boolean := coalesce(current_setting('private.consent_ended', true), '') = 'on';
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' or old.published_at is not null then
      raise exception 'Only a draft that was never published can be deleted. Archive it instead.' using errcode = '42501';
    end if;
    perform private.log_action('delete_draft', tg_table_name, old.id);
    return old;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'New records start as drafts' using errcode = '42501';
    end if;
    new.created_by := v_staff;
    new.updated_by := v_staff;
    new.verified_by := null;
    new.verified_at := null;
    new.published_at := null;
    new.archived_at := null;
    return new;
  end if;

  -- The stamps are the database's own: whatever was sent for them is ignored.
  new.id := old.id;
  new.created_at := old.created_at;
  new.created_by := old.created_by;
  new.updated_by := old.updated_by;
  new.verified_by := old.verified_by;
  new.verified_at := old.verified_at;
  new.published_at := old.published_at;
  new.archived_at := old.archived_at;
  new.updated_at := clock_timestamp();

  if new.status = old.status then
    if old.status = 'draft' then
      new.updated_by := v_staff;
    elsif old.status = 'published' then
      if not private.is_approver() then
        raise exception 'Only an approver can change published content' using errcode = '42501';
      end if;
      new.updated_by := coalesce(v_revision_author, v_staff);
      new.verified_by := v_staff;
      new.verified_at := clock_timestamp();
      perform private.log_action(
        case when v_revision_author is null then 'edit_published' else 'approve_revision' end,
        tg_table_name, old.id, coalesce(v_revision_author, v_staff) = v_staff
      );
    else
      raise exception 'A record that is % cannot be changed. Return it to draft first.', old.status using errcode = '42501';
    end if;
    return new;
  end if;

  if old.status = 'draft' and new.status = 'in_review' then
    if not private.is_editor() then
      raise exception 'Only staff can submit content for review' using errcode = '42501';
    end if;
    perform private.log_action('submit_for_review', tg_table_name, old.id);

  elsif old.status = 'in_review' and new.status = 'draft' then
    if not private.is_editor() then
      raise exception 'Only staff can return content to draft' using errcode = '42501';
    end if;
    perform private.log_action('return_to_draft', tg_table_name, old.id);

  elsif old.status in ('draft', 'in_review') and new.status = 'published' then
    if not private.is_approver() then
      raise exception 'Only an approver can publish' using errcode = '42501';
    end if;
    new.verified_by := v_staff;
    new.verified_at := clock_timestamp();
    new.published_at := coalesce(old.published_at, clock_timestamp());
    new.archived_at := null;
    perform private.log_action(
      'publish', tg_table_name, old.id,
      coalesce(old.created_by = v_staff, false) or coalesce(old.updated_by = v_staff, false)
    );

  elsif new.status = 'archived' then
    if not (private.is_approver() or v_consent_ended) then
      raise exception 'Only an approver can archive' using errcode = '42501';
    end if;
    new.archived_at := clock_timestamp();
    perform private.log_action(
      case when v_consent_ended then 'archive_consent_ended' else 'archive' end, tg_table_name, old.id
    );

  elsif old.status = 'archived' and new.status = 'draft' then
    if not private.is_approver() then
      raise exception 'Only an approver can restore archived content' using errcode = '42501';
    end if;
    new.verified_by := null;
    new.verified_at := null;
    new.archived_at := null;
    perform private.log_action('restore_to_draft', tg_table_name, old.id);

  else
    raise exception 'Content cannot go from % to %', old.status, new.status using errcode = '42501';
  end if;
  return new;
end
$$;

-- Gives a content table its publishing columns, trigger, row policies and grants.
--   p_public_columns    what visitors may read (and editors may write)
--   p_internal_columns  what only staff may read and write
-- Row policies decide which rows a person reaches; the column grants keep status
-- and the approval stamps out of everyone's hands, admins included.
-- For a new column later, add it and grant it:
--   grant select (c) on public.t to anon;
--   grant insert (c), update (c) on public.t to authenticated;
create procedure private.make_publishable(
  p_table text,
  p_public_columns text[],
  p_internal_columns text[] default '{}'
)
language plpgsql set search_path = ''
as $$
declare
  v_public text := (select string_agg(quote_ident(c), ', ') from unnest(p_public_columns) c);
  v_editable text := (
    select string_agg(quote_ident(c), ', ')
    from unnest(p_public_columns || p_internal_columns || array['internal_note']) c
  );
begin
  execute format($f$
    alter table public.%1$I
      add column status public.publication_status not null default 'draft',
      add column created_by uuid references private.staff_profiles (id) on delete restrict,
      add column updated_by uuid references private.staff_profiles (id) on delete restrict,
      add column verified_by uuid references private.staff_profiles (id) on delete restrict,
      add column verified_at timestamptz,
      add column published_at timestamptz,
      add column archived_at timestamptz,
      add column internal_note text,
      add column created_at timestamptz not null default now(),
      add column updated_at timestamptz not null default now(),
      add constraint %2$I check (
        status <> 'published' or (verified_by is not null and verified_at is not null and published_at is not null)
      )
  $f$, p_table, p_table || '_published_is_verified');

  execute format(
    'create trigger a_guard_publication before insert or update or delete on public.%I
       for each row execute function private.guard_publication()', p_table);

  execute format('alter table public.%I enable row level security', p_table);
  execute format('create policy visitors_read on public.%I for select to anon
    using (status = ''published'')', p_table);
  execute format('create policy staff_read on public.%I for select to authenticated
    using ((select private.is_staff()))', p_table);
  execute format('create policy staff_insert on public.%I for insert to authenticated
    with check ((select private.is_editor()) and status = ''draft'')', p_table);
  execute format('create policy editors_update on public.%I for update to authenticated
    using ((select private.is_editor()) and status = ''draft'')
    with check ((select private.is_editor()) and status = ''draft'')', p_table);
  execute format('create policy approvers_update on public.%I for update to authenticated
    using ((select private.is_approver()) and status <> ''archived'')
    with check ((select private.is_approver()) and status <> ''archived'')', p_table);
  execute format('create policy approvers_delete on public.%I for delete to authenticated
    using ((select private.is_approver()) and status = ''draft'' and published_at is null)', p_table);

  execute format('revoke all on public.%I from public, anon, authenticated, service_role', p_table);
  execute format('grant select (id, status, published_at, updated_at, %s) on public.%I to anon', v_public, p_table);
  execute format('grant select, delete on public.%I to authenticated', p_table);
  execute format('grant insert (%1$s), update (%1$s) on public.%2$I to authenticated', v_editable, p_table);
end
$$;

-- For rows that belong to a content record (its photos, highlights, sources): they
-- follow the record's own rules, so nobody can alter approved content through them.
-- The trigger's argument maps each foreign key column to its table.
create function private.guard_child_row() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_rows jsonb[];
  v_row jsonb;
  v_column text;
  v_table text;
  v_parent uuid;
  v_status public.publication_status;
begin
  if tg_op = 'INSERT' then
    v_rows := array[to_jsonb(new)];
  elsif tg_op = 'DELETE' then
    v_rows := array[to_jsonb(old)];
  else
    v_rows := array[to_jsonb(old), to_jsonb(new)];
  end if;

  foreach v_row in array v_rows loop
    for v_column, v_table in select m.key, m.value from jsonb_each_text(tg_argv[0]::jsonb) m loop
      v_parent := (v_row ->> v_column)::uuid;
      continue when v_parent is null;
      v_status := null;
      execute format('select status from public.%I where id = $1 for update', v_table) into v_status using v_parent;
      -- No parent: it is being deleted and takes this row along (a wrong id is stopped by the foreign key).
      continue when v_status is null;
      if v_status = 'published' and not private.is_approver() then
        raise exception 'Only an approver can change published content' using errcode = '42501';
      elsif v_status in ('in_review', 'archived') then
        raise exception 'A record that is % cannot be changed. Return it to draft first.', v_status using errcode = '42501';
      end if;
      -- Counts as an edit of the record: new version, and a new approval if it is live.
      execute format('update public.%I set updated_at = clock_timestamp() where id = $1', v_table) using v_parent;
    end loop;
  end loop;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;

-- Row policies and grants for those tables. p_visible: when a visitor may see a row.
create procedure private.protect_child_table(p_table text, p_columns text[], p_visible text, p_parents jsonb)
language plpgsql set search_path = ''
as $$
declare
  v_columns text := (select string_agg(quote_ident(c), ', ') from unnest(p_columns) c);
begin
  execute format('create trigger a_guard_child_row before insert or update or delete on public.%I
    for each row execute function private.guard_child_row(%L)', p_table, p_parents::text);
  execute format('create trigger set_updated_at before update on public.%I
    for each row execute function private.set_updated_at()', p_table);

  execute format('alter table public.%I enable row level security', p_table);
  execute format('create policy visitors_read on public.%I for select to anon using (%s)', p_table, p_visible);
  execute format('create policy staff_read on public.%I for select to authenticated
    using ((select private.is_staff()))', p_table);
  execute format('create policy staff_insert on public.%I for insert to authenticated
    with check ((select private.is_editor()))', p_table);
  execute format('create policy staff_update on public.%I for update to authenticated
    using ((select private.is_editor())) with check ((select private.is_editor()))', p_table);
  execute format('create policy staff_delete on public.%I for delete to authenticated
    using ((select private.is_editor()))', p_table);

  execute format('revoke all on public.%I from public, anon, authenticated, service_role', p_table);
  execute format('grant select (id, %s) on public.%I to anon', v_columns, p_table);
  execute format('grant select, delete on public.%I to authenticated', p_table);
  execute format('grant insert (%1$s), update (%1$s) on public.%2$I to authenticated', v_columns, p_table);
end
$$;

-- ---------------------------------------------------------------------------
-- 04  Media assets: one row per photo, video or document in Storage
-- ---------------------------------------------------------------------------

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'media-drafts' check (bucket in ('site-media', 'media-drafts')),
  path text not null check (length(path) between 1 and 500 and path !~ '(^/|\.\.|//)'),
  kind text not null check (kind in ('image', 'video', 'document')),
  mime_type text,
  width integer check (width > 0),
  height integer check (height > 0),
  duration_seconds numeric(8, 2) check (duration_seconds > 0),
  size_bytes bigint check (size_bytes > 0),
  alt_text text,
  credit text,
  rights_status text not null default 'unknown'
    check (rights_status in ('unknown', 'owned', 'licensed', 'permission_given', 'ai_generated', 'mockup')),
  -- Assume people are shown until someone says otherwise (a logo, a landscape).
  needs_consent boolean not null default true,
  poster_media_id uuid references public.media_assets (id) on delete restrict,
  unique (bucket, path),
  check (poster_media_id <> id)
);
alter table public.media_assets enable row level security;
comment on column public.media_assets.rights_status is 'unknown and mockup cannot be published.';

call private.make_publishable(
  'media_assets',
  array['bucket', 'path', 'kind', 'mime_type', 'width', 'height', 'duration_seconds', 'size_bytes',
        'alt_text', 'credit', 'poster_media_id'],
  array['rights_status', 'needs_consent']
);

alter table public.media_assets
  add constraint media_published_is_public check (status <> 'published' or bucket = 'site-media'),
  add constraint media_published_has_rights check (status <> 'published' or rights_status not in ('unknown', 'mockup')),
  add constraint media_published_has_alt_text check (
    status <> 'published' or kind <> 'image' or length(trim(coalesce(alt_text, ''))) > 0
  );

create index media_assets_status_idx on public.media_assets (status);
create index media_assets_poster_idx on public.media_assets (poster_media_id);

create function private.check_media() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status <> 'published' then return new; end if;
  if old.status = 'published' and (new.bucket, new.path) is distinct from (old.bucket, old.path) then
    raise exception 'An approved file cannot be swapped. Add the new file as a new record.' using errcode = '42501';
  end if;
  if old.status <> 'published' and not exists (
    select 1 from storage.objects o where o.bucket_id = new.bucket and o.name = new.path
  ) then
    raise exception 'The file is not in the "site-media" bucket yet. Copy it there before publishing.' using errcode = '23514';
  end if;
  if new.needs_consent and not private.consent_is_valid('media_assets', new.id) then
    raise exception 'This file needs valid consent before it can be published' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger b_check_media before update on public.media_assets
  for each row execute function private.check_media();

-- ---------------------------------------------------------------------------
-- 05  Organisation, contacts, partners, services and locations
-- ---------------------------------------------------------------------------

create table public.organisation_settings (
  id uuid primary key default gen_random_uuid(),
  -- There is only ever one row.
  is_only_row boolean not null default true unique check (is_only_row),
  name text not null,
  tagline text,
  descriptor text,
  mission text,
  background text,
  footer_text text
);
alter table public.organisation_settings enable row level security;
call private.make_publishable(
  'organisation_settings',
  array['name', 'tagline', 'descriptor', 'mission', 'background', 'footer_text']
);

create table public.contact_channels (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in
    ('whatsapp', 'phone', 'email', 'address', 'facebook', 'instagram', 'x', 'youtube', 'other')),
  label text not null,
  value text,
  url public.link_target,
  is_primary boolean not null default false,
  sort_order integer not null default 0
);
alter table public.contact_channels enable row level security;
call private.make_publishable('contact_channels', array['kind', 'label', 'value', 'url', 'is_primary', 'sort_order']);
alter table public.contact_channels
  add constraint contact_published_has_detail check (status <> 'published' or value is not null or url is not null);
create index contact_channels_status_idx on public.contact_channels (status, sort_order);
create unique index contact_channels_one_primary_idx on public.contact_channels (kind) where is_primary;

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null,
  type text check (type in ('company', 'university', 'government', 'ngo', 'sports_organisation', 'other')),
  website_url public.link_target,
  permission_confirmed_at timestamptz,
  sort_order integer not null default 0
);
alter table public.partners enable row level security;
call private.make_publishable(
  'partners', array['slug', 'name', 'type', 'website_url', 'sort_order'], array['permission_confirmed_at']
);
alter table public.partners
  add constraint partner_published_has_permission check (status <> 'published' or permission_confirmed_at is not null);
create index partners_status_idx on public.partners (status, sort_order);
comment on column public.partners.permission_confirmed_at is 'When the organisation agreed to its name and logo being shown.';

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null,
  summary text,
  description text,
  audiences text[] not null default '{}',
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  sort_order integer not null default 0
);
alter table public.services enable row level security;
call private.make_publishable(
  'services',
  array['slug', 'name', 'summary', 'description', 'audiences', 'time_scope', 'unconfirmed_details', 'sort_order']
);
alter table public.services
  add constraint service_published_has_time_scope check (status <> 'published' or time_scope is not null);
create index services_status_idx on public.services (status, sort_order);
comment on column public.services.time_scope is 'Leave empty while unknown; required to publish.';
comment on column public.services.unconfirmed_details is 'Shown to the public, e.g. "Prices": what DMT has not confirmed yet.';

-- A region (Kedah) or a place in one (the gym at AIU).
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null,
  kind text not null check (kind in ('region', 'gym', 'academy', 'venue')),
  parent_id uuid references public.locations (id) on delete restrict,
  host_partner_id uuid references public.partners (id) on delete restrict,
  state text,
  city text,
  address text,
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),
  show_on_map boolean not null default false,
  summary text,
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  sort_order integer not null default 0,
  check ((latitude is null) = (longitude is null)),
  check (not show_on_map or latitude is not null),
  check (kind <> 'region' or parent_id is null)
);
alter table public.locations enable row level security;
call private.make_publishable(
  'locations',
  array['slug', 'name', 'kind', 'parent_id', 'host_partner_id', 'state', 'city', 'address', 'latitude', 'longitude',
        'show_on_map', 'summary', 'time_scope', 'unconfirmed_details', 'sort_order']
);
alter table public.locations
  add constraint location_published_has_time_scope check (status <> 'published' or time_scope is not null);
create index locations_status_idx on public.locations (status, sort_order);
create index locations_parent_idx on public.locations (parent_id);
create index locations_host_partner_idx on public.locations (host_partner_id);

-- A place's parent is a region. Regions have none, so there can be no loops.
create function private.check_location() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.locations l where l.id = new.parent_id and l.kind = 'region'
  ) then
    raise exception 'The parent of a location must be a region' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and old.kind = 'region' and new.kind <> 'region' and exists (
    select 1 from public.locations l where l.parent_id = new.id
  ) then
    raise exception 'This region has places in it' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger b_check_location before insert or update on public.locations
  for each row execute function private.check_location();

-- Which service runs at which location.
create table public.service_locations (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete restrict,
  location_id uuid not null references public.locations (id) on delete restrict,
  note text,
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  unique (service_id, location_id)
);
alter table public.service_locations enable row level security;
call private.make_publishable(
  'service_locations', array['service_id', 'location_id', 'note', 'time_scope', 'unconfirmed_details']
);
alter table public.service_locations
  add constraint service_location_published_has_time_scope check (status <> 'published' or time_scope is not null);
create index service_locations_status_idx on public.service_locations (status);
create index service_locations_location_idx on public.service_locations (location_id);

-- ---------------------------------------------------------------------------
-- 06  Academy, impact figures, success stories and partnerships
-- ---------------------------------------------------------------------------

create table public.academy_programmes (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null,
  summary text,
  description text,
  audience text,
  duration_text text,
  partner_id uuid references public.partners (id) on delete restrict,
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  sort_order integer not null default 0
);
alter table public.academy_programmes enable row level security;
call private.make_publishable(
  'academy_programmes',
  array['slug', 'name', 'summary', 'description', 'audience', 'duration_text', 'partner_id', 'time_scope',
        'unconfirmed_details', 'sort_order']
);
alter table public.academy_programmes
  add constraint programme_published_has_time_scope check (status <> 'published' or time_scope is not null);
create index academy_programmes_status_idx on public.academy_programmes (status, sort_order);
create index academy_programmes_partner_idx on public.academy_programmes (partner_id);

-- One batch of a programme, past or future.
create table public.academy_intakes (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.academy_programmes (id) on delete restrict,
  location_id uuid references public.locations (id) on delete restrict,
  batch_label text not null,
  starts_on date,
  ends_on date,
  date_label text,
  enrolment_status text not null default 'not_announced'
    check (enrolment_status in ('not_announced', 'open', 'closed')),
  participant_count integer check (participant_count >= 0),
  summary text,
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  unique (programme_id, batch_label),
  check (ends_on >= starts_on),
  check (not (enrolment_status = 'open' and time_scope is not distinct from 'historical'))
);
alter table public.academy_intakes enable row level security;
call private.make_publishable(
  'academy_intakes',
  array['programme_id', 'location_id', 'batch_label', 'starts_on', 'ends_on', 'date_label', 'enrolment_status',
        'participant_count', 'summary', 'time_scope', 'unconfirmed_details']
);
alter table public.academy_intakes
  add constraint intake_published_has_time_scope check (status <> 'published' or time_scope is not null);
create index academy_intakes_status_idx on public.academy_intakes (status, starts_on);
create index academy_intakes_location_idx on public.academy_intakes (location_id);

-- One row per figure, wherever the website shows it.
create table public.impact_stats (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  label text not null,
  value numeric,
  suffix text,
  basis text,
  period_label text,
  as_of date,
  sort_order integer not null default 0
);
alter table public.impact_stats enable row level security;
call private.make_publishable(
  'impact_stats', array['slug', 'label', 'value', 'suffix', 'basis', 'period_label', 'as_of', 'sort_order']
);
alter table public.impact_stats
  add constraint stat_published_has_value check (status <> 'published' or value is not null);
create index impact_stats_status_idx on public.impact_stats (status, sort_order);
comment on column public.impact_stats.basis is 'How the figure was counted, in words the public can read.';

-- Beneficiary stories. Publishing needs consent (private.consent_records).
create table public.success_stories (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null,
  display_name text,
  category text check (category in ('employment', 'further_education', 'athlete_development', 'other')),
  summary text,
  body text,
  quote text,
  programme_id uuid references public.academy_programmes (id) on delete restrict,
  location_id uuid references public.locations (id) on delete restrict,
  sort_order integer not null default 0
);
alter table public.success_stories enable row level security;
call private.make_publishable(
  'success_stories',
  array['slug', 'title', 'display_name', 'category', 'summary', 'body', 'quote', 'programme_id', 'location_id', 'sort_order']
);
create index success_stories_status_idx on public.success_stories (status, sort_order);
create index success_stories_programme_idx on public.success_stories (programme_id);
create index success_stories_location_idx on public.success_stories (location_id);
comment on column public.success_stories.display_name is 'The name the person agreed to show. Not necessarily their real name.';

create function private.check_story() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'published' and not private.consent_is_valid('success_stories', new.id) then
    raise exception 'This story needs valid consent before it can be published' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger b_check_story before update on public.success_stories
  for each row execute function private.check_story();

-- Work done with a partner.
create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete restrict,
  service_id uuid references public.services (id) on delete restrict,
  location_id uuid references public.locations (id) on delete restrict,
  title text not null,
  summary text,
  starts_on date,
  ends_on date,
  date_label text,
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  check (ends_on >= starts_on)
);
alter table public.partnerships enable row level security;
call private.make_publishable(
  'partnerships',
  array['partner_id', 'service_id', 'location_id', 'title', 'summary', 'starts_on', 'ends_on', 'date_label',
        'time_scope', 'unconfirmed_details', 'is_featured', 'sort_order']
);
alter table public.partnerships
  add constraint partnership_published_has_time_scope check (status <> 'published' or time_scope is not null);
create index partnerships_status_idx on public.partnerships (status, sort_order);
create index partnerships_partner_idx on public.partnerships (partner_id);
create index partnerships_service_idx on public.partnerships (service_id);
create index partnerships_location_idx on public.partnerships (location_id);

-- ---------------------------------------------------------------------------
-- 07  News and Get Involved
-- ---------------------------------------------------------------------------

create table public.article_categories (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.article_categories enable row level security;
create trigger set_updated_at before update on public.article_categories
  for each row execute function private.set_updated_at();

-- A plain list of labels, so it has no drafts: approvers keep it.
create policy visitors_read on public.article_categories for select to anon using (true);
create policy staff_read on public.article_categories for select to authenticated using ((select private.is_staff()));
create policy approvers_insert on public.article_categories for insert to authenticated
  with check ((select private.is_approver()));
create policy approvers_update on public.article_categories for update to authenticated
  using ((select private.is_approver())) with check ((select private.is_approver()));
create policy approvers_delete on public.article_categories for delete to authenticated
  using ((select private.is_approver()));
revoke all on public.article_categories from public, anon, authenticated, service_role;
grant select on public.article_categories to anon;
grant select, delete on public.article_categories to authenticated;
grant insert (slug, name, sort_order), update (slug, name, sort_order) on public.article_categories to authenticated;

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null,
  summary text,
  body text,
  category_id uuid references public.article_categories (id) on delete restrict,
  event_date date,
  -- How much of event_date is known: with "month", only its month and year are.
  date_precision text check (date_precision in ('day', 'month', 'year')),
  date_label text,
  source_url public.link_target,
  partnership_id uuid references public.partnerships (id) on delete restrict,
  location_id uuid references public.locations (id) on delete restrict,
  intake_id uuid references public.academy_intakes (id) on delete restrict,
  sort_order integer not null default 0,
  check ((event_date is null) = (date_precision is null))
);
alter table public.articles enable row level security;
call private.make_publishable(
  'articles',
  array['slug', 'title', 'summary', 'body', 'category_id', 'event_date', 'date_precision', 'date_label', 'source_url',
        'partnership_id', 'location_id', 'intake_id', 'sort_order']
);
create index articles_status_idx on public.articles (status, sort_order);
create index articles_event_date_idx on public.articles (status, event_date desc);
create index articles_category_idx on public.articles (category_id);
create index articles_partnership_idx on public.articles (partnership_id);
create index articles_location_idx on public.articles (location_id);
create index articles_intake_idx on public.articles (intake_id);

create table public.involvement_options (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  title text not null,
  summary text,
  features text[] not null default '{}',
  button_label text,
  enquiry_type public.enquiry_type not null default 'general',
  service_id uuid references public.services (id) on delete restrict,
  sort_order integer not null default 0
);
alter table public.involvement_options enable row level security;
call private.make_publishable(
  'involvement_options',
  array['slug', 'title', 'summary', 'features', 'button_label', 'enquiry_type', 'service_id', 'sort_order']
);
create index involvement_options_status_idx on public.involvement_options (status, sort_order);
create index involvement_options_service_idx on public.involvement_options (service_id);

-- ---------------------------------------------------------------------------
-- 08  Hero slides, their highlights, and editable section copy
-- ---------------------------------------------------------------------------

create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  slug public.slug not null unique,
  chapter_label text not null,
  design text not null default 'neon' check (design in ('neon', 'paper')),
  -- The name of a layout kept in the website's code.
  layout_preset text not null default 'standard' check (layout_preset ~ '^[a-z0-9-]{1,60}$'),
  eyebrow text,
  headline_lead text not null,
  headline_accent text,
  subheadline text,
  primary_label text,
  primary_target public.link_target,
  secondary_label text,
  secondary_target public.link_target,
  secondary_action text not null default 'link' check (secondary_action in ('link', 'play_video')),
  duration_ms integer not null default 4000 check (duration_ms between 2000 and 30000),
  sort_order integer not null default 0,
  check ((primary_label is null) = (primary_target is null)),
  check (secondary_target is null or secondary_label is not null),
  check (secondary_label is null or secondary_target is not null or secondary_action = 'play_video')
);
alter table public.hero_slides enable row level security;
call private.make_publishable(
  'hero_slides',
  array['slug', 'chapter_label', 'design', 'layout_preset', 'eyebrow', 'headline_lead', 'headline_accent',
        'subheadline', 'primary_label', 'primary_target', 'secondary_label', 'secondary_target', 'secondary_action',
        'duration_ms', 'sort_order']
);
create index hero_slides_status_idx on public.hero_slides (status, sort_order);
comment on column public.hero_slides.headline_accent is 'A line break starts a new line of the headline.';

-- The key facts, cards or pillars on a slide. A figure comes from impact_stats, never from the label.
create table public.hero_slide_highlights (
  id uuid primary key default gen_random_uuid(),
  slide_id uuid not null references public.hero_slides (id) on delete cascade,
  impact_stat_id uuid references public.impact_stats (id) on delete restrict,
  label text not null,
  icon_key text check (icon_key ~ '^[a-z0-9-]{1,60}$'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.hero_slide_highlights enable row level security;
create index hero_slide_highlights_slide_idx on public.hero_slide_highlights (slide_id, sort_order);
create index hero_slide_highlights_stat_idx on public.hero_slide_highlights (impact_stat_id);

-- The sub-selects below are themselves filtered by the visitor's own row policies,
-- so "exists" means "exists and is published".
call private.protect_child_table(
  'hero_slide_highlights',
  array['slide_id', 'impact_stat_id', 'label', 'icon_key', 'sort_order'],
  $v$ exists (select 1 from public.hero_slides s where s.id = slide_id)
      and (impact_stat_id is null or exists (select 1 from public.impact_stats i where i.id = impact_stat_id)) $v$,
  '{"slide_id": "hero_slides"}'
);

-- Headings, introductions and calls to action of the website's sections. The
-- website looks them up by key, so a key it doesn't know shows nowhere.
create table public.site_content_blocks (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9_]+(\.[a-z0-9_]+)*$' and length(key) <= 100),
  section text not null,
  eyebrow text,
  headline_lead text,
  headline_accent text,
  body text,
  items text[] not null default '{}',
  primary_label text,
  primary_target public.link_target,
  secondary_label text,
  secondary_target public.link_target,
  sort_order integer not null default 0,
  check ((primary_label is null) = (primary_target is null)),
  check ((secondary_label is null) = (secondary_target is null))
);
alter table public.site_content_blocks enable row level security;
call private.make_publishable(
  'site_content_blocks',
  array['key', 'section', 'eyebrow', 'headline_lead', 'headline_accent', 'body', 'items', 'primary_label',
        'primary_target', 'secondary_label', 'secondary_target', 'sort_order']
);
create index site_content_blocks_status_idx on public.site_content_blocks (status, sort_order);

-- ---------------------------------------------------------------------------
-- 09  Chatbot: guided menu, knowledge entries and their sources
-- ---------------------------------------------------------------------------

create table public.chat_topics (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.chat_topics (id) on delete restrict,
  slug public.slug not null unique,
  label text not null,
  intro text,
  -- Fills the topic from a live table, so a list is never kept twice.
  lists_content text check (lists_content in
    ('services', 'locations', 'academy_programmes', 'impact_stats', 'success_stories', 'partnerships', 'articles',
     'involvement_options', 'contact_channels')),
  sort_order integer not null default 0
);
alter table public.chat_topics enable row level security;
call private.make_publishable('chat_topics', array['parent_id', 'slug', 'label', 'intro', 'lists_content', 'sort_order']);
create index chat_topics_status_idx on public.chat_topics (status, sort_order);
create index chat_topics_parent_idx on public.chat_topics (parent_id);

-- Two levels: topics and subtopics.
create function private.check_chat_topic() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.parent_id is null then return new; end if;
  if new.parent_id = new.id
     or not exists (select 1 from public.chat_topics t where t.id = new.parent_id and t.parent_id is null)
     or exists (select 1 from public.chat_topics t where t.parent_id = new.id) then
    raise exception 'A subtopic belongs to a main topic and has no subtopics of its own' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger b_check_chat_topic before insert or update on public.chat_topics
  for each row execute function private.check_chat_topic();

-- Questions and answers that no other table covers. An entry may have its own
-- answer, or point to the records that answer it, or both.
create table public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.chat_topics (id) on delete restrict,
  question text not null,
  answer text,
  keywords text[] not null default '{}',
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  sort_order integer not null default 0
);
alter table public.knowledge_entries enable row level security;
call private.make_publishable(
  'knowledge_entries',
  array['topic_id', 'question', 'answer', 'keywords', 'time_scope', 'unconfirmed_details', 'sort_order']
);
create index knowledge_entries_status_idx on public.knowledge_entries (status, sort_order);
create index knowledge_entries_topic_idx on public.knowledge_entries (topic_id);

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.knowledge_entries (id) on delete cascade,
  service_id uuid references public.services (id) on delete restrict,
  location_id uuid references public.locations (id) on delete restrict,
  programme_id uuid references public.academy_programmes (id) on delete restrict,
  intake_id uuid references public.academy_intakes (id) on delete restrict,
  stat_id uuid references public.impact_stats (id) on delete restrict,
  story_id uuid references public.success_stories (id) on delete restrict,
  partner_id uuid references public.partners (id) on delete restrict,
  partnership_id uuid references public.partnerships (id) on delete restrict,
  article_id uuid references public.articles (id) on delete restrict,
  option_id uuid references public.involvement_options (id) on delete restrict,
  source_url public.link_target,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint knowledge_source_is_one_record check (num_nonnulls(
    service_id, location_id, programme_id, intake_id, stat_id, story_id, partner_id, partnership_id, article_id,
    option_id, source_url
  ) = 1),
  constraint knowledge_source_once_per_entry unique nulls not distinct (
    entry_id, service_id, location_id, programme_id, intake_id, stat_id, story_id, partner_id, partnership_id,
    article_id, option_id, source_url
  )
);
alter table public.knowledge_sources enable row level security;
create index knowledge_sources_service_idx on public.knowledge_sources (service_id);
create index knowledge_sources_location_idx on public.knowledge_sources (location_id);
create index knowledge_sources_programme_idx on public.knowledge_sources (programme_id);
create index knowledge_sources_intake_idx on public.knowledge_sources (intake_id);
create index knowledge_sources_stat_idx on public.knowledge_sources (stat_id);
create index knowledge_sources_story_idx on public.knowledge_sources (story_id);
create index knowledge_sources_partner_idx on public.knowledge_sources (partner_id);
create index knowledge_sources_partnership_idx on public.knowledge_sources (partnership_id);
create index knowledge_sources_article_idx on public.knowledge_sources (article_id);
create index knowledge_sources_option_idx on public.knowledge_sources (option_id);

call private.protect_child_table(
  'knowledge_sources',
  array['entry_id', 'service_id', 'location_id', 'programme_id', 'intake_id', 'stat_id', 'story_id', 'partner_id',
        'partnership_id', 'article_id', 'option_id', 'source_url'],
  $v$ exists (select 1 from public.knowledge_entries e where e.id = entry_id) $v$,
  '{"entry_id": "knowledge_entries"}'
);

create function private.check_knowledge_entry() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'published' and length(trim(coalesce(new.answer, ''))) = 0
     and not exists (select 1 from public.knowledge_sources s where s.entry_id = new.id) then
    raise exception 'An entry needs an answer, or at least one source, before it can be published' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger b_check_knowledge_entry before update on public.knowledge_entries
  for each row execute function private.check_knowledge_entry();

-- ---------------------------------------------------------------------------
-- 10  Where media is used, consent records, and proposed changes to live content
-- ---------------------------------------------------------------------------

create table public.media_links (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media_assets (id) on delete restrict,
  hero_slide_id uuid references public.hero_slides (id) on delete cascade,
  content_block_id uuid references public.site_content_blocks (id) on delete cascade,
  service_id uuid references public.services (id) on delete cascade,
  location_id uuid references public.locations (id) on delete cascade,
  programme_id uuid references public.academy_programmes (id) on delete cascade,
  intake_id uuid references public.academy_intakes (id) on delete cascade,
  story_id uuid references public.success_stories (id) on delete cascade,
  partner_id uuid references public.partners (id) on delete cascade,
  partnership_id uuid references public.partnerships (id) on delete cascade,
  article_id uuid references public.articles (id) on delete cascade,
  option_id uuid references public.involvement_options (id) on delete cascade,
  role text not null default 'cover' check (role in ('cover', 'cover_mobile', 'gallery', 'logo', 'video', 'video_mobile')),
  caption text,
  -- What to keep in frame when cropped, by the website's own names: {"desktop": "50% 30%"}
  focal_points jsonb not null default '{}' check (jsonb_typeof(focal_points) = 'object'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_link_has_one_owner check (num_nonnulls(
    hero_slide_id, content_block_id, service_id, location_id, programme_id, intake_id, story_id, partner_id,
    partnership_id, article_id, option_id
  ) = 1)
);
alter table public.media_links enable row level security;

-- One cover, one logo and so on for each owner; a gallery has as many as it likes.
create unique index media_links_one_per_role_idx on public.media_links (
  role, hero_slide_id, content_block_id, service_id, location_id, programme_id, intake_id, story_id, partner_id,
  partnership_id, article_id, option_id
) nulls not distinct where role <> 'gallery';
create index media_links_media_idx on public.media_links (media_id);
create index media_links_hero_slide_idx on public.media_links (hero_slide_id);
create index media_links_content_block_idx on public.media_links (content_block_id);
create index media_links_service_idx on public.media_links (service_id);
create index media_links_location_idx on public.media_links (location_id);
create index media_links_programme_idx on public.media_links (programme_id);
create index media_links_intake_idx on public.media_links (intake_id);
create index media_links_story_idx on public.media_links (story_id);
create index media_links_partner_idx on public.media_links (partner_id);
create index media_links_partnership_idx on public.media_links (partnership_id);
create index media_links_article_idx on public.media_links (article_id);
create index media_links_option_idx on public.media_links (option_id);

-- Visitors see a link when both its file and its owner are published (the
-- sub-selects are filtered by the visitor's own row policies).
call private.protect_child_table(
  'media_links',
  array['media_id', 'hero_slide_id', 'content_block_id', 'service_id', 'location_id', 'programme_id', 'intake_id',
        'story_id', 'partner_id', 'partnership_id', 'article_id', 'option_id', 'role', 'caption', 'focal_points',
        'sort_order'],
  $v$ exists (select 1 from public.media_assets x where x.id = media_id) and (
      exists (select 1 from public.hero_slides x where x.id = hero_slide_id)
      or exists (select 1 from public.site_content_blocks x where x.id = content_block_id)
      or exists (select 1 from public.services x where x.id = service_id)
      or exists (select 1 from public.locations x where x.id = location_id)
      or exists (select 1 from public.academy_programmes x where x.id = programme_id)
      or exists (select 1 from public.academy_intakes x where x.id = intake_id)
      or exists (select 1 from public.success_stories x where x.id = story_id)
      or exists (select 1 from public.partners x where x.id = media_links.partner_id)
      or exists (select 1 from public.partnerships x where x.id = partnership_id)
      or exists (select 1 from public.articles x where x.id = article_id)
      or exists (select 1 from public.involvement_options x where x.id = option_id)
  ) $v$,
  '{"hero_slide_id": "hero_slides", "content_block_id": "site_content_blocks", "service_id": "services",
    "location_id": "locations", "programme_id": "academy_programmes", "intake_id": "academy_intakes",
    "story_id": "success_stories", "partner_id": "partners", "partnership_id": "partnerships",
    "article_id": "articles", "option_id": "involvement_options"}'
);

-- Proof that someone agreed to a story or a photo. Private: approvers learn whether
-- consent is valid, not what the document says.
create table private.consent_records (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references public.success_stories (id) on delete restrict,
  media_id uuid references public.media_assets (id) on delete restrict,
  obtained_at date not null,
  given_by_guardian boolean not null default false,
  scope text not null check (length(trim(scope)) > 0),
  expires_on date,
  withdrawn_at timestamptz,
  -- The signed form's path in the "consent-documents" bucket.
  evidence_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consent_is_for_one_record check (num_nonnulls(story_id, media_id) = 1),
  check (expires_on >= obtained_at)
);
alter table private.consent_records enable row level security;
create index consent_records_story_idx on private.consent_records (story_id);
create index consent_records_media_idx on private.consent_records (media_id);
create trigger set_updated_at before update on private.consent_records
  for each row execute function private.set_updated_at();
comment on table private.consent_records is 'One row per person. If any person''s consent is withdrawn or has run out, the record is not publishable. Renew by updating that person''s row.';

-- At least one person agreed, and nobody's consent is withdrawn or out of date.
create function private.consent_is_valid(p_entity_type text, p_entity_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(bool_and(
    c.withdrawn_at is null and c.obtained_at <= private.today() and (c.expires_on is null or c.expires_on >= private.today())
  ), false)
  from private.consent_records c
  where (p_entity_type = 'success_stories' and c.story_id = p_entity_id)
     or (p_entity_type = 'media_assets' and c.media_id = p_entity_id)
$$;

-- An editor's proposed change to a published record. The live version stays up
-- until an approver applies it with approve_revision().
create table public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  -- The version the change was written against (the record's updated_at).
  base_updated_at timestamptz not null,
  -- Column names and their new values: {"summary": "..."}
  changes jsonb not null check (jsonb_typeof(changes) = 'object' and changes <> '{}'),
  note text,
  state text not null default 'proposed' check (state in ('proposed', 'approved', 'rejected', 'withdrawn')),
  created_by uuid references private.staff_profiles (id) on delete restrict,
  reviewed_by uuid references private.staff_profiles (id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.content_revisions enable row level security;
create index content_revisions_state_idx on public.content_revisions (state, created_at);
create index content_revisions_entity_idx on public.content_revisions (entity_type, entity_id);
create trigger set_updated_at before update on public.content_revisions
  for each row execute function private.set_updated_at();

create policy staff_read on public.content_revisions for select to authenticated using ((select private.is_staff()));
create policy staff_insert on public.content_revisions for insert to authenticated
  with check ((select private.is_editor()) and state = 'proposed' and created_by = (select auth.uid()));
revoke all on public.content_revisions from public, anon, authenticated, service_role;
grant select on public.content_revisions to authenticated;
grant insert (entity_type, entity_id, base_updated_at, changes, note) on public.content_revisions to authenticated;
-- No update or delete: what happens to a proposal next goes through the functions in 11.

-- Is this the name of a table with the publishing columns?
create function private.is_content_table(p_entity_type text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    join pg_catalog.pg_attribute a on a.attrelid = c.oid and a.attname = 'verified_by' and not a.attisdropped
    where n.nspname = 'public' and c.relkind = 'r' and c.relname = p_entity_type
  )
$$;

create function private.check_revision() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_status public.publication_status;
  v_not_allowed text;
begin
  new.state := 'proposed';
  new.created_by := private.current_staff_id();
  new.reviewed_by := null;
  new.reviewed_at := null;

  if not private.is_content_table(new.entity_type) then
    raise exception 'Unknown content type: %', new.entity_type using errcode = '23514';
  end if;
  execute format('select status from public.%I where id = $1', new.entity_type) into v_status using new.entity_id;
  if v_status is distinct from 'published' then
    raise exception 'Changes are proposed for published records. Edit a draft directly.' using errcode = '23514';
  end if;

  -- Only the columns staff may write themselves: never the status or the stamps.
  select string_agg(k, ', ') into v_not_allowed
  from jsonb_object_keys(new.changes) k
  where not exists (
    select 1 from pg_catalog.pg_attribute a
    where a.attrelid = format('public.%I', new.entity_type)::regclass and a.attname = k
      and a.attnum > 0 and not a.attisdropped
      and has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')
  );
  if v_not_allowed is not null then
    raise exception 'These fields cannot be changed: %', v_not_allowed using errcode = '42501';
  end if;
  return new;
end
$$;
create trigger b_check_revision before insert on public.content_revisions
  for each row execute function private.check_revision();

-- ---------------------------------------------------------------------------
-- 11  Workflow: the only way to change a record's status
-- ---------------------------------------------------------------------------

create function private.require_content_table(p_entity_type text) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_content_table(p_entity_type) then
    raise exception 'Unknown content type: %', p_entity_type using errcode = '23514';
  end if;
end
$$;

-- Locks a record and checks it is still the version the person was looking at.
create function private.lock_version(p_entity_type text, p_entity_id uuid, p_expected_updated_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_updated_at timestamptz;
begin
  execute format('select updated_at from public.%I where id = $1 for update', p_entity_type)
    into v_updated_at using p_entity_id;
  if v_updated_at is null then
    raise exception 'Record not found' using errcode = 'P0002';
  end if;
  if p_expected_updated_at is null or v_updated_at <> p_expected_updated_at then
    raise exception 'This record has changed since you opened it. Review the latest version first.' using errcode = '23514';
  end if;
end
$$;

create function private.set_status(p_entity_type text, p_entity_id uuid, p_status public.publication_status) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  execute format('update public.%I set status = $1 where id = $2 and status <> $1', p_entity_type)
    using p_status, p_entity_id;
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'Record not found, or already %', p_status using errcode = 'P0002';
  end if;
end
$$;

create function private.submit_for_review(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_editor() then
    raise exception 'Only staff can submit content for review' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  perform private.set_status(p_entity_type, p_entity_id, 'in_review');
end
$$;

-- From in_review (any staff) or archived (approvers); the trigger decides.
create function private.return_to_draft(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_editor() then
    raise exception 'Only staff can return content to draft' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  perform private.set_status(p_entity_type, p_entity_id, 'draft');
end
$$;

create function private.publish_content(p_entity_type text, p_entity_id uuid, p_expected_updated_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_approver() then
    raise exception 'Only an approver can publish' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  perform private.lock_version(p_entity_type, p_entity_id, p_expected_updated_at);
  perform private.set_status(p_entity_type, p_entity_id, 'published');
end
$$;

-- Is a file shown by anything that is live?
create function private.media_is_in_use(p_media_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.media_links l
    where l.media_id = p_media_id and (
      exists (select 1 from public.hero_slides x where x.id = l.hero_slide_id and x.status = 'published')
      or exists (select 1 from public.site_content_blocks x where x.id = l.content_block_id and x.status = 'published')
      or exists (select 1 from public.services x where x.id = l.service_id and x.status = 'published')
      or exists (select 1 from public.locations x where x.id = l.location_id and x.status = 'published')
      or exists (select 1 from public.academy_programmes x where x.id = l.programme_id and x.status = 'published')
      or exists (select 1 from public.academy_intakes x where x.id = l.intake_id and x.status = 'published')
      or exists (select 1 from public.success_stories x where x.id = l.story_id and x.status = 'published')
      or exists (select 1 from public.partners x where x.id = l.partner_id and x.status = 'published')
      or exists (select 1 from public.partnerships x where x.id = l.partnership_id and x.status = 'published')
      or exists (select 1 from public.articles x where x.id = l.article_id and x.status = 'published')
      or exists (select 1 from public.involvement_options x where x.id = l.option_id and x.status = 'published')
    )
  ) or exists (
    select 1 from public.media_assets m where m.poster_media_id = p_media_id and m.status = 'published'
  )
$$;

create function private.archive_content(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_approver() then
    raise exception 'Only an approver can archive' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  if p_entity_type = 'media_assets' and private.media_is_in_use(p_entity_id) then
    raise exception 'This file is shown by published content. Replace it there first.' using errcode = '23514';
  end if;
  perform private.set_status(p_entity_type, p_entity_id, 'archived');
end
$$;

-- Applies an editor's proposal to the live record.
create function private.approve_revision(p_revision_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_revision public.content_revisions;
  v_columns text;
begin
  if not private.is_approver() then
    raise exception 'Only an approver can apply a proposed change' using errcode = '42501';
  end if;
  select * into v_revision from public.content_revisions r where r.id = p_revision_id for update;
  if v_revision.id is null or v_revision.state <> 'proposed' then
    raise exception 'There is no open proposal with that id' using errcode = 'P0002';
  end if;
  perform private.require_content_table(v_revision.entity_type);
  perform private.lock_version(v_revision.entity_type, v_revision.entity_id, v_revision.base_updated_at);

  -- The column names were checked when it was proposed (private.check_revision) and
  -- proposals cannot be edited, so only columns staff may write get this far.
  select string_agg(quote_ident(k), ', ') into v_columns from jsonb_object_keys(v_revision.changes) k;
  perform set_config('private.revision_author', v_revision.created_by::text, true);
  execute format(
    'update public.%1$I set (%2$s) = (select %2$s from jsonb_populate_record(null::public.%1$I, $1)) where id = $2',
    v_revision.entity_type, v_columns
  ) using v_revision.changes, v_revision.entity_id;
  perform set_config('private.revision_author', '', true);

  update public.content_revisions
  set state = 'approved', reviewed_by = private.current_staff_id(), reviewed_at = now()
  where id = p_revision_id;
end
$$;

create function private.reject_revision(p_revision_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_approver() then
    raise exception 'Only an approver can reject a proposed change' using errcode = '42501';
  end if;
  update public.content_revisions
  set state = 'rejected', reviewed_by = private.current_staff_id(), reviewed_at = now()
  where id = p_revision_id and state = 'proposed';
  if not found then raise exception 'There is no open proposal with that id' using errcode = 'P0002'; end if;
  perform private.log_action('reject_revision', 'content_revisions', p_revision_id);
end
$$;

create function private.withdraw_revision(p_revision_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.content_revisions
  set state = 'withdrawn'
  where id = p_revision_id and state = 'proposed' and created_by = private.current_staff_id();
  if not found then raise exception 'You have no open proposal with that id' using errcode = '42501'; end if;
end
$$;

-- Consent -------------------------------------------------------------------

-- Adds a person's consent (p_id empty), or renews it (p_id of their row).
create function private.save_consent(
  p_entity_type text, p_entity_id uuid, p_obtained_at date, p_scope text,
  p_given_by_guardian boolean, p_expires_on date, p_evidence_path text, p_id uuid
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not private.can_manage_consent() then
    raise exception 'You do not have access to consent records' using errcode = '42501';
  end if;
  if p_entity_type not in ('success_stories', 'media_assets') then
    raise exception 'Consent is recorded for stories and media' using errcode = '23514';
  end if;

  if p_id is null then
    insert into private.consent_records (story_id, media_id, obtained_at, scope, given_by_guardian, expires_on, evidence_path)
    values (
      case when p_entity_type = 'success_stories' then p_entity_id end,
      case when p_entity_type = 'media_assets' then p_entity_id end,
      p_obtained_at, p_scope, p_given_by_guardian, p_expires_on, p_evidence_path
    ) returning id into v_id;
  else
    update private.consent_records c
    set obtained_at = p_obtained_at, scope = p_scope, given_by_guardian = p_given_by_guardian,
        expires_on = p_expires_on, evidence_path = p_evidence_path, withdrawn_at = null
    where c.id = p_id and coalesce(c.story_id, c.media_id) = p_entity_id
    returning c.id into v_id;
    if v_id is null then raise exception 'Consent record not found' using errcode = 'P0002'; end if;
  end if;
  perform private.log_action(
    case when p_id is null then 'record_consent' else 'renew_consent' end, p_entity_type, p_entity_id, false,
    jsonb_build_object('consent_id', v_id)
  );
  return v_id;
end
$$;

-- Takes a story or file offline because its consent ended, whatever else uses it.
create function private.archive_for_consent(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform set_config('private.consent_ended', 'on', true);
  execute format('update public.%I set status = ''archived'' where id = $1 and status = ''published''', p_entity_type)
    using p_entity_id;
  perform set_config('private.consent_ended', '', true);
end
$$;

create function private.withdraw_consent(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_record private.consent_records;
begin
  if not private.can_manage_consent() then
    raise exception 'You do not have access to consent records' using errcode = '42501';
  end if;
  update private.consent_records c set withdrawn_at = now()
  where c.id = p_id and c.withdrawn_at is null returning * into v_record;
  if v_record.id is null then raise exception 'Consent record not found' using errcode = 'P0002'; end if;

  if v_record.story_id is not null then
    perform private.log_action('withdraw_consent', 'success_stories', v_record.story_id, false, jsonb_build_object('consent_id', p_id));
    perform private.archive_for_consent('success_stories', v_record.story_id);
  else
    perform private.log_action('withdraw_consent', 'media_assets', v_record.media_id, false, jsonb_build_object('consent_id', p_id));
    perform private.archive_for_consent('media_assets', v_record.media_id);
  end if;
end
$$;

create function private.list_consent(p_entity_type text, p_entity_id uuid)
returns table (
  id uuid, obtained_at date, given_by_guardian boolean, scope text, expires_on date,
  withdrawn_at timestamptz, evidence_path text, created_at timestamptz
)
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.can_manage_consent() then
    raise exception 'You do not have access to consent records' using errcode = '42501';
  end if;
  perform private.log_action('view_consent', p_entity_type, p_entity_id);
  return query
    select c.id, c.obtained_at, c.given_by_guardian, c.scope, c.expires_on, c.withdrawn_at, c.evidence_path, c.created_at
    from private.consent_records c
    where (p_entity_type = 'success_stories' and c.story_id = p_entity_id)
       or (p_entity_type = 'media_assets' and c.media_id = p_entity_id)
    order by c.created_at;
end
$$;

-- For approvers and editors: valid or not, and nothing else.
create function private.check_consent(p_entity_type text, p_entity_id uuid) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_staff() then raise exception 'Staff only' using errcode = '42501'; end if;
  return private.consent_is_valid(p_entity_type, p_entity_id);
end
$$;

-- What the API reaches ------------------------------------------------------

create function public.submit_for_review(p_entity_type text, p_entity_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.submit_for_review(p_entity_type, p_entity_id) $$;

create function public.return_to_draft(p_entity_type text, p_entity_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.return_to_draft(p_entity_type, p_entity_id) $$;

create function public.publish_content(p_entity_type text, p_entity_id uuid, p_expected_updated_at timestamptz) returns void
language sql security invoker set search_path = ''
as $$ select private.publish_content(p_entity_type, p_entity_id, p_expected_updated_at) $$;

create function public.archive_content(p_entity_type text, p_entity_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.archive_content(p_entity_type, p_entity_id) $$;

create function public.approve_revision(p_revision_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.approve_revision(p_revision_id) $$;

create function public.reject_revision(p_revision_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.reject_revision(p_revision_id) $$;

create function public.withdraw_revision(p_revision_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.withdraw_revision(p_revision_id) $$;

create function public.save_consent(
  p_entity_type text, p_entity_id uuid, p_obtained_at date, p_scope text,
  p_given_by_guardian boolean default false, p_expires_on date default null,
  p_evidence_path text default null, p_id uuid default null
) returns uuid
language sql security invoker set search_path = ''
as $$
  select private.save_consent(p_entity_type, p_entity_id, p_obtained_at, p_scope, p_given_by_guardian, p_expires_on, p_evidence_path, p_id)
$$;

create function public.withdraw_consent(p_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.withdraw_consent(p_id) $$;

create function public.list_consent(p_entity_type text, p_entity_id uuid)
returns table (
  id uuid, obtained_at date, given_by_guardian boolean, scope text, expires_on date,
  withdrawn_at timestamptz, evidence_path text, created_at timestamptz
)
language sql security invoker set search_path = ''
as $$ select * from private.list_consent(p_entity_type, p_entity_id) $$;

create function public.check_consent(p_entity_type text, p_entity_id uuid) returns boolean
language sql stable security invoker set search_path = ''
as $$ select private.check_consent(p_entity_type, p_entity_id) $$;

grant execute on function
  private.submit_for_review(text, uuid), public.submit_for_review(text, uuid),
  private.return_to_draft(text, uuid), public.return_to_draft(text, uuid),
  private.publish_content(text, uuid, timestamptz), public.publish_content(text, uuid, timestamptz),
  private.archive_content(text, uuid), public.archive_content(text, uuid),
  private.approve_revision(uuid), public.approve_revision(uuid),
  private.reject_revision(uuid), public.reject_revision(uuid),
  private.withdraw_revision(uuid), public.withdraw_revision(uuid),
  private.save_consent(text, uuid, date, text, boolean, date, text, uuid),
  public.save_consent(text, uuid, date, text, boolean, date, text, uuid),
  private.withdraw_consent(uuid), public.withdraw_consent(uuid),
  private.list_consent(text, uuid), public.list_consent(text, uuid),
  private.check_consent(text, uuid), public.check_consent(text, uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- 12  Enquiries, retention, rate limits and chatbot usage
-- ---------------------------------------------------------------------------

create table private.enquiries (
  id uuid primary key default gen_random_uuid(),
  type public.enquiry_type not null,
  name text not null check (length(trim(name)) between 1 and 120),
  email text check (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (length(phone) <= 30 and phone ~ '^[0-9+() .-]{6,}$'),
  organisation text check (length(organisation) <= 200),
  message text not null check (length(trim(message)) between 1 and 4000),
  service_id uuid references public.services (id) on delete set null,
  programme_id uuid references public.academy_programmes (id) on delete set null,
  location_id uuid references public.locations (id) on delete set null,
  option_id uuid references public.involvement_options (id) on delete set null,
  -- When the sender agreed to the privacy notice.
  consent_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed', 'spam')),
  assigned_to uuid references private.staff_profiles (id) on delete set null,
  staff_notes text,
  closed_at timestamptz,
  -- Keeps an enquiry past its retention period (a complaint, a dispute).
  legal_hold boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enquiry_has_a_reply_address check (email is not null or phone is not null)
);
alter table private.enquiries enable row level security;
create index enquiries_status_idx on private.enquiries (status, created_at desc);
create index enquiries_assigned_idx on private.enquiries (assigned_to);
create index enquiries_service_idx on private.enquiries (service_id);
create index enquiries_programme_idx on private.enquiries (programme_id);
create index enquiries_location_idx on private.enquiries (location_id);
create index enquiries_option_idx on private.enquiries (option_id);

create function private.stamp_enquiry() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  if new.status = 'closed' then
    new.closed_at := coalesce(old.closed_at, now());
  else
    new.closed_at := null;
  end if;
  return new;
end
$$;
create trigger stamp_enquiry before update on private.enquiries
  for each row execute function private.stamp_enquiry();

-- How long private data is kept. An admin changes these; the daily job applies them.
create table private.retention_policies (
  data_type text primary key,
  description text not null,
  keep_days integer not null check (keep_days between 1 and 3650),
  counts_from text not null,
  is_active boolean not null,
  updated_by uuid references private.staff_profiles (id) on delete restrict,
  updated_at timestamptz not null default now()
);
alter table private.retention_policies enable row level security;

-- Suggested periods. The enquiry ones stay off until DMT confirms them.
insert into private.retention_policies (data_type, description, keep_days, counts_from, is_active) values
  ('enquiries_closed', 'Closed enquiries', 365, 'the day it was closed', false),
  ('enquiries_spam', 'Enquiries marked as spam', 30, 'the day it arrived', false),
  ('enquiries_maximum', 'Any enquiry, even if never closed', 730, 'the day it arrived', false),
  ('rate_limits', 'Request counters', 2, 'the start of the counted period', true),
  ('chat_usage', 'Daily chatbot totals', 400, 'the day counted', true),
  ('audit_log', 'Audit log', 730, 'the day of the action', true);

-- Requests counted per visitor (or "all") and period. subject_hash is a keyed hash
-- made by the Edge Function; the address itself is never stored.
create table private.rate_limits (
  scope text not null check (scope in ('chat', 'enquiry')),
  subject_hash text not null check (subject_hash = 'all' or subject_hash ~ '^[0-9a-f]{64}$'),
  window_seconds integer not null check (window_seconds between 1 and 86400),
  window_start timestamptz not null,
  request_count integer not null default 0,
  primary key (scope, subject_hash, window_seconds, window_start)
);
alter table private.rate_limits enable row level security;
create index rate_limits_window_idx on private.rate_limits (window_start);

create table private.chat_usage_daily (
  day date not null,
  model text not null check (length(model) between 1 and 100),
  requests integer not null default 0,
  tokens_in bigint not null default 0,
  tokens_out bigint not null default 0,
  -- Answers replaced by the fixed "please contact us" reply.
  fallbacks integer not null default 0,
  primary key (day, model)
);
alter table private.chat_usage_daily enable row level security;

-- For the Edge Functions ----------------------------------------------------

create function private.submit_enquiry(
  p_type text, p_name text, p_message text, p_consent boolean, p_email text, p_phone text, p_organisation text,
  p_service_id uuid, p_programme_id uuid, p_location_id uuid, p_option_id uuid
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_consent is not true then
    raise exception 'The privacy notice must be accepted' using errcode = '23514';
  end if;
  -- A form can only refer to what visitors can see.
  if (p_service_id is not null and not exists (select 1 from public.services x where x.id = p_service_id and x.status = 'published'))
     or (p_programme_id is not null and not exists (select 1 from public.academy_programmes x where x.id = p_programme_id and x.status = 'published'))
     or (p_location_id is not null and not exists (select 1 from public.locations x where x.id = p_location_id and x.status = 'published'))
     or (p_option_id is not null and not exists (select 1 from public.involvement_options x where x.id = p_option_id and x.status = 'published'))
  then
    raise exception 'The enquiry refers to something that is not published' using errcode = '23514';
  end if;

  insert into private.enquiries
    (type, name, email, phone, organisation, message, service_id, programme_id, location_id, option_id, consent_at)
  values (
    p_type::public.enquiry_type, trim(p_name), nullif(trim(p_email), ''), nullif(trim(p_phone), ''),
    nullif(trim(p_organisation), ''), trim(p_message), p_service_id, p_programme_id, p_location_id, p_option_id, now()
  ) returning id into v_id;
  return v_id;
end
$$;

-- Counts one request. True while the visitor is within p_limit for the period.
create function private.consume_quota(p_scope text, p_subject_hash text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into private.rate_limits as r (scope, subject_hash, window_seconds, window_start, request_count)
  values (
    p_scope, p_subject_hash, p_window_seconds,
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds), 1
  )
  on conflict (scope, subject_hash, window_seconds, window_start)
    do update set request_count = r.request_count + 1
  returning r.request_count into v_count;
  return v_count <= p_limit;
end
$$;

create function private.record_chat_usage(p_model text, p_tokens_in integer, p_tokens_out integer, p_is_fallback boolean)
returns void
language sql security definer set search_path = ''
as $$
  insert into private.chat_usage_daily as u (day, model, requests, tokens_in, tokens_out, fallbacks)
  values (private.today(), p_model, 1, greatest(p_tokens_in, 0), greatest(p_tokens_out, 0), p_is_fallback::integer)
  on conflict (day, model) do update set
    requests = u.requests + 1,
    tokens_in = u.tokens_in + excluded.tokens_in,
    tokens_out = u.tokens_out + excluded.tokens_out,
    fallbacks = u.fallbacks + excluded.fallbacks
$$;

create function public.submit_enquiry(
  p_type text, p_name text, p_message text, p_consent boolean,
  p_email text default null, p_phone text default null, p_organisation text default null,
  p_service_id uuid default null, p_programme_id uuid default null,
  p_location_id uuid default null, p_option_id uuid default null
) returns uuid
language sql security invoker set search_path = ''
as $$
  select private.submit_enquiry(p_type, p_name, p_message, p_consent, p_email, p_phone, p_organisation,
    p_service_id, p_programme_id, p_location_id, p_option_id)
$$;

create function public.consume_quota(p_scope text, p_subject_hash text, p_limit integer, p_window_seconds integer)
returns boolean
language sql security invoker set search_path = ''
as $$ select private.consume_quota(p_scope, p_subject_hash, p_limit, p_window_seconds) $$;

create function public.record_chat_usage(
  p_model text, p_tokens_in integer, p_tokens_out integer, p_is_fallback boolean default false
) returns void
language sql security invoker set search_path = ''
as $$ select private.record_chat_usage(p_model, p_tokens_in, p_tokens_out, p_is_fallback) $$;

-- The secret key (service_role) may do these three things and nothing else here.
grant execute on function
  private.submit_enquiry(text, text, text, boolean, text, text, text, uuid, uuid, uuid, uuid),
  public.submit_enquiry(text, text, text, boolean, text, text, text, uuid, uuid, uuid, uuid),
  private.consume_quota(text, text, integer, integer), public.consume_quota(text, text, integer, integer),
  private.record_chat_usage(text, integer, integer, boolean), public.record_chat_usage(text, integer, integer, boolean)
to service_role;

-- For staff -----------------------------------------------------------------

-- An overview, without contact details or messages.
create function private.list_enquiries(p_status text, p_limit integer, p_before timestamptz)
returns table (
  id uuid, type text, name text, organisation text, status text, assigned_to uuid, legal_hold boolean, created_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.can_handle_enquiries() then
    raise exception 'You do not have access to enquiries' using errcode = '42501';
  end if;
  return query
    select e.id, e.type::text, e.name, e.organisation, e.status, e.assigned_to, e.legal_hold, e.created_at
    from private.enquiries e
    where (p_status is null or e.status = p_status) and (p_before is null or e.created_at < p_before)
    order by e.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end
$$;

-- One enquiry in full. Opening it is logged.
create function private.get_enquiry(p_id uuid) returns setof private.enquiries
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.can_handle_enquiries() then
    raise exception 'You do not have access to enquiries' using errcode = '42501';
  end if;
  perform private.log_action('view_enquiry', 'enquiries', p_id);
  return query select * from private.enquiries e where e.id = p_id;
end
$$;

-- Leaves out (null) what should stay as it is.
create function private.update_enquiry(
  p_id uuid, p_status text, p_staff_notes text, p_assigned_to uuid, p_unassign boolean, p_legal_hold boolean
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.can_handle_enquiries() then
    raise exception 'You do not have access to enquiries' using errcode = '42501';
  end if;
  if p_legal_hold is not null and not private.is_admin() then
    raise exception 'Only an admin can set a legal hold' using errcode = '42501';
  end if;
  if p_assigned_to is not null and not exists (
    select 1 from private.staff_profiles s
    where s.id = p_assigned_to and s.is_active and (s.can_handle_enquiries or s.role = 'admin')
  ) then
    raise exception 'That person does not handle enquiries' using errcode = '23514';
  end if;

  update private.enquiries e set
    status = coalesce(p_status, e.status),
    staff_notes = coalesce(p_staff_notes, e.staff_notes),
    assigned_to = case when p_unassign then null else coalesce(p_assigned_to, e.assigned_to) end,
    legal_hold = coalesce(p_legal_hold, e.legal_hold)
  where e.id = p_id;
  if not found then raise exception 'Enquiry not found' using errcode = 'P0002'; end if;

  -- Which fields changed, never what they say.
  perform private.log_action('update_enquiry', 'enquiries', p_id, false, jsonb_strip_nulls(jsonb_build_object(
    'status', p_status, 'assigned_to', p_assigned_to, 'legal_hold', p_legal_hold,
    'notes_changed', case when p_staff_notes is not null then true end,
    'unassigned', case when p_unassign then true end
  )));
end
$$;

create function private.list_retention_policies()
returns table (data_type text, description text, keep_days integer, counts_from text, is_active boolean, updated_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can see retention settings' using errcode = '42501';
  end if;
  return query
    select r.data_type, r.description, r.keep_days, r.counts_from, r.is_active, r.updated_at
    from private.retention_policies r order by r.data_type;
end
$$;

create function private.set_retention_policy(p_data_type text, p_keep_days integer, p_is_active boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can change retention settings' using errcode = '42501';
  end if;
  update private.retention_policies r
  set keep_days = p_keep_days, is_active = p_is_active, updated_by = private.current_staff_id(), updated_at = now()
  where r.data_type = p_data_type;
  if not found then raise exception 'Unknown data type: %', p_data_type using errcode = 'P0002'; end if;
  perform private.log_action('set_retention_policy', 'retention_policies', null, false, jsonb_build_object(
    'data_type', p_data_type, 'keep_days', p_keep_days, 'is_active', p_is_active
  ));
end
$$;

create function private.get_chat_usage(p_days integer)
returns table (day date, model text, requests integer, tokens_in bigint, tokens_out bigint, fallbacks integer)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can see chatbot usage' using errcode = '42501';
  end if;
  return query
    select u.day, u.model, u.requests, u.tokens_in, u.tokens_out, u.fallbacks
    from private.chat_usage_daily u
    where u.day > private.today() - least(greatest(coalesce(p_days, 30), 1), 400)
    order by u.day desc, u.model;
end
$$;

create function public.list_enquiries(p_status text default null, p_limit integer default 50, p_before timestamptz default null)
returns table (
  id uuid, type text, name text, organisation text, status text, assigned_to uuid, legal_hold boolean, created_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$ select * from private.list_enquiries(p_status, p_limit, p_before) $$;

create function public.get_enquiry(p_id uuid)
returns table (
  id uuid, type text, name text, email text, phone text, organisation text, message text,
  service_id uuid, programme_id uuid, location_id uuid, option_id uuid, status text, assigned_to uuid,
  staff_notes text, closed_at timestamptz, legal_hold boolean, created_at timestamptz, updated_at timestamptz
)
language sql security invoker set search_path = ''
as $$
  select e.id, e.type::text, e.name, e.email, e.phone, e.organisation, e.message,
         e.service_id, e.programme_id, e.location_id, e.option_id, e.status, e.assigned_to,
         e.staff_notes, e.closed_at, e.legal_hold, e.created_at, e.updated_at
  from private.get_enquiry(p_id) e
$$;

create function public.update_enquiry(
  p_id uuid, p_status text default null, p_staff_notes text default null,
  p_assigned_to uuid default null, p_unassign boolean default false, p_legal_hold boolean default null
) returns void
language sql security invoker set search_path = ''
as $$ select private.update_enquiry(p_id, p_status, p_staff_notes, p_assigned_to, p_unassign, p_legal_hold) $$;

create function public.list_retention_policies()
returns table (data_type text, description text, keep_days integer, counts_from text, is_active boolean, updated_at timestamptz)
language sql stable security invoker set search_path = ''
as $$ select * from private.list_retention_policies() $$;

create function public.set_retention_policy(p_data_type text, p_keep_days integer, p_is_active boolean) returns void
language sql security invoker set search_path = ''
as $$ select private.set_retention_policy(p_data_type, p_keep_days, p_is_active) $$;

create function public.get_chat_usage(p_days integer default 30)
returns table (day date, model text, requests integer, tokens_in bigint, tokens_out bigint, fallbacks integer)
language sql stable security invoker set search_path = ''
as $$ select * from private.get_chat_usage(p_days) $$;

grant execute on function
  private.list_enquiries(text, integer, timestamptz), public.list_enquiries(text, integer, timestamptz),
  private.get_enquiry(uuid), public.get_enquiry(uuid),
  private.update_enquiry(uuid, text, text, uuid, boolean, boolean),
  public.update_enquiry(uuid, text, text, uuid, boolean, boolean),
  private.list_retention_policies(), public.list_retention_policies(),
  private.set_retention_policy(text, integer, boolean), public.set_retention_policy(text, integer, boolean),
  private.get_chat_usage(integer), public.get_chat_usage(integer)
to authenticated;

-- ---------------------------------------------------------------------------
-- 13  Storage buckets and their policies
-- ---------------------------------------------------------------------------

-- Anyone with a link can open a file in a public bucket, whatever its record says,
-- so only approved files go into site-media. SVG is left out: it can hold scripts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('site-media', 'site-media', true, 52428800,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'application/pdf']),
  ('media-drafts', 'media-drafts', false, 52428800,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'application/pdf']),
  ('consent-documents', 'consent-documents', false, 10485760,
   array['application/pdf', 'image/jpeg', 'image/png']);

-- A file that is being reviewed, or is live, stays where it is.
create function private.media_file_is_locked(p_bucket text, p_path text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.media_assets m
    where m.bucket = p_bucket and m.path = p_path and m.status in ('in_review', 'published')
  )
$$;
grant execute on function private.media_file_is_locked(text, text) to authenticated;

-- There is no update policy on any bucket: a file can't be overwritten or swapped.

create policy "DMT staff see site media" on storage.objects for select to authenticated
  using (bucket_id = 'site-media' and (select private.is_staff()));
create policy "DMT approvers add site media" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and (select private.is_approver()));
create policy "DMT approvers remove unused site media" on storage.objects for delete to authenticated
  using (
    bucket_id = 'site-media'
    and ((select private.is_approver()) or (select private.can_manage_consent()))
    and not private.media_file_is_locked(bucket_id, name)
  );

create policy "DMT staff see draft media" on storage.objects for select to authenticated
  using (bucket_id = 'media-drafts' and (select private.is_staff()));
create policy "DMT editors add draft media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media-drafts' and (select private.is_editor()));
create policy "DMT staff remove draft media" on storage.objects for delete to authenticated
  using (
    bucket_id = 'media-drafts'
    and ((select private.is_approver()) or ((select private.is_editor()) and owner_id = (select auth.uid())::text))
    and not private.media_file_is_locked(bucket_id, name)
  );

create policy "DMT consent managers see consent documents" on storage.objects for select to authenticated
  using (bucket_id = 'consent-documents' and (select private.can_manage_consent()));
create policy "DMT consent managers add consent documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'consent-documents' and (select private.can_manage_consent()));
create policy "DMT consent managers remove consent documents" on storage.objects for delete to authenticated
  using (bucket_id = 'consent-documents' and (select private.can_manage_consent()));

-- ---------------------------------------------------------------------------
-- 14  Search across published content (for the chatbot)
-- ---------------------------------------------------------------------------

-- Runs with the reader's own rights, so row policies still apply; the status
-- filter keeps drafts out even when a member of staff searches. Contact details
-- are left out on purpose: the website shows them as buttons.
create view public.published_content with (security_invoker = true) as
  select 'organisation_settings' as source_type, o.id as source_id, o.name as title,
         concat_ws(' ', o.tagline, o.descriptor, o.mission, o.background) as body,
         ''::text as keywords, null::public.time_scope as time_scope, null::text as period_label,
         '{}'::text[] as unconfirmed_details
  from public.organisation_settings o where o.status = 'published'
  union all
  select 'services', s.id, s.name, concat_ws(' ', s.summary, s.description, array_to_string(s.audiences, ', ')),
         '', s.time_scope, null, s.unconfirmed_details
  from public.services s where s.status = 'published'
  union all
  select 'locations', l.id, l.name, concat_ws(' ', l.summary, l.address, l.city, l.state),
         '', l.time_scope, null, l.unconfirmed_details
  from public.locations l where l.status = 'published'
  union all
  select 'service_locations', sl.id, concat_ws(' – ', s.name, l.name), sl.note,
         '', sl.time_scope, null, sl.unconfirmed_details
  from public.service_locations sl
  join public.services s on s.id = sl.service_id and s.status = 'published'
  join public.locations l on l.id = sl.location_id and l.status = 'published'
  where sl.status = 'published'
  union all
  select 'academy_programmes', p.id, p.name, concat_ws(' ', p.summary, p.description, p.audience, p.duration_text),
         '', p.time_scope, null, p.unconfirmed_details
  from public.academy_programmes p where p.status = 'published'
  union all
  select 'academy_intakes', i.id, concat_ws(' ', p.name, i.batch_label), i.summary,
         '', i.time_scope, coalesce(i.date_label, i.starts_on::text), i.unconfirmed_details
  from public.academy_intakes i
  left join public.academy_programmes p on p.id = i.programme_id and p.status = 'published'
  where i.status = 'published'
  union all
  select 'impact_stats', t.id, t.label, concat_ws(' ', t.value::text || coalesce(t.suffix, ''), t.label, t.basis),
         '', null, coalesce(t.period_label, t.as_of::text), '{}'
  from public.impact_stats t where t.status = 'published'
  union all
  select 'success_stories', y.id, y.title, concat_ws(' ', y.display_name, y.summary, y.body, y.quote),
         '', null, null, '{}'
  from public.success_stories y where y.status = 'published'
  union all
  select 'partnerships', h.id, concat_ws(' – ', p.name, h.title), h.summary,
         '', h.time_scope, coalesce(h.date_label, h.starts_on::text), h.unconfirmed_details
  from public.partnerships h
  left join public.partners p on p.id = h.partner_id and p.status = 'published'
  where h.status = 'published'
  union all
  select 'articles', a.id, a.title, concat_ws(' ', a.summary, a.body),
         '', null, coalesce(a.date_label, a.event_date::text), '{}'
  from public.articles a where a.status = 'published'
  union all
  select 'involvement_options', v.id, v.title, concat_ws(' ', v.summary, array_to_string(v.features, ', ')),
         '', null, null, '{}'
  from public.involvement_options v where v.status = 'published'
  union all
  select 'knowledge_entries', k.id, k.question, k.answer,
         array_to_string(k.keywords, ' '), k.time_scope, null, k.unconfirmed_details
  from public.knowledge_entries k where k.status = 'published';

revoke all on public.published_content from public, anon, authenticated, service_role;
grant select on public.published_content to anon, authenticated;

-- The published records that best match a question. Any word may match, and the
-- best matches come first. The site has few enough records to search them all
-- each time; add stored search columns with indexes if it ever grows to thousands.
create function public.search_published_content(p_query text, p_limit integer default 8)
returns table (
  source_type text, source_id uuid, title text, body text, time_scope public.time_scope,
  period_label text, unconfirmed_details text[], rank real
)
language sql stable security invoker set search_path = ''
as $$
  with asked as (
    select replace(plainto_tsquery('pg_catalog.english', left(p_query, 500))::text, ' & ', ' | ')::tsquery as words
  ), indexed as (
    select c.*,
      setweight(to_tsvector('pg_catalog.english', concat_ws(' ', c.title, c.keywords)), 'A')
        || setweight(to_tsvector('pg_catalog.english', coalesce(c.body, '')), 'B') as document
    from public.published_content c
  )
  select i.source_type, i.source_id,
         regexp_replace(i.title, '\s+', ' ', 'g'), regexp_replace(coalesce(i.body, ''), '\s+', ' ', 'g'),
         i.time_scope, i.period_label, i.unconfirmed_details, ts_rank(i.document, a.words)
  from indexed i cross join asked a
  where i.document @@ a.words
  order by ts_rank(i.document, a.words) desc, i.title
  limit least(greatest(coalesce(p_limit, 8), 1), 20)
$$;
grant execute on function public.search_published_content(text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 15  Telling the website that published content changed
-- ---------------------------------------------------------------------------

-- Sends a signed request to the website's /api/revalidate. The address and the
-- signing secret are kept in Supabase Vault under these names:
--   website_revalidate_url, website_revalidate_secret
-- Until both exist, nothing is sent. The secret itself never leaves the database:
-- the website checks the signature, the hex HMAC-SHA256 of "<sent_at>.<table>.<event>".
create function private.notify_website(p_table text, p_event text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_sent_at text := floor(extract(epoch from clock_timestamp()))::bigint::text;
begin
  select s.decrypted_secret into v_url from vault.decrypted_secrets s where s.name = 'website_revalidate_url';
  select s.decrypted_secret into v_secret from vault.decrypted_secrets s where s.name = 'website_revalidate_secret';
  if v_url is null or v_secret is null then return; end if;

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('table', p_table, 'event', p_event, 'sent_at', v_sent_at),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-DMT-Signature', encode(extensions.hmac(v_sent_at || '.' || p_table || '.' || p_event, v_secret, 'sha256'), 'hex')
    ),
    timeout_milliseconds := 10000
  );
exception when others then
  -- The website also refreshes by itself; a failed message must not undo a publication.
  raise warning 'Could not tell the website about %: %', p_table, sqlerrm;
end
$$;

-- "publish": refresh when convenient. "archive": stop showing it at once.
create function private.content_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_was_live boolean := tg_op <> 'INSERT' and old.status = 'published';
  v_is_live boolean := tg_op <> 'DELETE' and new.status = 'published';
begin
  if v_is_live then
    perform private.notify_website(tg_table_name, 'publish');
  elsif v_was_live then
    perform private.notify_website(tg_table_name, 'archive');
  end if;
  return null;
end
$$;

create function private.categories_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.notify_website('articles', 'publish');
  return null;
end
$$;
create trigger z_notify_website after insert or update or delete on public.article_categories
  for each statement execute function private.categories_changed();

-- Every table with the publishing columns. (Photos, highlights and sources count as
-- an edit of the record they belong to, so they need no trigger of their own.)
do $$
declare
  v_table text;
begin
  for v_table in
    select c.relname from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and private.is_content_table(c.relname)
    order by c.relname
  loop
    execute format(
      'create trigger z_notify_website after update on public.%I
         for each row execute function private.content_changed()', v_table);
  end loop;
end
$$;

-- The admin area's "Refresh website" button.
create function private.refresh_website() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_approver() then
    raise exception 'Only an approver can refresh the website' using errcode = '42501';
  end if;
  perform private.notify_website('all', 'publish');
end
$$;
create function public.refresh_website() returns void
language sql security invoker set search_path = ''
as $$ select private.refresh_website() $$;
grant execute on function private.refresh_website(), public.refresh_website() to authenticated;

-- ---------------------------------------------------------------------------
-- 16  Daily jobs: retention and expired consent
-- ---------------------------------------------------------------------------

-- Deletes private data past its retention period (private.retention_policies).
-- A policy that is not active deletes nothing.
create function private.purge_expired_data() returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_policy private.retention_policies;
  v_count integer;
  v_result jsonb := '{}';
begin
  -- Lets the audit log's own rule through (private.protect_audit_log), until the end of this function.
  perform set_config('private.purging', 'on', true);
  for v_policy in select * from private.retention_policies r where r.is_active order by r.data_type loop
    case v_policy.data_type
      when 'enquiries_closed' then
        delete from private.enquiries e
        where e.status = 'closed' and not e.legal_hold and e.closed_at < now() - make_interval(days => v_policy.keep_days);
      when 'enquiries_spam' then
        delete from private.enquiries e
        where e.status = 'spam' and not e.legal_hold and e.created_at < now() - make_interval(days => v_policy.keep_days);
      when 'enquiries_maximum' then
        delete from private.enquiries e
        where not e.legal_hold and e.created_at < now() - make_interval(days => v_policy.keep_days);
      when 'rate_limits' then
        delete from private.rate_limits r where r.window_start < now() - make_interval(days => v_policy.keep_days);
      when 'chat_usage' then
        delete from private.chat_usage_daily u where u.day < private.today() - v_policy.keep_days;
      when 'audit_log' then
        delete from private.audit_log a where a.created_at < now() - make_interval(days => v_policy.keep_days);
      else
        raise warning 'No purge rule for "%"', v_policy.data_type;
        continue;
    end case;
    get diagnostics v_count = row_count;
    if v_count > 0 then
      v_result := v_result || jsonb_build_object(v_policy.data_type, v_count);
    end if;
  end loop;
  perform set_config('private.purging', '', true);
  if v_result <> '{}' then
    perform private.log_action('purge_expired_data', null, null, false, v_result);
  end if;
  return v_result;
end
$$;

-- Takes stories and files offline once any person's consent has run out. Their
-- files still have to be deleted from site-media (see the README).
create function private.archive_expired_consent() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  for v_id in select s.id from public.success_stories s
    where s.status = 'published' and not private.consent_is_valid('success_stories', s.id)
  loop
    perform private.archive_for_consent('success_stories', v_id);
  end loop;
  for v_id in select m.id from public.media_assets m
    where m.status = 'published' and m.needs_consent and not private.consent_is_valid('media_assets', m.id)
  loop
    perform private.archive_for_consent('media_assets', v_id);
  end loop;
end
$$;

-- Times are UTC: 00:05 and 02:15 in Malaysia.
select cron.schedule('dmt-archive-expired-consent', '5 16 * * *', 'select private.archive_expired_consent()');
select cron.schedule('dmt-purge-expired-data', '15 18 * * *', 'select private.purge_expired_data()');

-- ---------------------------------------------------------------------------
-- After: undo everything if the result is not what it should be
-- ---------------------------------------------------------------------------
do $$
declare
  v_tables integer;
  v_open text;
begin
  select count(*), string_agg(n.nspname || '.' || c.relname, ', ') filter (where not c.relrowsecurity)
  into v_tables, v_open
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind = 'r';

  if v_tables <> 30 then
    raise exception 'STOPPED: expected 30 tables, found %. Everything has been undone.', v_tables;
  end if;
  if v_open is not null then
    raise exception 'STOPPED: row level security is off on %. Everything has been undone.', v_open;
  end if;
end
$$;

commit;

select 'Setup complete: 30 tables, 3 storage buckets. Next: run verify.sql.' as result;
