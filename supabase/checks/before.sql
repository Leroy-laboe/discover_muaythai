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
