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
