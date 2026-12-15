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
