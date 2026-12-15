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
