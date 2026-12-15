-- ===========================================================================
-- Access and security tests: visitor, editor, approver, admin and others
--
-- Run setup.sql first (seed.sql may have been run or not). Paste into the SQL
-- Editor and run. Everything the tests create, including their temporary logins
-- (@example.invalid), is undone before the results are shown.
--
-- Every row should say PASS. Failures are listed first.
--
-- Not covered, because it can't be tested from SQL: uploading and deleting real
-- files through the Storage API, and the Auth settings (sign-ups must be off).
-- ===========================================================================

create or replace function pg_temp.run_security_tests()
returns table (result text, who text, test text, expected text, got text)
language plpgsql
as $tests$
declare
  v_me text := current_user;
  c record;
  v_role text;
  v_sub text;
  v_rows integer;
  v_got text;
  v_detail text;
  v_out jsonb := '[]';
begin
  -- The inner block ends by raising an error on purpose, which undoes all it did.
  -- v_out is an ordinary variable, so the results survive.
  begin
    insert into auth.users (id, aud, role, email, email_confirmed_at)
    select ('00000000-0000-4000-8000-00000000000' || n)::uuid, 'authenticated', 'authenticated',
           'dmt-test-' || n || '@example.invalid', now()
    from generate_series(1, 8) n;
    insert into private.staff_profiles (id, display_name, role, can_handle_enquiries, is_active) values
      ('00000000-0000-4000-8000-000000000001', 'Test editor', 'editor', false, true),
      ('00000000-0000-4000-8000-000000000002', 'Test approver', 'approver', false, true),
      ('00000000-0000-4000-8000-000000000003', 'Test admin', 'admin', false, true),
      ('00000000-0000-4000-8000-000000000004', 'Test enquiry handler', 'editor', true, true),
      ('00000000-0000-4000-8000-000000000005', 'Test former approver', 'approver', false, false);
      -- 6 has a login but is not staff; 7 and 8 are spare logins.

    -- Expected: "rows N" | "denied" (no permission) | "refused" (breaks a rule) | "not found" | "ok"
    for c in select * from (values

      -- Creating and editing drafts ------------------------------------------
      ('editor', 'creates a draft',
        $$insert into public.services (slug, name, summary, time_scope, internal_note)
          values ('zz-test', 'Test service', 'First text', 'current', 'For staff only')$$, 'rows 1'),
      ('editor', 'edits a draft', $$update public.services set summary = 'Second text' where slug = 'zz-test'$$, 'rows 1'),
      ('editor', 'is recorded as the author',
        $$select 1 from public.services where slug = 'zz-test' and created_by = auth.uid() and status = 'draft' and verified_by is null$$, 'rows 1'),
      ('visitor', 'cannot see a draft', $$select id from public.services where slug = 'zz-test'$$, 'rows 0'),
      ('not staff', 'cannot see a draft', $$select id from public.services where slug = 'zz-test'$$, 'rows 0'),
      ('visitor', 'cannot create content', $$insert into public.services (slug, name) values ('zz-visitor', 'x')$$, 'denied'),
      ('visitor', 'cannot change content', $$update public.services set name = 'x'$$, 'denied'),
      ('visitor', 'cannot delete content', $$delete from public.services$$, 'denied'),
      ('not staff', 'cannot create content', $$insert into public.services (slug, name) values ('zz-outsider', 'x')$$, 'denied'),
      ('former approver', 'cannot create content', $$insert into public.services (slug, name) values ('zz-former', 'x')$$, 'denied'),
      ('editor', 'cannot delete a draft', $$delete from public.services where slug = 'zz-test'$$, 'rows 0'),

      -- Ways round approval --------------------------------------------------
      ('editor', 'cannot create a record already published',
        $$insert into public.services (slug, name, status) values ('zz-direct', 'x', 'published')$$, 'denied'),
      ('editor', 'cannot set the status', $$update public.services set status = 'published' where slug = 'zz-test'$$, 'denied'),
      ('editor', 'cannot set who verified it',
        $$update public.services set verified_by = '00000000-0000-4000-8000-000000000002' where slug = 'zz-test'$$, 'denied'),
      ('editor', 'cannot set who created it',
        $$update public.services set created_by = '00000000-0000-4000-8000-000000000002' where slug = 'zz-test'$$, 'denied'),
      ('editor', 'cannot publish',
        $$select public.publish_content('services', id, updated_at) from public.services where slug = 'zz-test'$$, 'denied'),
      ('editor', 'cannot archive',
        $$select public.archive_content('services', id) from public.services where slug = 'zz-test'$$, 'denied'),
      ('editor', 'cannot call the inner functions',
        $$select private.set_status('services', id, 'published') from public.services where slug = 'zz-test'$$, 'denied'),
      ('approver', 'cannot set the status directly either',
        $$update public.services set status = 'published' where slug = 'zz-test'$$, 'denied'),
      ('approver', 'cannot name someone else as verifier',
        $$update public.services set verified_by = '00000000-0000-4000-8000-000000000003' where slug = 'zz-test'$$, 'denied'),
      ('admin', 'cannot set the status directly either',
        $$update public.services set status = 'published' where slug = 'zz-test'$$, 'denied'),
      ('visitor', 'cannot publish',
        $$select public.publish_content('services', '00000000-0000-4000-8000-000000000099', now())$$, 'denied'),
      ('not staff', 'cannot publish',
        $$select public.publish_content('services', '00000000-0000-4000-8000-000000000099', now())$$, 'denied'),
      ('former approver', 'cannot publish',
        $$select public.publish_content('services', '00000000-0000-4000-8000-000000000099', now())$$, 'denied'),
      ('dashboard', 'cannot publish without a staff login',
        $$update public.services set status = 'published' where slug = 'zz-test'$$, 'denied'),
      ('dashboard', 'cannot add a published record',
        $$insert into public.services (slug, name, status) values ('zz-direct', 'x', 'published')$$, 'denied'),

      -- Review and publishing ------------------------------------------------
      ('editor', 'submits for review', $$select public.submit_for_review('services', id) from public.services where slug = 'zz-test'$$, 'ok'),
      ('editor', 'cannot edit during review', $$update public.services set summary = 'Sneaked in' where slug = 'zz-test'$$, 'rows 0'),
      ('approver', 'cannot edit during review', $$update public.services set summary = 'Sneaked in' where slug = 'zz-test'$$, 'denied'),
      ('approver', 'cannot publish a version they have not seen',
        $$select public.publish_content('services', id, updated_at - interval '1 second') from public.services where slug = 'zz-test'$$, 'refused'),
      ('approver', 'publishes', $$select public.publish_content('services', id, updated_at) from public.services where slug = 'zz-test'$$, 'ok'),
      ('approver', 'is stamped as the verifier',
        $$select 1 from public.services where slug = 'zz-test' and status = 'published' and verified_by = auth.uid()
            and verified_at is not null and published_at is not null$$, 'rows 1'),
      ('dashboard', 'audit: approving someone else''s work is not a self-approval',
        $$select 1 from private.audit_log a join public.services s on s.id = a.entity_id
          where s.slug = 'zz-test' and a.action = 'publish' and not a.is_self_approval
            and a.actor_id = '00000000-0000-4000-8000-000000000002'$$, 'rows 1'),
      ('visitor', 'sees it once published', $$select id, name, summary from public.services where slug = 'zz-test'$$, 'rows 1'),
      ('not staff', 'gains nothing from a login', $$select id from public.services where slug = 'zz-test'$$, 'rows 0'),
      ('visitor', 'cannot read internal notes', $$select internal_note from public.services where slug = 'zz-test'$$, 'denied'),
      ('visitor', 'cannot read who verified it', $$select verified_by from public.services where slug = 'zz-test'$$, 'denied'),
      ('visitor', 'cannot read every column at once', $$select * from public.services$$, 'denied'),

      -- Published content ----------------------------------------------------
      ('editor', 'cannot edit published content', $$update public.services set summary = 'Changed' where slug = 'zz-test'$$, 'rows 0'),
      ('editor', 'proposes a change',
        $$insert into public.content_revisions (entity_type, entity_id, base_updated_at, changes)
          select 'services', id, updated_at, '{"summary": "Proposed text"}' from public.services where slug = 'zz-test'$$, 'rows 1'),
      ('editor', 'cannot propose a new status',
        $$insert into public.content_revisions (entity_type, entity_id, base_updated_at, changes)
          select 'services', id, updated_at, '{"status": "archived"}' from public.services where slug = 'zz-test'$$, 'denied'),
      ('editor', 'cannot propose changes to other tables',
        $$insert into public.content_revisions (entity_type, entity_id, base_updated_at, changes)
          select 'staff_profiles', id, updated_at, '{"role": "admin"}' from public.services where slug = 'zz-test'$$, 'refused'),
      ('editor', 'cannot apply their own proposal',
        $$select public.approve_revision(id) from public.content_revisions where changes ->> 'summary' = 'Proposed text'$$, 'denied'),
      ('editor', 'cannot mark a proposal approved', $$update public.content_revisions set state = 'approved'$$, 'denied'),
      ('visitor', 'cannot see proposals', $$select id from public.content_revisions$$, 'denied'),
      ('visitor', 'still sees the approved text',
        $$select 1 from public.services where slug = 'zz-test' and summary = 'Second text'$$, 'rows 1'),
      ('approver', 'applies the proposal',
        $$select public.approve_revision(id) from public.content_revisions where changes ->> 'summary' = 'Proposed text'$$, 'ok'),
      ('visitor', 'sees the new text', $$select 1 from public.services where slug = 'zz-test' and summary = 'Proposed text'$$, 'rows 1'),
      ('dashboard', 'audit: the proposal is logged, and not as a self-approval',
        $$select 1 from private.audit_log a join public.services s on s.id = a.entity_id
          where s.slug = 'zz-test' and a.action = 'approve_revision' and not a.is_self_approval$$, 'rows 1'),
      ('editor', 'proposes against an old version',
        $$insert into public.content_revisions (entity_type, entity_id, base_updated_at, changes)
          select 'services', id, updated_at - interval '1 minute', '{"summary": "Outdated text"}' from public.services where slug = 'zz-test'$$, 'rows 1'),
      ('approver', 'cannot apply an outdated proposal',
        $$select public.approve_revision(id) from public.content_revisions where changes ->> 'summary' = 'Outdated text'$$, 'refused'),
      ('approver', 'edits published content', $$update public.services set summary = 'Approver text' where slug = 'zz-test'$$, 'rows 1'),
      ('dashboard', 'audit: that edit is logged as a self-approval',
        $$select 1 from private.audit_log a join public.services s on s.id = a.entity_id
          where s.slug = 'zz-test' and a.action = 'edit_published' and a.is_self_approval$$, 'rows 1'),
      ('approver', 'cannot delete published content', $$delete from public.services where slug = 'zz-test'$$, 'rows 0'),
      ('dashboard', 'cannot delete published content', $$delete from public.services where slug = 'zz-test'$$, 'denied'),

      -- Approving one's own draft --------------------------------------------
      ('approver', 'creates a draft of their own',
        $$insert into public.services (slug, name, time_scope) values ('zz-own', 'Own service', 'current')$$, 'rows 1'),
      ('approver', 'may publish it',
        $$select public.publish_content('services', id, updated_at) from public.services where slug = 'zz-own'$$, 'ok'),
      ('dashboard', 'audit: it is logged as a self-approval',
        $$select 1 from private.audit_log a join public.services s on s.id = a.entity_id
          where s.slug = 'zz-own' and a.action = 'publish' and a.is_self_approval$$, 'rows 1'),
      ('approver', 'archives it', $$select public.archive_content('services', id) from public.services where slug = 'zz-own'$$, 'ok'),
      ('visitor', 'no longer sees it', $$select id from public.services where slug = 'zz-own'$$, 'rows 0'),
      ('editor', 'cannot bring back archived content',
        $$select public.return_to_draft('services', id) from public.services where slug = 'zz-own'$$, 'denied'),

      -- Rows that belong to a record -----------------------------------------
      ('dashboard', 'prepares a slide',
        $$insert into public.hero_slides (id, slug, chapter_label, headline_lead)
          values ('00000000-0000-4000-8000-0000000000a1', 'zz-slide', 'Test', 'Test')$$, 'rows 1'),
      ('editor', 'adds a highlight to a draft slide',
        $$insert into public.hero_slide_highlights (slide_id, label) values ('00000000-0000-4000-8000-0000000000a1', 'Fact')$$, 'rows 1'),
      ('visitor', 'cannot see a draft slide''s highlight',
        $$select id from public.hero_slide_highlights where slide_id = '00000000-0000-4000-8000-0000000000a1'$$, 'rows 0'),
      ('approver', 'publishes the slide',
        $$select public.publish_content('hero_slides', id, updated_at) from public.hero_slides where slug = 'zz-slide'$$, 'ok'),
      ('visitor', 'sees the highlight with its slide',
        $$select id, label from public.hero_slide_highlights where slide_id = '00000000-0000-4000-8000-0000000000a1'$$, 'rows 1'),
      ('editor', 'cannot add to a published slide',
        $$insert into public.hero_slide_highlights (slide_id, label) values ('00000000-0000-4000-8000-0000000000a1', 'Sneaked in')$$, 'denied'),
      ('editor', 'cannot change a published slide''s highlight',
        $$update public.hero_slide_highlights set label = 'x' where slide_id = '00000000-0000-4000-8000-0000000000a1'$$, 'denied'),
      ('editor', 'cannot remove a published slide''s highlight',
        $$delete from public.hero_slide_highlights where slide_id = '00000000-0000-4000-8000-0000000000a1'$$, 'denied'),
      ('dashboard', 'prepares an unconfirmed figure',
        $$insert into public.impact_stats (id, slug, label) values ('00000000-0000-4000-8000-0000000000a2', 'zz-stat', 'Test figure')$$, 'rows 1'),
      ('approver', 'cannot publish a figure without a value',
        $$select public.publish_content('impact_stats', id, updated_at) from public.impact_stats where slug = 'zz-stat'$$, 'refused'),
      ('approver', 'links the figure to the slide',
        $$update public.hero_slide_highlights set impact_stat_id = '00000000-0000-4000-8000-0000000000a2'
          where slide_id = '00000000-0000-4000-8000-0000000000a1'$$, 'rows 1'),
      ('visitor', 'does not see a highlight whose figure is unconfirmed',
        $$select id from public.hero_slide_highlights where slide_id = '00000000-0000-4000-8000-0000000000a1'$$, 'rows 0'),

      -- Media and consent ----------------------------------------------------
      ('dashboard', 'prepares a photo',
        $$insert into public.media_assets (id, bucket, path, kind, alt_text, rights_status)
          values ('00000000-0000-4000-8000-0000000000b1', 'site-media', 'zz-test/photo.webp', 'image', 'Test', 'owned')$$, 'rows 1'),
      ('approver', 'cannot publish a photo that is not uploaded',
        $$select public.publish_content('media_assets', id, updated_at) from public.media_assets where path = 'zz-test/photo.webp'$$, 'refused'),
      ('editor', 'cannot upload to the public bucket',
        $$insert into storage.objects (bucket_id, name) values ('site-media', 'zz-test/photo.webp')$$, 'denied'),
      ('visitor', 'cannot upload',
        $$insert into storage.objects (bucket_id, name) values ('media-drafts', 'zz-test/visitor.webp')$$, 'denied'),
      ('not staff', 'cannot upload',
        $$insert into storage.objects (bucket_id, name) values ('media-drafts', 'zz-test/outsider.webp')$$, 'denied'),
      ('editor', 'uploads a draft file',
        $$insert into storage.objects (bucket_id, name) values ('media-drafts', 'zz-test/draft.webp')$$, 'rows 1'),
      ('approver', 'uploads to the public bucket',
        $$insert into storage.objects (bucket_id, name) values ('site-media', 'zz-test/photo.webp')$$, 'rows 1'),
      ('approver', 'cannot overwrite a file',
        $$update storage.objects set name = 'zz-test/swapped.webp' where name = 'zz-test/photo.webp'$$, 'rows 0'),
      ('visitor', 'cannot list files', $$select name from storage.objects where name like 'zz-test/%'$$, 'rows 0'),
      ('approver', 'cannot publish a photo without consent',
        $$select public.publish_content('media_assets', id, updated_at) from public.media_assets where path = 'zz-test/photo.webp'$$, 'refused'),
      ('editor', 'cannot record consent',
        $$select public.save_consent('media_assets', '00000000-0000-4000-8000-0000000000b1', current_date - 1, 'Website')$$, 'denied'),
      ('approver', 'cannot open consent records',
        $$select * from public.list_consent('media_assets', '00000000-0000-4000-8000-0000000000b1')$$, 'denied'),
      ('admin', 'records consent',
        $$select public.save_consent('media_assets', '00000000-0000-4000-8000-0000000000b1', current_date - 1, 'Website')$$, 'ok'),
      ('approver', 'learns only that consent is valid',
        $$select 1 where public.check_consent('media_assets', '00000000-0000-4000-8000-0000000000b1')$$, 'rows 1'),
      ('approver', 'publishes the photo',
        $$select public.publish_content('media_assets', id, updated_at) from public.media_assets where path = 'zz-test/photo.webp'$$, 'ok'),
      ('approver', 'cannot swap the file behind it',
        $$update public.media_assets set path = 'zz-test/other.webp' where path = 'zz-test/photo.webp'$$, 'denied'),
      ('approver', 'adds the photo to the slide',
        $$insert into public.media_links (media_id, hero_slide_id)
          values ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000a1')$$, 'rows 1'),
      ('visitor', 'sees the photo''s link', $$select media_id from public.media_links where media_id = '00000000-0000-4000-8000-0000000000b1'$$, 'rows 1'),
      ('approver', 'cannot archive a photo in use',
        $$select public.archive_content('media_assets', '00000000-0000-4000-8000-0000000000b1')$$, 'refused'),
      ('admin', 'withdraws consent',
        $$select public.withdraw_consent(c.id) from public.list_consent('media_assets', '00000000-0000-4000-8000-0000000000b1') c$$, 'ok'),
      ('visitor', 'no longer sees the photo', $$select id from public.media_assets where path = 'zz-test/photo.webp'$$, 'rows 0'),
      ('visitor', 'no longer sees its link', $$select id from public.media_links where media_id = '00000000-0000-4000-8000-0000000000b1'$$, 'rows 0'),
      ('dashboard', 'prepares a story',
        $$insert into public.success_stories (id, slug, title) values ('00000000-0000-4000-8000-0000000000b2', 'zz-story', 'Test')$$, 'rows 1'),
      ('admin', 'cannot publish a story without consent',
        $$select public.publish_content('success_stories', id, updated_at) from public.success_stories where slug = 'zz-story'$$, 'refused'),
      ('editor', 'cannot see consent documents', $$select name from storage.objects where bucket_id = 'consent-documents'$$, 'rows 0'),
      ('approver', 'cannot add consent documents',
        $$insert into storage.objects (bucket_id, name) values ('consent-documents', 'zz-test/form.pdf')$$, 'denied'),
      ('admin', 'adds a consent document',
        $$insert into storage.objects (bucket_id, name) values ('consent-documents', 'zz-test/form.pdf')$$, 'rows 1'),
      ('dashboard', 'prepares a partner without permission',
        $$insert into public.partners (slug, name) values ('zz-partner', 'Test partner')$$, 'rows 1'),
      ('approver', 'cannot publish a partner without its permission',
        $$select public.publish_content('partners', id, updated_at) from public.partners where slug = 'zz-partner'$$, 'refused'),

      -- Enquiries ------------------------------------------------------------
      ('visitor', 'cannot write an enquiry directly', $$select public.submit_enquiry('general', 'A', 'B', true, 'a@example.invalid')$$, 'denied'),
      ('secret key', 'saves an enquiry',
        $$select public.submit_enquiry('general', 'Test sender', 'Test message', true, 'sender@example.invalid')$$, 'ok'),
      ('secret key', 'cannot save one without privacy consent',
        $$select public.submit_enquiry('general', 'A', 'B', false, 'a@example.invalid')$$, 'refused'),
      ('secret key', 'cannot save one without a reply address', $$select public.submit_enquiry('general', 'A', 'B', true)$$, 'refused'),
      ('secret key', 'cannot read enquiries', $$select * from private.enquiries$$, 'denied'),
      ('secret key', 'cannot list enquiries', $$select * from public.list_enquiries()$$, 'denied'),
      ('visitor', 'cannot read enquiries', $$select * from private.enquiries$$, 'denied'),
      ('editor', 'cannot list enquiries', $$select * from public.list_enquiries()$$, 'denied'),
      ('approver', 'cannot list enquiries', $$select * from public.list_enquiries()$$, 'denied'),
      ('editor', 'cannot read the enquiries table', $$select * from private.enquiries$$, 'denied'),
      ('enquiry handler', 'lists enquiries', $$select * from public.list_enquiries() where name = 'Test sender'$$, 'rows 1'),
      ('enquiry handler', 'opens one',
        $$select g.message from public.list_enquiries() l, public.get_enquiry(l.id) g where l.name = 'Test sender'$$, 'rows 1'),
      ('dashboard', 'audit: opening it is logged, without its message',
        $$select 1 from private.audit_log a join private.enquiries e on e.id = a.entity_id
          where e.name = 'Test sender' and a.action = 'view_enquiry' and a.details is null$$, 'rows 1'),
      ('enquiry handler', 'closes it',
        $$select public.update_enquiry(id, 'closed') from public.list_enquiries() where name = 'Test sender'$$, 'ok'),
      ('enquiry handler', 'cannot set a legal hold',
        $$select public.update_enquiry(id, p_legal_hold => true) from public.list_enquiries() where name = 'Test sender'$$, 'denied'),
      ('enquiry handler', 'cannot see consent records',
        $$select * from public.list_consent('media_assets', '00000000-0000-4000-8000-0000000000b1')$$, 'denied'),
      ('admin', 'lists enquiries', $$select * from public.list_enquiries() where name = 'Test sender'$$, 'rows 1'),

      -- Retention ------------------------------------------------------------
      ('approver', 'cannot change retention', $$select public.set_retention_policy('enquiries_spam', 1, true)$$, 'denied'),
      ('dashboard', 'prepares two old enquiries, one on legal hold',
        $$insert into private.enquiries (type, name, email, message, consent_at, status, closed_at, legal_hold) values
            ('general', 'Test old', 'a@example.invalid', 'x', now(), 'closed', now() - interval '3000 days', false),
            ('general', 'Test held', 'a@example.invalid', 'x', now(), 'closed', now() - interval '3000 days', true)$$, 'rows 2'),
      ('dashboard', 'switches the closed-enquiry rule off', $$update private.retention_policies set is_active = false where data_type = 'enquiries_closed'$$, 'rows 1'),
      ('dashboard', 'runs the daily purge', $$select private.purge_expired_data()$$, 'ok'),
      ('dashboard', 'nothing is deleted while the rule is off', $$select 1 from private.enquiries where name in ('Test old', 'Test held')$$, 'rows 2'),
      ('admin', 'switches the rule on', $$select public.set_retention_policy('enquiries_closed', 365, true)$$, 'ok'),
      ('dashboard', 'runs the daily purge again', $$select private.purge_expired_data()$$, 'ok'),
      ('dashboard', 'the old enquiry is gone', $$select 1 from private.enquiries where name = 'Test old'$$, 'rows 0'),
      ('dashboard', 'the one on legal hold is kept', $$select 1 from private.enquiries where name = 'Test held'$$, 'rows 1'),
      ('dashboard', 'the recent one is kept', $$select 1 from private.enquiries where name = 'Test sender'$$, 'rows 1'),

      -- Staff and audit log --------------------------------------------------
      ('visitor', 'cannot list staff', $$select * from public.list_staff()$$, 'denied'),
      ('editor', 'cannot list staff', $$select * from public.list_staff()$$, 'denied'),
      ('approver', 'cannot list staff', $$select * from public.list_staff()$$, 'denied'),
      ('editor', 'cannot read the staff table', $$select * from private.staff_profiles$$, 'denied'),
      ('editor', 'cannot promote themselves', $$update private.staff_profiles set role = 'admin'$$, 'denied'),
      ('editor', 'cannot manage staff', $$select public.set_staff_access('dmt-test-1@example.invalid', 'Me', 'admin')$$, 'denied'),
      ('approver', 'cannot manage staff', $$select public.set_staff_access('dmt-test-7@example.invalid', 'Friend', 'approver')$$, 'denied'),
      ('admin', 'cannot change their own access', $$select public.set_staff_access('dmt-test-3@example.invalid', 'Me', 'admin', true, true)$$, 'denied'),
      ('admin', 'adds an editor', $$select public.set_staff_access('dmt-test-7@example.invalid', 'New editor', 'editor')$$, 'ok'),
      ('admin', 'lists staff', $$select * from public.list_staff() where email = 'dmt-test-7@example.invalid'$$, 'rows 1'),
      ('dashboard', 'the last active admin cannot be removed', $$update private.staff_profiles set is_active = false where role = 'admin'$$, 'refused'),
      ('dashboard', 'the first-admin setup works only once', $$select private.bootstrap_first_admin('dmt-test-8@example.invalid', 'Intruder')$$, 'denied'),
      ('admin', 'the API cannot reach the first-admin setup', $$select private.bootstrap_first_admin('dmt-test-8@example.invalid', 'Intruder')$$, 'denied'),
      ('secret key', 'cannot reach the first-admin setup', $$select private.bootstrap_first_admin('dmt-test-8@example.invalid', 'Intruder')$$, 'denied'),
      ('admin', 'reads the audit log', $$select * from public.get_audit_log(1)$$, 'rows 1'),
      ('approver', 'cannot read the audit log', $$select * from public.get_audit_log()$$, 'denied'),
      ('dashboard', 'the audit log cannot be changed', $$update private.audit_log set action = 'x'$$, 'denied'),
      ('dashboard', 'the audit log cannot be deleted', $$delete from private.audit_log$$, 'denied'),

      -- Secret key and limits ------------------------------------------------
      ('secret key', 'cannot change content', $$update public.services set name = 'x'$$, 'denied'),
      ('secret key', 'cannot publish', $$select public.publish_content('services', '00000000-0000-4000-8000-000000000099', now())$$, 'denied'),
      ('visitor', 'cannot use up a quota', $$select public.consume_quota('chat', 'all', 1, 60)$$, 'denied'),
      ('secret key', 'a request within the limit is allowed', $$select 1 where public.consume_quota('chat', repeat('a', 64), 1, 86400)$$, 'rows 1'),
      ('secret key', 'a request over the limit is not', $$select 1 where public.consume_quota('chat', repeat('a', 64), 1, 86400)$$, 'rows 0'),
      ('secret key', 'an address cannot be stored in place of its hash', $$select public.consume_quota('chat', '203.0.113.7', 1, 60)$$, 'refused'),
      ('secret key', 'records chatbot usage', $$select public.record_chat_usage('test-model', 10, 5)$$, 'ok'),

      -- Search ---------------------------------------------------------------
      ('visitor', 'search finds published content',
        $$select 1 from public.search_published_content('tell me about the test service please', 20) where title = 'Test service'$$, 'rows 1'),
      ('dashboard', 'prepares a draft with a rare word',
        $$insert into public.services (slug, name, summary) values ('zz-draft', 'Zzquark', 'zzquark')$$, 'rows 1'),
      ('visitor', 'search never finds drafts', $$select 1 from public.search_published_content('zzquark')$$, 'rows 0'),
      ('admin', 'search never finds drafts, even for staff', $$select 1 from public.search_published_content('zzquark')$$, 'rows 0'),
      ('visitor', 'odd characters in a search are harmless', $$select 1 from public.search_published_content('''); | & ! <-> :* drop ')$$, 'rows 0'),

      -- Rules on the data ----------------------------------------------------
      ('editor', 'a button cannot run a script',
        $$insert into public.site_content_blocks (key, section, primary_label, primary_target) values ('zz.test', 'x', 'Go', 'javascript:alert(1)')$$, 'refused'),
      ('editor', 'a button cannot lead to another site by "//"',
        $$insert into public.site_content_blocks (key, section, primary_label, primary_target) values ('zz.test', 'x', 'Go', '//example.com')$$, 'refused'),
      ('editor', 'a latitude needs a longitude',
        $$insert into public.locations (slug, name, kind, latitude) values ('zz-place', 'x', 'gym', 3.1)$$, 'refused'),
      ('editor', 'a map pin needs coordinates',
        $$insert into public.locations (slug, name, kind, show_on_map) values ('zz-place', 'x', 'gym', true)$$, 'refused'),
      ('editor', 'saves a location with no time scope yet',
        $$insert into public.locations (slug, name, kind) values ('zz-place', 'Test place', 'gym')$$, 'rows 1'),
      ('approver', 'cannot publish it without saying current, planned or historical',
        $$select public.publish_content('locations', id, updated_at) from public.locations where slug = 'zz-place'$$, 'refused'),
      ('editor', 'a file belongs to exactly one record',
        $$insert into public.media_links (media_id) values ('00000000-0000-4000-8000-0000000000b1')$$, 'refused'),

      -- The whole database ---------------------------------------------------
      ('dashboard', 'every table has row level security',
        $$select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname in ('public', 'private') and c.relkind = 'r' and not c.relrowsecurity$$, 'rows 0'),
      ('dashboard', 'visitors can write to no table',
        $$select 1 from information_schema.column_privileges
          where grantee in ('anon', 'PUBLIC') and table_schema in ('public', 'private') and privilege_type <> 'SELECT'$$, 'rows 0'),
      ('dashboard', 'nobody can write a status or an approval stamp',
        $$select 1 from information_schema.column_privileges
          where grantee in ('anon', 'authenticated', 'service_role', 'PUBLIC') and table_schema = 'public'
            and (column_name <> 'state' or table_name = 'content_revisions')
            and column_name in ('status', 'state', 'created_by', 'updated_by', 'verified_by', 'verified_at', 'published_at',
                                'archived_at', 'reviewed_by', 'reviewed_at')
            and privilege_type in ('INSERT', 'UPDATE')$$, 'rows 0'),
      ('dashboard', 'the secret key has rights on no table',
        $$select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname in ('public', 'private') and c.relkind in ('r', 'v')
            and (has_any_column_privilege('service_role', c.oid, 'SELECT, INSERT, UPDATE') or has_table_privilege('service_role', c.oid, 'DELETE, TRUNCATE'))$$, 'rows 0'),
      ('dashboard', 'no API role has rights on a private table',
        $$select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
          cross join (values ('anon'), ('authenticated'), ('service_role')) r(name)
          where n.nspname = 'private' and c.relkind = 'r'
            and (has_any_column_privilege(r.name, c.oid, 'SELECT, INSERT, UPDATE') or has_table_privilege(r.name, c.oid, 'DELETE, TRUNCATE'))$$, 'rows 0'),
      ('dashboard', 'visitors can call only the search',
        $$select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'EXECUTE')
            and p.proname <> 'search_published_content'
            and p.prorettype <> 'event_trigger'::regtype
            and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')$$, 'rows 0'),
      ('dashboard', 'no function with elevated rights is in the public schema',
        $$select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.prosecdef and p.prorettype <> 'event_trigger'::regtype
            and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')$$, 'rows 0'),
      ('dashboard', 'every elevated function fixes its search path',
        $$select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'private' and p.prosecdef and coalesce(array_to_string(p.proconfig, ','), '') not like '%search_path=%'$$, 'rows 0')

    ) as t(who, test, command, expected)
    loop
      v_role := case c.who
        when 'visitor' then 'anon' when 'secret key' then 'service_role' when 'dashboard' then v_me else 'authenticated' end;
      v_sub := case c.who
        when 'editor' then '00000000-0000-4000-8000-000000000001'
        when 'approver' then '00000000-0000-4000-8000-000000000002'
        when 'admin' then '00000000-0000-4000-8000-000000000003'
        when 'enquiry handler' then '00000000-0000-4000-8000-000000000004'
        when 'former approver' then '00000000-0000-4000-8000-000000000005'
        when 'not staff' then '00000000-0000-4000-8000-000000000006'
      end;
      v_detail := '';
      begin
        perform set_config('request.jwt.claims',
          case when c.who = 'dashboard' then '' else jsonb_build_object('role', v_role, 'sub', v_sub)::text end, true);
        execute format('set local role %I', v_role);
        execute c.command;
        get diagnostics v_rows = row_count;
        v_got := 'rows ' || v_rows;
        execute format('set local role %I', v_me);
      exception when others then
        v_detail := ' (' || sqlerrm || ')';
        v_got := case
          when sqlstate = '42501' then 'denied'
          when sqlstate like '23%' then 'refused'
          when sqlstate = 'P0002' then 'not found'
          else 'error ' || sqlstate end;
      end;
      execute format('set local role %I', v_me);
      v_out := v_out || jsonb_build_object(
        'result', case when v_got = c.expected or (c.expected = 'ok' and v_got like 'rows %' and v_got <> 'rows 0') then 'PASS' else 'FAIL' end,
        'who', c.who, 'test', c.test, 'expected', c.expected, 'got', v_got || v_detail
      );
    end loop;

    raise exception 'undo the tests';
  exception when others then
    if sqlerrm <> 'undo the tests' then raise; end if;
  end;

  return query
    select r.value ->> 'result', r.value ->> 'who', r.value ->> 'test', r.value ->> 'expected', r.value ->> 'got'
    from jsonb_array_elements(v_out) with ordinality r(value, n)
    order by (r.value ->> 'result') = 'PASS', r.n;
end
$tests$;

select * from pg_temp.run_security_tests();
