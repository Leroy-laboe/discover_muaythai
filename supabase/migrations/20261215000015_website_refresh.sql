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
