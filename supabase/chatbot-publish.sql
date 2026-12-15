-- ===========================================================================
-- Discover Muaythai: publish the reviewed chatbot content
--
-- Run AFTER reading what chatbot-knowledge.sql added, in /admin/website. It
-- publishes, in the approver's name:
--   - drafts whose staff note starts with "READY:" (questions, menu buttons,
--     locations), exactly as they read now, with any edits made since;
--   - the proposals from chatbot-knowledge.sql that are still open.
-- It never touches "CONFIRM FIRST:".
--
-- To hold something back: change READY in its note to HOLD, or reject the proposal.
-- It is one transaction: if any step fails, nothing is published.
-- ===========================================================================

begin;

-- Fill it in IN THE SQL EDITOR ONLY; don't save a real address in this file.
select set_config('publish.approver_email', 'REPLACE-WITH-APPROVER-EMAIL', true);

do $$
declare
  v_email text := lower(trim(current_setting('publish.approver_email')));
  v_approver uuid;
  v record;
begin
  select u.id into v_approver from private.staff_profiles s join auth.users u on u.id = s.id
  where lower(u.email) = v_email and s.is_active and s.role in ('approver', 'admin');
  if v_approver is null then
    raise exception 'STOPPED: "%" is not an active approver or admin. Fill in the email near the top.', v_email;
  end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_approver, 'role', 'authenticated')::text, true);

  for v in select id from public.content_revisions where state = 'proposed' and note = 'Chatbot knowledge brief' loop
    perform private.approve_revision(v.id);
  end loop;

  for v in
    select 'chat_topics' as type, id, updated_at from public.chat_topics where status = 'draft' and internal_note like 'READY:%'
    union all select 'locations', id, updated_at from public.locations where status = 'draft' and internal_note like 'READY:%'
    union all select 'service_locations', id, updated_at from public.service_locations where status = 'draft' and internal_note like 'READY:%'
    union all select 'knowledge_entries', id, updated_at from public.knowledge_entries where status = 'draft' and internal_note like 'READY:%'
  loop
    perform private.publish_content(v.type, v.id, v.updated_at);
  end loop;
  perform set_config('request.jwt.claims', '', true);
end
$$;

commit;

select 'menu' as type, label as name, status::text from public.chat_topics
union all select 'location', name, status::text from public.locations
union all select 'question', question, status::text from public.knowledge_entries
order by 3 desc, 1, 2;
