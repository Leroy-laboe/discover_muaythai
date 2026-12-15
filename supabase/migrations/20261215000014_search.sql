-- ---------------------------------------------------------------------------
-- 14  Search across published content (for the chatbot)
-- ---------------------------------------------------------------------------

-- Runs with the reader's own rights, so row policies still apply; the status
-- filter keeps drafts out even when a member of staff searches. Contact details
-- are left out on purpose: the website shows them as buttons.
create view public.published_content with (security_invoker = true) as
  select 'organisation_settings' as source_type, o.id as source_id, o.name as title,
         concat_ws(' ', o.tagline, o.descriptor, o.mission, o.background) as body,
         ''::text as keywords, null::public.time_scope as time_scope, null::text as period_label,
         '{}'::text[] as unconfirmed_details
  from public.organisation_settings o where o.status = 'published'
  union all
  select 'services', s.id, s.name, concat_ws(' ', s.summary, s.description, array_to_string(s.audiences, ', ')),
         '', s.time_scope, null, s.unconfirmed_details
  from public.services s where s.status = 'published'
  union all
  select 'locations', l.id, l.name, concat_ws(' ', l.summary, l.address, l.city, l.state),
         '', l.time_scope, null, l.unconfirmed_details
  from public.locations l where l.status = 'published'
  union all
  select 'service_locations', sl.id, concat_ws(' – ', s.name, l.name), sl.note,
         '', sl.time_scope, null, sl.unconfirmed_details
  from public.service_locations sl
  join public.services s on s.id = sl.service_id and s.status = 'published'
  join public.locations l on l.id = sl.location_id and l.status = 'published'
  where sl.status = 'published'
  union all
  select 'academy_programmes', p.id, p.name, concat_ws(' ', p.summary, p.description, p.audience, p.duration_text),
         '', p.time_scope, null, p.unconfirmed_details
  from public.academy_programmes p where p.status = 'published'
  union all
  select 'academy_intakes', i.id, concat_ws(' ', p.name, i.batch_label), i.summary,
         '', i.time_scope, coalesce(i.date_label, i.starts_on::text), i.unconfirmed_details
  from public.academy_intakes i
  left join public.academy_programmes p on p.id = i.programme_id and p.status = 'published'
  where i.status = 'published'
  union all
  select 'impact_stats', t.id, t.label, concat_ws(' ', t.value::text || coalesce(t.suffix, ''), t.label, t.basis),
         '', null, coalesce(t.period_label, t.as_of::text), '{}'
  from public.impact_stats t where t.status = 'published'
  union all
  select 'success_stories', y.id, y.title, concat_ws(' ', y.display_name, y.summary, y.body, y.quote),
         '', null, null, '{}'
  from public.success_stories y where y.status = 'published'
  union all
  select 'partnerships', h.id, concat_ws(' – ', p.name, h.title), h.summary,
         '', h.time_scope, coalesce(h.date_label, h.starts_on::text), h.unconfirmed_details
  from public.partnerships h
  left join public.partners p on p.id = h.partner_id and p.status = 'published'
  where h.status = 'published'
  union all
  select 'articles', a.id, a.title, concat_ws(' ', a.summary, a.body),
         '', null, coalesce(a.date_label, a.event_date::text), '{}'
  from public.articles a where a.status = 'published'
  union all
  select 'involvement_options', v.id, v.title, concat_ws(' ', v.summary, array_to_string(v.features, ', ')),
         '', null, null, '{}'
  from public.involvement_options v where v.status = 'published'
  union all
  select 'knowledge_entries', k.id, k.question, k.answer,
         array_to_string(k.keywords, ' '), k.time_scope, null, k.unconfirmed_details
  from public.knowledge_entries k where k.status = 'published';

revoke all on public.published_content from public, anon, authenticated, service_role;
grant select on public.published_content to anon, authenticated;

-- The published records that best match a question. Any word may match, and the
-- best matches come first. The site has few enough records to search them all
-- each time; add stored search columns with indexes if it ever grows to thousands.
create function public.search_published_content(p_query text, p_limit integer default 8)
returns table (
  source_type text, source_id uuid, title text, body text, time_scope public.time_scope,
  period_label text, unconfirmed_details text[], rank real
)
language sql stable security invoker set search_path = ''
as $$
  with asked as (
    select replace(plainto_tsquery('pg_catalog.english', left(p_query, 500))::text, ' & ', ' | ')::tsquery as words
  ), indexed as (
    select c.*,
      setweight(to_tsvector('pg_catalog.english', concat_ws(' ', c.title, c.keywords)), 'A')
        || setweight(to_tsvector('pg_catalog.english', coalesce(c.body, '')), 'B') as document
    from public.published_content c
  )
  select i.source_type, i.source_id,
         regexp_replace(i.title, '\s+', ' ', 'g'), regexp_replace(coalesce(i.body, ''), '\s+', ' ', 'g'),
         i.time_scope, i.period_label, i.unconfirmed_details, ts_rank(i.document, a.words)
  from indexed i cross join asked a
  where i.document @@ a.words
  order by ts_rank(i.document, a.words) desc, i.title
  limit least(greatest(coalesce(p_limit, 8), 1), 20)
$$;
grant execute on function public.search_published_content(text, integer) to anon, authenticated;
