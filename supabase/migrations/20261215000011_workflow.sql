-- ---------------------------------------------------------------------------
-- 11  Workflow: the only way to change a record's status
-- ---------------------------------------------------------------------------

create function private.require_content_table(p_entity_type text) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_content_table(p_entity_type) then
    raise exception 'Unknown content type: %', p_entity_type using errcode = '23514';
  end if;
end
$$;

-- Locks a record and checks it is still the version the person was looking at.
create function private.lock_version(p_entity_type text, p_entity_id uuid, p_expected_updated_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_updated_at timestamptz;
begin
  execute format('select updated_at from public.%I where id = $1 for update', p_entity_type)
    into v_updated_at using p_entity_id;
  if v_updated_at is null then
    raise exception 'Record not found' using errcode = 'P0002';
  end if;
  if p_expected_updated_at is null or v_updated_at <> p_expected_updated_at then
    raise exception 'This record has changed since you opened it. Review the latest version first.' using errcode = '23514';
  end if;
end
$$;

create function private.set_status(p_entity_type text, p_entity_id uuid, p_status public.publication_status) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_count integer;
begin
  execute format('update public.%I set status = $1 where id = $2 and status <> $1', p_entity_type)
    using p_status, p_entity_id;
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'Record not found, or already %', p_status using errcode = 'P0002';
  end if;
end
$$;

create function private.submit_for_review(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_editor() then
    raise exception 'Only staff can submit content for review' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  perform private.set_status(p_entity_type, p_entity_id, 'in_review');
end
$$;

-- From in_review (any staff) or archived (approvers); the trigger decides.
create function private.return_to_draft(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_editor() then
    raise exception 'Only staff can return content to draft' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  perform private.set_status(p_entity_type, p_entity_id, 'draft');
end
$$;

create function private.publish_content(p_entity_type text, p_entity_id uuid, p_expected_updated_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_approver() then
    raise exception 'Only an approver can publish' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  perform private.lock_version(p_entity_type, p_entity_id, p_expected_updated_at);
  perform private.set_status(p_entity_type, p_entity_id, 'published');
end
$$;

-- Is a file shown by anything that is live?
create function private.media_is_in_use(p_media_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.media_links l
    where l.media_id = p_media_id and (
      exists (select 1 from public.hero_slides x where x.id = l.hero_slide_id and x.status = 'published')
      or exists (select 1 from public.site_content_blocks x where x.id = l.content_block_id and x.status = 'published')
      or exists (select 1 from public.services x where x.id = l.service_id and x.status = 'published')
      or exists (select 1 from public.locations x where x.id = l.location_id and x.status = 'published')
      or exists (select 1 from public.academy_programmes x where x.id = l.programme_id and x.status = 'published')
      or exists (select 1 from public.academy_intakes x where x.id = l.intake_id and x.status = 'published')
      or exists (select 1 from public.success_stories x where x.id = l.story_id and x.status = 'published')
      or exists (select 1 from public.partners x where x.id = l.partner_id and x.status = 'published')
      or exists (select 1 from public.partnerships x where x.id = l.partnership_id and x.status = 'published')
      or exists (select 1 from public.articles x where x.id = l.article_id and x.status = 'published')
      or exists (select 1 from public.involvement_options x where x.id = l.option_id and x.status = 'published')
    )
  ) or exists (
    select 1 from public.media_assets m where m.poster_media_id = p_media_id and m.status = 'published'
  )
$$;

create function private.archive_content(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_approver() then
    raise exception 'Only an approver can archive' using errcode = '42501';
  end if;
  perform private.require_content_table(p_entity_type);
  if p_entity_type = 'media_assets' and private.media_is_in_use(p_entity_id) then
    raise exception 'This file is shown by published content. Replace it there first.' using errcode = '23514';
  end if;
  perform private.set_status(p_entity_type, p_entity_id, 'archived');
end
$$;

-- Applies an editor's proposal to the live record.
create function private.approve_revision(p_revision_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_revision public.content_revisions;
  v_columns text;
begin
  if not private.is_approver() then
    raise exception 'Only an approver can apply a proposed change' using errcode = '42501';
  end if;
  select * into v_revision from public.content_revisions r where r.id = p_revision_id for update;
  if v_revision.id is null or v_revision.state <> 'proposed' then
    raise exception 'There is no open proposal with that id' using errcode = 'P0002';
  end if;
  perform private.require_content_table(v_revision.entity_type);
  perform private.lock_version(v_revision.entity_type, v_revision.entity_id, v_revision.base_updated_at);

  -- The column names were checked when it was proposed (private.check_revision) and
  -- proposals cannot be edited, so only columns staff may write get this far.
  select string_agg(quote_ident(k), ', ') into v_columns from jsonb_object_keys(v_revision.changes) k;
  perform set_config('private.revision_author', v_revision.created_by::text, true);
  execute format(
    'update public.%1$I set (%2$s) = (select %2$s from jsonb_populate_record(null::public.%1$I, $1)) where id = $2',
    v_revision.entity_type, v_columns
  ) using v_revision.changes, v_revision.entity_id;
  perform set_config('private.revision_author', '', true);

  update public.content_revisions
  set state = 'approved', reviewed_by = private.current_staff_id(), reviewed_at = now()
  where id = p_revision_id;
end
$$;

create function private.reject_revision(p_revision_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_approver() then
    raise exception 'Only an approver can reject a proposed change' using errcode = '42501';
  end if;
  update public.content_revisions
  set state = 'rejected', reviewed_by = private.current_staff_id(), reviewed_at = now()
  where id = p_revision_id and state = 'proposed';
  if not found then raise exception 'There is no open proposal with that id' using errcode = 'P0002'; end if;
  perform private.log_action('reject_revision', 'content_revisions', p_revision_id);
end
$$;

create function private.withdraw_revision(p_revision_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.content_revisions
  set state = 'withdrawn'
  where id = p_revision_id and state = 'proposed' and created_by = private.current_staff_id();
  if not found then raise exception 'You have no open proposal with that id' using errcode = '42501'; end if;
end
$$;

-- Consent -------------------------------------------------------------------

-- Adds a person's consent (p_id empty), or renews it (p_id of their row).
create function private.save_consent(
  p_entity_type text, p_entity_id uuid, p_obtained_at date, p_scope text,
  p_given_by_guardian boolean, p_expires_on date, p_evidence_path text, p_id uuid
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not private.can_manage_consent() then
    raise exception 'You do not have access to consent records' using errcode = '42501';
  end if;
  if p_entity_type not in ('success_stories', 'media_assets') then
    raise exception 'Consent is recorded for stories and media' using errcode = '23514';
  end if;

  if p_id is null then
    insert into private.consent_records (story_id, media_id, obtained_at, scope, given_by_guardian, expires_on, evidence_path)
    values (
      case when p_entity_type = 'success_stories' then p_entity_id end,
      case when p_entity_type = 'media_assets' then p_entity_id end,
      p_obtained_at, p_scope, p_given_by_guardian, p_expires_on, p_evidence_path
    ) returning id into v_id;
  else
    update private.consent_records c
    set obtained_at = p_obtained_at, scope = p_scope, given_by_guardian = p_given_by_guardian,
        expires_on = p_expires_on, evidence_path = p_evidence_path, withdrawn_at = null
    where c.id = p_id and coalesce(c.story_id, c.media_id) = p_entity_id
    returning c.id into v_id;
    if v_id is null then raise exception 'Consent record not found' using errcode = 'P0002'; end if;
  end if;
  perform private.log_action(
    case when p_id is null then 'record_consent' else 'renew_consent' end, p_entity_type, p_entity_id, false,
    jsonb_build_object('consent_id', v_id)
  );
  return v_id;
end
$$;

-- Takes a story or file offline because its consent ended, whatever else uses it.
create function private.archive_for_consent(p_entity_type text, p_entity_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform set_config('private.consent_ended', 'on', true);
  execute format('update public.%I set status = ''archived'' where id = $1 and status = ''published''', p_entity_type)
    using p_entity_id;
  perform set_config('private.consent_ended', '', true);
end
$$;

create function private.withdraw_consent(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_record private.consent_records;
begin
  if not private.can_manage_consent() then
    raise exception 'You do not have access to consent records' using errcode = '42501';
  end if;
  update private.consent_records c set withdrawn_at = now()
  where c.id = p_id and c.withdrawn_at is null returning * into v_record;
  if v_record.id is null then raise exception 'Consent record not found' using errcode = 'P0002'; end if;

  if v_record.story_id is not null then
    perform private.log_action('withdraw_consent', 'success_stories', v_record.story_id, false, jsonb_build_object('consent_id', p_id));
    perform private.archive_for_consent('success_stories', v_record.story_id);
  else
    perform private.log_action('withdraw_consent', 'media_assets', v_record.media_id, false, jsonb_build_object('consent_id', p_id));
    perform private.archive_for_consent('media_assets', v_record.media_id);
  end if;
end
$$;

create function private.list_consent(p_entity_type text, p_entity_id uuid)
returns table (
  id uuid, obtained_at date, given_by_guardian boolean, scope text, expires_on date,
  withdrawn_at timestamptz, evidence_path text, created_at timestamptz
)
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.can_manage_consent() then
    raise exception 'You do not have access to consent records' using errcode = '42501';
  end if;
  perform private.log_action('view_consent', p_entity_type, p_entity_id);
  return query
    select c.id, c.obtained_at, c.given_by_guardian, c.scope, c.expires_on, c.withdrawn_at, c.evidence_path, c.created_at
    from private.consent_records c
    where (p_entity_type = 'success_stories' and c.story_id = p_entity_id)
       or (p_entity_type = 'media_assets' and c.media_id = p_entity_id)
    order by c.created_at;
end
$$;

-- For approvers and editors: valid or not, and nothing else.
create function private.check_consent(p_entity_type text, p_entity_id uuid) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_staff() then raise exception 'Staff only' using errcode = '42501'; end if;
  return private.consent_is_valid(p_entity_type, p_entity_id);
end
$$;

-- What the API reaches ------------------------------------------------------

create function public.submit_for_review(p_entity_type text, p_entity_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.submit_for_review(p_entity_type, p_entity_id) $$;

create function public.return_to_draft(p_entity_type text, p_entity_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.return_to_draft(p_entity_type, p_entity_id) $$;

create function public.publish_content(p_entity_type text, p_entity_id uuid, p_expected_updated_at timestamptz) returns void
language sql security invoker set search_path = ''
as $$ select private.publish_content(p_entity_type, p_entity_id, p_expected_updated_at) $$;

create function public.archive_content(p_entity_type text, p_entity_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.archive_content(p_entity_type, p_entity_id) $$;

create function public.approve_revision(p_revision_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.approve_revision(p_revision_id) $$;

create function public.reject_revision(p_revision_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.reject_revision(p_revision_id) $$;

create function public.withdraw_revision(p_revision_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.withdraw_revision(p_revision_id) $$;

create function public.save_consent(
  p_entity_type text, p_entity_id uuid, p_obtained_at date, p_scope text,
  p_given_by_guardian boolean default false, p_expires_on date default null,
  p_evidence_path text default null, p_id uuid default null
) returns uuid
language sql security invoker set search_path = ''
as $$
  select private.save_consent(p_entity_type, p_entity_id, p_obtained_at, p_scope, p_given_by_guardian, p_expires_on, p_evidence_path, p_id)
$$;

create function public.withdraw_consent(p_id uuid) returns void
language sql security invoker set search_path = ''
as $$ select private.withdraw_consent(p_id) $$;

create function public.list_consent(p_entity_type text, p_entity_id uuid)
returns table (
  id uuid, obtained_at date, given_by_guardian boolean, scope text, expires_on date,
  withdrawn_at timestamptz, evidence_path text, created_at timestamptz
)
language sql security invoker set search_path = ''
as $$ select * from private.list_consent(p_entity_type, p_entity_id) $$;

create function public.check_consent(p_entity_type text, p_entity_id uuid) returns boolean
language sql stable security invoker set search_path = ''
as $$ select private.check_consent(p_entity_type, p_entity_id) $$;

grant execute on function
  private.submit_for_review(text, uuid), public.submit_for_review(text, uuid),
  private.return_to_draft(text, uuid), public.return_to_draft(text, uuid),
  private.publish_content(text, uuid, timestamptz), public.publish_content(text, uuid, timestamptz),
  private.archive_content(text, uuid), public.archive_content(text, uuid),
  private.approve_revision(uuid), public.approve_revision(uuid),
  private.reject_revision(uuid), public.reject_revision(uuid),
  private.withdraw_revision(uuid), public.withdraw_revision(uuid),
  private.save_consent(text, uuid, date, text, boolean, date, text, uuid),
  public.save_consent(text, uuid, date, text, boolean, date, text, uuid),
  private.withdraw_consent(uuid), public.withdraw_consent(uuid),
  private.list_consent(text, uuid), public.list_consent(text, uuid),
  private.check_consent(text, uuid), public.check_consent(text, uuid)
to authenticated;
