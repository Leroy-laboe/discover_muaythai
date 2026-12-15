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
