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
