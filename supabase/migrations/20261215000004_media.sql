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
