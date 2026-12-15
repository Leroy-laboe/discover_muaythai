-- ===========================================================================
-- Checks what setup.sql created. Reads only; changes nothing.
-- Every row should say OK.
-- ===========================================================================
with tables as (
  select n.nspname as schema, c.relname as name, c.oid, c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind = 'r'
), checks (position, item, expected, found) as (
  select 1, 'Tables in public (content and workflow)', 23, (select count(*) from tables where schema = 'public')
  union all select 2, 'Tables in private (staff, enquiries, consent, limits)', 7, (select count(*) from tables where schema = 'private')
  union all select 3, 'Tables without row level security', 0, (select count(*) from tables where not relrowsecurity)
  union all select 4, 'Content tables with the publishing rules', 18,
    (select count(*) from pg_trigger t where t.tgname = 'a_guard_publication' and t.tgrelid in (select oid from tables))
  union all select 5, 'Content tables that refresh the website', 19,
    (select count(*) from pg_trigger t where t.tgname = 'z_notify_website' and t.tgrelid in (select oid from tables))
  union all select 6, 'Row policies on public tables', 130,
    (select count(*) from pg_policies where schemaname = 'public')
  union all select 7, 'Storage buckets', 3,
    (select count(*) from storage.buckets where id in ('site-media', 'media-drafts', 'consent-documents'))
  union all select 8, 'Public storage buckets (site-media only)', 1, (select count(*) from storage.buckets where public)
  union all select 9, 'Storage policies', 9,
    (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'DMT %')
  union all select 10, 'Daily jobs', 2, (select count(*) from cron.job where jobname like 'dmt-%' and active)
  union all select 11, 'Retention settings', 6, (select count(*) from private.retention_policies)
  union all select 12, 'Private tables the API can read', 0,
    (select count(*) from tables t cross join (values ('anon'), ('authenticated'), ('service_role')) r(name)
     where t.schema = 'private' and has_any_column_privilege(r.name, t.oid, 'SELECT, INSERT, UPDATE'))
)
select case when found = expected then 'OK' else 'CHECK' end as result, item, expected, found
from checks order by position;
