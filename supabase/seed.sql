-- ===========================================================================
-- Discover Muaythai: initial content
--
-- Run ONCE, after setup.sql and after the first admin exists (first-admin.sql).
--
-- Six records are published, in the name of the approver given below, who must
-- have agreed to them beforehand:
--   - the four service names, without descriptions;
--   - the AIU gym in Kedah, as PLANNED, with what is unconfirmed listed as such;
--   - Kedah itself, as a name only, because the gym is in it.
-- Everything else is a draft that visitors cannot see.
--
-- Left out on purpose, because DMT has not confirmed them: the WhatsApp, phone and
-- email on the current website, the value of every impact figure, the placeholder
-- success stories, and PETRONAS, IQUINAS and YaSan Hatalega. No photos are loaded:
-- files are uploaded later.
--
-- It is one transaction: if any step fails, nothing is added.
-- ===========================================================================

begin;

-- The approver's login email. Fill it in IN THE SQL EDITOR ONLY; don't save a real
-- address in this file.
select set_config('seed.approver_email', 'REPLACE-WITH-APPROVER-EMAIL', true);

do $$
begin
  if to_regclass('private.staff_profiles') is null then
    raise exception 'STOPPED: run setup.sql first.';
  end if;
  if not exists (
    select 1 from private.staff_profiles s join auth.users u on u.id = s.id
    where lower(u.email) = lower(trim(current_setting('seed.approver_email')))
      and s.is_active and s.role in ('approver', 'admin')
  ) then
    raise exception 'STOPPED: "%" is not an active approver or admin. Set the email near the top of this script.',
      current_setting('seed.approver_email');
  end if;
  if exists (select 1 from public.services) then
    raise exception 'STOPPED: there is content already. The seed runs once, on an empty database.';
  end if;
end
$$;

-- Organisation ---------------------------------------------------------------

insert into public.organisation_settings (name, tagline, descriptor, mission, footer_text, internal_note) values (
  'Discover Muaythai', 'Birth of a Hero', 'Social Enterprise for Youth Empowerment',
  'Discover Muaythai empowers young people through Muaythai training, education and life skills development, helping them build discipline, confidence and a brighter future.',
  'Empowering young people through Muay Thai, education and personal development across Malaysia.',
  'Current website copy, to be confirmed. The footer says "DMT Malaysia": confirm the official name. "background" is empty: DMT to supply it.'
);

insert into public.contact_channels (kind, label, url, is_primary, sort_order, internal_note) values
  ('facebook', 'DMT on Facebook', 'https://www.facebook.com/dmtmalaysia', true, 1, 'Linked from the current website. Confirm before publishing.'),
  ('instagram', 'DMT on Instagram', 'https://www.instagram.com/discovermuaythai', true, 2, 'Linked from the current website. Confirm before publishing.');

-- Services -------------------------------------------------------------------

insert into public.services (slug, name, time_scope, sort_order, internal_note) values
  ('dragon-muay-thai-gym', 'Dragon Muay Thai Gym', 'current', 1,
   'Name confirmed. Website copy to confirm: "Our home academy for Muay Thai training, character building and athlete development."'),
  ('mobile-muay-thai', 'Mobile Muay Thai', 'current', 2,
   'Name confirmed. Website copy to confirm: "Bringing professional Muay Thai training to schools, workplaces and communities."'),
  ('sports-entrepreneurship', 'Sports Entrepreneurship and Personal Development', 'current', 3,
   'Name confirmed. Website copy to confirm: "Building mindset, life skills and entrepreneurial thinking through sport and real-world learning."'),
  ('csr-partnerships', 'CSR Partnerships', 'current', 4,
   'Name confirmed. Website copy to confirm: "Working with organisations to deliver social-impact programmes that create lasting change."');

-- Partners: only the client's own. Not published until each gives permission ----

insert into public.partners (slug, name, type, sort_order, internal_note) values
  ('maybank', 'Maybank', 'company', 1, 'Needs permission to show the name and logo.'),
  ('insken', 'INSKEN', 'government', 2, 'Needs permission to show the name and logo.'),
  ('aiu', 'Albukhary International University', 'university', 3, 'Needs permission to show the name and logo.');

-- Locations -----------------------------------------------------------------

insert into public.locations (slug, name, kind, state, time_scope, sort_order, internal_note) values
  ('kuala-lumpur', 'Kuala Lumpur', 'region', 'Kuala Lumpur', null, 1,
   'Confirm what runs here today. Website copy: "Dragon Muay Thai Gym and training centre in Jalan Alor, Kuala Lumpur."'),
  ('kedah', 'Kedah', 'region', 'Kedah', 'planned', 2,
   'Published as a name only, for the planned AIU gym. Website copy to confirm: "Youth and community programmes, including Mobile Muay Thai."'),
  ('sabah', 'Sabah', 'region', 'Sabah', null, 3,
   'Confirm whether the Academy here is current or historical. Website copy: "Training, school engagement and youth development activities."'),
  ('sarawak', 'Sarawak', 'region', 'Sarawak', null, 4,
   'Confirm whether the Academy here is current or historical. Website copy: "Community programmes and Muay Thai training engagements."');

insert into public.locations
  (slug, name, kind, parent_id, host_partner_id, state, time_scope, summary, unconfirmed_details, sort_order, internal_note)
values (
  'aiu-gym-kedah', 'Gym at Albukhary International University (AIU)', 'gym',
  (select id from public.locations where slug = 'kedah'), (select id from public.partners where slug = 'aiu'),
  'Kedah', 'planned',
  'DMT will manage the gym at Albukhary International University (AIU) in Kedah and offer Muay Thai classes there.',
  array['Opening date', 'Class schedule', 'Prices', 'Membership fees', 'Enrolment details', 'Public access'], 1,
  'Keep separate from Dragon Muay Thai Gym until DMT confirms the official name and relationship. Coordinates not confirmed, so it is not on the map.'
);

-- Academy -------------------------------------------------------------------

insert into public.academy_programmes (slug, name, sort_order, internal_note) values
  ('dmt-academy', 'DMT Academy', 1, 'DMT to supply the description, and say where it runs today.'),
  ('dmt-btmma-academy', 'DMT x BTMMA Academy', 2, 'Named in DMT''s post about Batch 14/26. Confirm how it relates to the DMT Academy.');

insert into public.academy_intakes
  (programme_id, location_id, batch_label, participant_count, summary, time_scope, internal_note)
select p.id, l.id, v.batch_label, v.participant_count, v.summary, v.time_scope::public.time_scope, v.note
from (values
  ('dmt-academy', null, 'Batch 11', null::integer, null, null, 'Mentioned in the INSKEN post. Dates, place and numbers needed.'),
  ('dmt-academy', null, 'Batch 12', null, null, null, 'Mentioned in the INSKEN post. Dates, place and numbers needed.'),
  ('dmt-academy', null, 'Batch 13', null, 'Trained at Superbon Muaythai Academy in Bangkok.', null,
   'From DMT''s post. Dates, home location and numbers needed. Is the batch finished?'),
  ('dmt-btmma-academy', 'sabah', 'Batch 14/26', 16, 'Four months of training, with a graduation night in Kota Kinabalu.', 'historical',
   'From DMT''s post. Dates needed.')
) as v (programme, location, batch_label, participant_count, summary, time_scope, note)
join public.academy_programmes p on p.slug = v.programme
left join public.locations l on l.slug = v.location;

-- Impact: the labels only. Values wait for DMT. --------------------------------

insert into public.impact_stats (slug, label, sort_order, internal_note) values
  ('youth-reached', 'Youth Reached', 1, 'The website shows 140+ ("Youth Reached" and "Youth Empowered"). Unconfirmed.'),
  ('employed', 'Employed', 2, 'The website shows 80%. Unconfirmed.'),
  ('further-study', 'Progressed to Further Study', 3, 'CONFLICT: the website shows 60%+ in the hero and 10% in the impact section. Unconfirmed.'),
  ('lectures-delivered', 'Lectures Delivered', 4, 'The website shows 14. Unconfirmed.'),
  ('active-programmes', 'Active Programmes', 5, 'The website shows 15+. Unconfirmed.'),
  ('partner-organisations', 'Partner Organisations', 6, 'The website shows 20+. Unconfirmed.');

-- Partnerships: the client's own three -----------------------------------------

insert into public.partnerships
  (partner_id, title, summary, starts_on, ends_on, date_label, time_scope, is_featured, sort_order, internal_note)
select p.id, v.title, v.summary, v.starts_on::date, v.ends_on::date, v.date_label, 'historical', true, v.sort_order, v.note
from (values
  ('maybank', 'Corporate Workshop', 'Self-defence training for staff during Mental Health Week.', null, null, 'Mental Health Week', 1, 'Date needed.'),
  ('insken', 'Entrepreneurship', 'Training that upskilled over 50 people in the sports industry.', null, null, 'Oct 2025', 2, 'The date is the post''s; the training had just ended.'),
  ('aiu', 'University Event', 'ISBCE 2026: a social business conference and exhibition in Alor Setar.', '2026-10-13', '2026-10-15', '13–15 Oct 2026', 3, null)
) as v (partner, title, summary, starts_on, ends_on, date_label, sort_order, note)
join public.partners p on p.slug = v.partner;

-- News: DMT's seven posts, as drafts -------------------------------------------

insert into public.article_categories (slug, name, sort_order) values
  ('community', 'Community', 1), ('programme', 'Programme', 2), ('partnership', 'Partnership', 3), ('athlete', 'Athlete', 4);

insert into public.articles
  (slug, title, summary, category_id, event_date, date_precision, date_label, partnership_id, location_id, intake_id, sort_order, internal_note)
select v.slug, v.title, v.summary, c.id, v.event_date::date, v.date_precision, v.date_label, h.id, l.id, i.id, v.sort_order, v.note
from (values
  ('isbce-2026', 'DMT Joins ISBCE 2026 in Alor Setar',
   'We joined Albukhary International University''s International Social Business Conference & Exhibition, meeting its students and community.',
   'partnership', '2026-10-13', 'day', '13–15 Oct 2026', 'aiu', 'kedah', null, 1, null),
  ('btmma-batch-14-26', '16 Sabah Youths Graduate from DMT x BTMMA Academy',
   'Batch 14/26 completed four months of training with determination and unity, and celebrated a proud night with their families in Kota Kinabalu.',
   'programme', null, null, 'Batch 14/26', null, 'sabah', 'Batch 14/26', 2, 'Date needed.'),
  ('maybank-self-defence', 'Maybank Self-Defence Workshop with Amisha Azril',
   'Maybank staff learned self-defence with Malaysia''s top female fighter Amisha Azril for mental health week, gaining confidence and awareness.',
   'community', null, null, 'Mental Health Week', 'maybank', null, null, 3, 'Date needed.'),
  ('dmt-academy-batch-13', 'DMT Academy Batch 13 Trains at Superbon, Bangkok',
   'A training camp at Superbon Muaythai Academy, for many their first trip abroad, and a night at Lumpinee Stadium cheering on Johan Ghazali.',
   'programme', null, null, 'Batch 13', null, null, 'Batch 13', 4, 'Date needed.'),
  ('haikal-winning-streak', 'Haikal Extends His Winning Streak to Four in Thailand',
   'Four straight wins for Mohd Haikal Raffi in Bangkok, Roi Et, Surin and Khon Kaen, made possible with the support of Watthanaya.',
   'athlete', null, null, '4 Straight Wins', null, null, null, 5, 'Date needed.'),
  ('rentap-fc-karisma-arena', 'DMT Fighters Step Up at Rentap FC',
   'A full house for Rentap FC''s first show on the peninsula: a stylish win for one of our fighters, and all three gave their best in the ring.',
   'athlete', null, null, 'Fight Night, Karisma Arena', null, null, null, 6, 'Date needed.'),
  ('insken-sports-business', 'DMT and INSKEN Wrap Up Sports Business Training',
   'Two batches of training with INSKEN to upskill sports businesses, run alongside DMT Batches 11 & 12, reaching over 50 people in the industry.',
   'partnership', '2025-10-01', 'month', 'Oct 2025', 'insken', null, null, 7, 'The date is the post''s.')
) as v (slug, title, summary, category, event_date, date_precision, date_label, partner, location, batch, sort_order, note)
join public.article_categories c on c.slug = v.category
left join public.partners p on p.slug = v.partner
left join public.partnerships h on h.partner_id = p.id
left join public.locations l on l.slug = v.location
left join public.academy_intakes i on i.batch_label = v.batch;

-- Get Involved --------------------------------------------------------------

insert into public.involvement_options (slug, title, summary, features, button_label, enquiry_type, sort_order, internal_note) values
  ('join-a-programme', 'Join a Programme', 'Access Muay Thai training, life skills and youth development activities.',
   array['Training', 'Character Building', 'Life Skills'], 'Enquire About Training', 'academy', 1, 'Current website copy, to be confirmed.'),
  ('partner-with-dmt', 'Partner with DMT', 'Create impact with us through CSR, youth programmes and community initiatives.',
   array['CSR Programmes', 'Youth Engagement', 'Brand Visibility'], 'Discuss a Partnership', 'partnership', 2, 'Current website copy, to be confirmed.'),
  ('support-our-mission', 'Support Our Mission', 'Help us deliver more opportunities for young people through funding, equipment or in-kind support.',
   array['Resources', 'Equipment', 'Events'], 'Contribute or Support', 'support', 3, 'Current website copy, to be confirmed.');

-- Hero slides ---------------------------------------------------------------
-- Line breaks in the text are the mockups' own.

insert into public.hero_slides
  (slug, chapter_label, design, layout_preset, eyebrow, headline_lead, headline_accent, subheadline,
   primary_label, primary_target, secondary_label, secondary_target, secondary_action, duration_ms, sort_order, internal_note)
values
  ('birth-of-a-hero', 'Birth of a Hero', 'neon', 'neon-team-portrait', 'Birth of a Hero', 'More Than', 'a Fight.',
   'Building stronger futures through Muay Thai, education and opportunity.',
   'Discover Our Impact', '#our-impact', 'Watch Our Story', '#our-story', 'link', 4000, 1,
   'Current website copy. There is no "our story" video yet.'),
  ('mobile-muay-thai', 'Mobile Muay Thai', 'paper', 'paper-cards', 'Mobile Muay Thai', 'Training That', 'Comes to You.',
   E'Bringing professional Muay Thai training,\ndiscipline and personal development\ndirectly to schools, workplaces and communities.',
   'Book a Training Programme', '#book', 'Watch in Action', '#watch', 'link', 4000, 2,
   'Current website copy. There is no booking page or video yet.'),
  ('beyond-the-ring', 'Beyond the Ring', 'neon', 'neon-gallery', 'Sports Entrepreneurship', 'Beyond the Ring.',
   E'Building Skills.\nShaping Futures.',
   E'Developing the mindset, confidence and\npractical skills young people need to succeed\nbeyond the ring.',
   'Explore Our Programmes', '#programmes', 'See the Experience', '#experience', 'link', 9000, 3,
   'Current website copy. The buttons lead nowhere yet.'),
  ('csr-partnerships', 'CSR Partnerships', 'neon', 'neon-video', 'CSR Partnerships', 'Together, We Create', 'Lasting Impact.',
   E'We work with organisations to deliver\nmeaningful programmes that empower\nyoung people and strengthen communities.',
   'Partner With Us', '#partner', 'Watch in Action', null, 'play_video', 6000, 4,
   'Current website copy. The video looks like stock footage: confirm its licence.');

insert into public.hero_slide_highlights (slide_id, impact_stat_id, label, icon_key, sort_order)
select s.id, i.id, v.label, v.icon_key, v.sort_order
from (values
  ('birth-of-a-hero', 'youth-reached', 'Youth Empowered', 'people', 1),
  ('birth-of-a-hero', 'further-study', 'Further Education', 'education', 2),
  ('birth-of-a-hero', null, E'Employment\n& Life Skills', 'work', 3),
  ('mobile-muay-thai', null, E'Schools &\nYouth Groups', 'school', 1),
  ('mobile-muay-thai', null, E'Corporate &\nWorkplaces', 'work', 2),
  ('mobile-muay-thai', null, E'Communities &\nPrivate Groups', 'people', 3),
  ('beyond-the-ring', null, 'Leadership', 'leadership', 1),
  ('beyond-the-ring', null, 'Teamwork', 'teamwork', 2),
  ('beyond-the-ring', null, 'Entrepreneurship', 'idea', 3),
  ('beyond-the-ring', null, 'Life Skills', 'growth', 4),
  ('csr-partnerships', null, E'Corporate\nPartnerships', 'partnership', 1),
  ('csr-partnerships', null, E'Youth\nEmpowerment', 'people', 2),
  ('csr-partnerships', null, E'Community\nImpact', 'community', 3)
) as v (slide, stat, label, icon_key, sort_order)
join public.hero_slides s on s.slug = v.slide
left join public.impact_stats i on i.slug = v.stat;

-- Section headings and calls to action ------------------------------------------

insert into public.site_content_blocks
  (key, section, eyebrow, headline_lead, headline_accent, body, items, primary_label, primary_target, secondary_label, secondary_target, sort_order, internal_note)
select v.key, v.section, v.eyebrow, v.lead, v.accent, v.body, v.items, v.label1, v.target1, v.label2, v.target2, v.sort_order,
       'Current website copy, to be confirmed.'
from (values
  ('impact.header', 'impact', 'The difference we make', 'Impact at a', 'Glance.',
   E'Every session is a step towards\nconfidence, opportunity and\na stronger future.', '{}'::text[],
   'Explore Our Impact', '#impact', null, null, 1),
  ('stories.header', 'stories', 'Real people. Real progress.', E'Every journey\nstarts', 'somewhere.',
   E'Meet young people who have built\nconfidence, gained opportunities and\ncreated brighter futures through\nMuay Thai, education and opportunity.', '{}',
   'Explore all stories', '#all-stories', null, null, 2),
  ('programmes.header', 'programmes', 'What we do', 'Our Programmes &', 'Services.',
   E'Four core offerings that use Muay Thai, education and\npersonal development to empower young people,\nworkplaces and communities.', '{}',
   'Explore All Services', '#all-programmes', null, null, 3),
  ('reach.header', 'reach', 'Where we are active', 'Our Reach &', 'Current Engagements.',
   E'Delivering Muay Thai, education and youth development\nprogrammes across Malaysia, with continued growth\nin schools, communities and workplaces.', '{}',
   'View All Engagements', '#engagements', 'Watch in Action', '#watch', 4),
  ('reach.recent', 'reach', null, 'Recent Engagements', null, null, '{}', 'View All Updates', '#updates', null, null, 5),
  ('news.header', 'news', 'News & Updates', 'The Latest from', 'DMT.',
   E'Programme highlights, community stories,\npartnerships and upcoming events from our network.', '{}',
   'View All Updates', '#updates', null, null, 6),
  ('partners.header', 'partners', 'Our Partners & Collaborators', 'Trusted Partnerships.', 'Shared Impact.',
   E'We work with companies, schools and organisations to\ncreate real opportunities for young people through\nMuay Thai, education and personal development.', '{}',
   'View All Partnerships', '#partnerships', null, null, 7),
  ('partners.cta', 'partners', null, 'Become a Partner.', null,
   'Let’s create more opportunities for young people, together.', '{}', 'Start a Conversation', '#contact', null, null, 8),
  ('locations.header', 'locations', 'Where We Work', E'Across\nMalaysia.', E'In Local\nCommunities.',
   E'DMT delivers Muay Thai, youth\ndevelopment and community\nprogrammes in multiple states,\nbringing opportunity, discipline\nand positive change to young\npeople across Malaysia.', '{}',
   null, null, null, null, 9),
  ('locations.cta', 'locations', null, 'Bring DMT to Your Community', null,
   'Partner with us to deliver programmes in your area.', '{}', 'Get in Touch', '#contact', null, null, 10),
  ('involved.header', 'involved', 'Get Involved', 'Be Part of', 'DMT’s Impact.',
   E'There are many ways to support our mission of empowering\nyoung people through Muay Thai, education and personal\ndevelopment.', '{}',
   null, null, null, null, 11),
  ('involved.who', 'involved', null, 'Who Can Get Involved?', null, null,
   array['Individuals', 'Schools', 'Organisations', 'Companies', 'Communities'], null, null, null, null, 12),
  ('contact.header', 'contact', 'Ready to Make a Difference?', E'Let’s Create More\nOpportunities for', 'Young People.',
   E'Get in touch with our team to join a programme,\nexplore a partnership or support our mission.', '{}',
   null, null, null, null, 13)
) as v (key, section, eyebrow, lead, accent, body, items, label1, target1, label2, target2, sort_order);

-- Chatbot -------------------------------------------------------------------

insert into public.chat_topics (slug, label, lists_content, sort_order) values
  ('our-services', 'Our Services', 'services', 1),
  ('dmt-academy', 'DMT Academy', 'academy_programmes', 2),
  ('our-impact', 'Our Impact', 'impact_stats', 3),
  ('partnerships-csr', 'Partnerships & CSR', 'partnerships', 4),
  ('general-enquiries', 'General Enquiries', 'contact_channels', 5);

insert into public.chat_topics (parent_id, slug, label, lists_content, sort_order)
select t.id, v.slug, v.label, v.lists_content, v.sort_order
from (values
  ('general-enquiries', 'where-we-work', 'Where We Work', 'locations', 1),
  ('general-enquiries', 'get-involved', 'Get Involved', 'involvement_options', 2),
  ('our-impact', 'success-stories', 'Success Stories', 'success_stories', 1)
) as v (parent, slug, label, lists_content, sort_order)
join public.chat_topics t on t.slug = v.parent;

insert into public.knowledge_entries (topic_id, question, keywords, time_scope, sort_order, internal_note)
select t.id, v.question, v.keywords, v.time_scope::public.time_scope, v.sort_order, v.note
from (values
  ('our-services', 'What services does DMT offer?', array['services', 'programmes', 'perkhidmatan', 'program'], 'current', 1,
   'Answered by the linked services. Add an answer of your own if needed.'),
  ('where-we-work', 'Will DMT run a gym at AIU in Kedah?', array['AIU', 'Albukhary', 'Alor Setar', 'Kedah', 'gym', 'gim'], 'planned', 1,
   'Answered by the linked location, which lists what is unconfirmed.')
) as v (topic, question, keywords, time_scope, sort_order, note)
join public.chat_topics t on t.slug = v.topic;

insert into public.knowledge_sources (entry_id, service_id)
select e.id, s.id from public.knowledge_entries e cross join public.services s where e.question = 'What services does DMT offer?';
insert into public.knowledge_sources (entry_id, location_id)
select e.id, l.id from public.knowledge_entries e cross join public.locations l
where e.question = 'Will DMT run a gym at AIU in Kedah?' and l.slug = 'aiu-gym-kedah';

-- Publish the six confirmed records, through the same function and the same checks
-- as any other approval, in the approver's name ---------------------------------

do $$
declare
  v_record record;
begin
  perform set_config('request.jwt.claims', (
    select jsonb_build_object('sub', u.id, 'role', 'authenticated')::text
    from auth.users u where lower(u.email) = lower(trim(current_setting('seed.approver_email')))
  ), true);

  for v_record in
    select 'services' as type, s.id, s.updated_at, s.sort_order from public.services s
    union all
    select 'locations', l.id, l.updated_at, 10 from public.locations l where l.slug in ('kedah', 'aiu-gym-kedah')
    order by 4
  loop
    perform private.publish_content(v_record.type, v_record.id, v_record.updated_at);
  end loop;

  perform private.log_action('seed', null, null, false, jsonb_build_object('published', 6));
  perform set_config('request.jwt.claims', '', true);
end
$$;

commit;

select 'services' as type, name, status, time_scope, unconfirmed_details from public.services where status = 'published'
union all
select 'locations', name, status, time_scope, unconfirmed_details from public.locations where status = 'published'
order by 1 desc, 2;
