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
