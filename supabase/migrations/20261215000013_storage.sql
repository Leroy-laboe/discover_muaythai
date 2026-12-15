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
