-- ===========================================================================
-- Discover Muaythai: the guided chatbot's menu and first answers
--
-- Run once, after seed.sql. Running it again adds nothing twice. It changes no
-- tables, and leaves alone anything already published, in review or archived.
--
-- Everything is added as a DRAFT. With an approver's email filled in below, it
-- also publishes the MENU in that person's name, who must have agreed to it:
--   - the welcome message, the five main topics and "Success Stories";
--   - two questions answered by records that are already live: "What does DMT
--     do?" (the four services) and "Will DMT run a gym at AIU in Kedah?".
-- Leave the email as it is to publish nothing.
--
-- The written answers always stay drafts, because DMT hasn't confirmed them.
-- Until they are published, the chatbot says so and points to DMT.
--
-- It is one transaction: if any step fails, nothing is added.
-- ===========================================================================

begin;

-- Fill it in IN THE SQL EDITOR ONLY; don't save a real address in this file.
select set_config('chatbot.approver_email', 'REPLACE-WITH-APPROVER-EMAIL', true);

do $$
declare
  v_email text := lower(trim(current_setting('chatbot.approver_email')));
begin
  if to_regclass('public.chat_topics') is null then
    raise exception 'STOPPED: run setup.sql first.';
  end if;
  if not exists (select 1 from public.services) then
    raise exception 'STOPPED: run seed.sql first. The answers link to its records.';
  end if;
  if v_email <> 'replace-with-approver-email' and not exists (
    select 1 from private.staff_profiles s join auth.users u on u.id = s.id
    where lower(u.email) = v_email and s.is_active and s.role in ('approver', 'admin')
  ) then
    raise exception 'STOPPED: "%" is not an active approver or admin.', v_email;
  end if;
end
$$;

-- The welcome message ----------------------------------------------------------

insert into public.site_content_blocks (key, section, headline_lead, body, sort_order, internal_note) values
  ('chatbot.welcome', 'chatbot', 'Welcome to Discover Muaythai!',
   'DMT is a social enterprise for youth empowerment. Choose a topic to find out more.', 14,
   'The first thing the chatbot says.')
on conflict (key) do nothing;

-- The menu: new topics are added, and seed.sql's drafts take their new names ------

insert into public.chat_topics (slug, label, lists_content, sort_order) values
  ('about-dmt', 'About Discover Muaythai', null, 1),
  ('our-services', 'Our Services', 'services', 2),
  ('dmt-academy', 'Academy & Locations', 'locations', 3),
  ('our-impact', 'Our Impact & Success Stories', 'impact_stats', 4),
  ('general-enquiries', 'General Enquiries', 'contact_channels', 5)
on conflict (slug) do update
  set label = excluded.label, lists_content = excluded.lists_content, sort_order = excluded.sort_order
  where chat_topics.status = 'draft';

insert into public.chat_topics (parent_id, slug, label, lists_content, sort_order, internal_note)
select t.id, v.slug, v.label, v.lists_content, v.sort_order, v.note
from (values
  ('our-impact', 'success-stories', 'Success Stories', 'success_stories', 1, null),
  ('dmt-academy', 'academy-programmes', 'Academy Programmes', 'academy_programmes', 1,
   'Publish once DMT has confirmed at least one Academy programme.')
) as v (parent, slug, label, lists_content, sort_order, note)
join public.chat_topics t on t.slug = v.parent
on conflict (slug) do nothing;

-- The questions ------------------------------------------------------------------

insert into public.knowledge_entries (topic_id, question, answer, keywords, time_scope, sort_order, internal_note)
select t.id, v.question, v.answer, v.keywords, v.time_scope::public.time_scope, v.sort_order, v.note
from (values
  ('about-dmt', 'What is Discover Muaythai?',
   'Discover Muaythai (DMT) empowers young people through Muay Thai training, education and life skills development, helping them build discipline, confidence and a brighter future.',
   array['DMT', 'about', 'siapa', 'apa itu'], 'current', 1, 'The website''s current wording. DMT to confirm.'),
  ('about-dmt', 'What does DMT do?', null, array['services', 'programmes', 'perkhidmatan'], 'current', 2,
   'Answered by the linked services.'),
  ('about-dmt', 'Who does DMT support?',
   'DMT''s social impact work supports at-risk youth. It also works with schools, companies and other organisations.',
   array['youth', 'belia', 'schools', 'companies'], 'current', 3, 'From the chatbot brief. DMT to confirm the wording.'),
  ('about-dmt', 'What is the purpose of the Academy?', null, array['academy', 'akademi'], null, 4,
   'DMT to supply the answer. It can''t be published without one.'),
  ('our-services', 'How do I book at Dragon Muay Thai Gym?',
   'Dragon Muay Thai Gym takes its own bookings on WhatsApp.',
   array['booking', 'tempah', 'Jalan Alor'], 'current', 2,
   'Before publishing, add the gym''s own WhatsApp link (https://wa.me/60...) under the sources.'),
  ('our-impact', 'What is DMT''s social impact mission?',
   'DMT uses Muay Thai, education and personal development to help young people build discipline, confidence and a brighter future.',
   array['mission', 'misi', 'impact'], 'current', 1, 'From the website''s current wording. DMT to confirm.')
) as v (topic, question, answer, keywords, time_scope, sort_order, note)
join public.chat_topics t on t.slug = v.topic
where not exists (select 1 from public.knowledge_entries e where e.question = v.question);

-- The AIU question moves next to the locations.
update public.knowledge_entries e set topic_id = t.id
from public.chat_topics t
where t.slug = 'dmt-academy' and e.question = 'Will DMT run a gym at AIU in Kedah?' and e.status = 'draft';

-- What the answers are drawn from ---------------------------------------------------

insert into public.knowledge_sources (entry_id, service_id)
select e.id, s.id from public.knowledge_entries e cross join public.services s
where e.status = 'draft' and (
  (e.question = 'What does DMT do?'
    and s.slug in ('dragon-muay-thai-gym', 'mobile-muay-thai', 'sports-entrepreneurship', 'csr-partnerships'))
  or (e.question = 'How do I book at Dragon Muay Thai Gym?' and s.slug = 'dragon-muay-thai-gym')
)
on conflict do nothing;

-- Publish the menu, only if an approver was named --------------------------------------

do $$
declare
  v_email text := lower(trim(current_setting('chatbot.approver_email')));
  v_record record;
begin
  if v_email = 'replace-with-approver-email' then return; end if;
  perform set_config('request.jwt.claims', (
    select jsonb_build_object('sub', u.id, 'role', 'authenticated')::text from auth.users u where lower(u.email) = v_email
  ), true);

  for v_record in
    select 'site_content_blocks' as type, b.id, b.updated_at from public.site_content_blocks b
      where b.key = 'chatbot.welcome' and b.status = 'draft'
    union all
    select 'chat_topics', t.id, t.updated_at from public.chat_topics t
      where t.slug in ('about-dmt', 'our-services', 'dmt-academy', 'our-impact', 'general-enquiries', 'success-stories')
        and t.status = 'draft'
    union all
    select 'knowledge_entries', e.id, e.updated_at from public.knowledge_entries e
      where e.question in ('What does DMT do?', 'Will DMT run a gym at AIU in Kedah?') and e.status = 'draft'
  loop
    perform private.publish_content(v_record.type, v_record.id, v_record.updated_at);
  end loop;
  perform set_config('request.jwt.claims', '', true);
end
$$;

commit;

select 'welcome' as type, headline_lead as name, status::text from public.site_content_blocks where key = 'chatbot.welcome'
union all select 'topic', label, status::text from public.chat_topics
union all select 'question', question, status::text from public.knowledge_entries
order by 1 desc, 3 desc, 2;
