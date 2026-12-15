-- ---------------------------------------------------------------------------
-- 09  Chatbot: guided menu, knowledge entries and their sources
-- ---------------------------------------------------------------------------

create table public.chat_topics (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.chat_topics (id) on delete restrict,
  slug public.slug not null unique,
  label text not null,
  intro text,
  -- Fills the topic from a live table, so a list is never kept twice.
  lists_content text check (lists_content in
    ('services', 'locations', 'academy_programmes', 'impact_stats', 'success_stories', 'partnerships', 'articles',
     'involvement_options', 'contact_channels')),
  sort_order integer not null default 0
);
alter table public.chat_topics enable row level security;
call private.make_publishable('chat_topics', array['parent_id', 'slug', 'label', 'intro', 'lists_content', 'sort_order']);
create index chat_topics_status_idx on public.chat_topics (status, sort_order);
create index chat_topics_parent_idx on public.chat_topics (parent_id);

-- Two levels: topics and subtopics.
create function private.check_chat_topic() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.parent_id is null then return new; end if;
  if new.parent_id = new.id
     or not exists (select 1 from public.chat_topics t where t.id = new.parent_id and t.parent_id is null)
     or exists (select 1 from public.chat_topics t where t.parent_id = new.id) then
    raise exception 'A subtopic belongs to a main topic and has no subtopics of its own' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger b_check_chat_topic before insert or update on public.chat_topics
  for each row execute function private.check_chat_topic();

-- Questions and answers that no other table covers. An entry may have its own
-- answer, or point to the records that answer it, or both.
create table public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.chat_topics (id) on delete restrict,
  question text not null,
  answer text,
  keywords text[] not null default '{}',
  time_scope public.time_scope,
  unconfirmed_details text[] not null default '{}',
  sort_order integer not null default 0
);
alter table public.knowledge_entries enable row level security;
call private.make_publishable(
  'knowledge_entries',
  array['topic_id', 'question', 'answer', 'keywords', 'time_scope', 'unconfirmed_details', 'sort_order']
);
create index knowledge_entries_status_idx on public.knowledge_entries (status, sort_order);
create index knowledge_entries_topic_idx on public.knowledge_entries (topic_id);

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.knowledge_entries (id) on delete cascade,
  service_id uuid references public.services (id) on delete restrict,
  location_id uuid references public.locations (id) on delete restrict,
  programme_id uuid references public.academy_programmes (id) on delete restrict,
  intake_id uuid references public.academy_intakes (id) on delete restrict,
  stat_id uuid references public.impact_stats (id) on delete restrict,
  story_id uuid references public.success_stories (id) on delete restrict,
  partner_id uuid references public.partners (id) on delete restrict,
  partnership_id uuid references public.partnerships (id) on delete restrict,
  article_id uuid references public.articles (id) on delete restrict,
  option_id uuid references public.involvement_options (id) on delete restrict,
  source_url public.link_target,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint knowledge_source_is_one_record check (num_nonnulls(
    service_id, location_id, programme_id, intake_id, stat_id, story_id, partner_id, partnership_id, article_id,
    option_id, source_url
  ) = 1),
  constraint knowledge_source_once_per_entry unique nulls not distinct (
    entry_id, service_id, location_id, programme_id, intake_id, stat_id, story_id, partner_id, partnership_id,
    article_id, option_id, source_url
  )
);
alter table public.knowledge_sources enable row level security;
create index knowledge_sources_service_idx on public.knowledge_sources (service_id);
create index knowledge_sources_location_idx on public.knowledge_sources (location_id);
create index knowledge_sources_programme_idx on public.knowledge_sources (programme_id);
create index knowledge_sources_intake_idx on public.knowledge_sources (intake_id);
create index knowledge_sources_stat_idx on public.knowledge_sources (stat_id);
create index knowledge_sources_story_idx on public.knowledge_sources (story_id);
create index knowledge_sources_partner_idx on public.knowledge_sources (partner_id);
create index knowledge_sources_partnership_idx on public.knowledge_sources (partnership_id);
create index knowledge_sources_article_idx on public.knowledge_sources (article_id);
create index knowledge_sources_option_idx on public.knowledge_sources (option_id);

call private.protect_child_table(
  'knowledge_sources',
  array['entry_id', 'service_id', 'location_id', 'programme_id', 'intake_id', 'stat_id', 'story_id', 'partner_id',
        'partnership_id', 'article_id', 'option_id', 'source_url'],
  $v$ exists (select 1 from public.knowledge_entries e where e.id = entry_id) $v$,
  '{"entry_id": "knowledge_entries"}'
);

create function private.check_knowledge_entry() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'published' and length(trim(coalesce(new.answer, ''))) = 0
     and not exists (select 1 from public.knowledge_sources s where s.entry_id = new.id) then
    raise exception 'An entry needs an answer, or at least one source, before it can be published' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger b_check_knowledge_entry before update on public.knowledge_entries
  for each row execute function private.check_knowledge_entry();
