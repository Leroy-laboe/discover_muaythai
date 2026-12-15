-- ---------------------------------------------------------------------------
-- 03  Publishing: the rules every content table shares
-- ---------------------------------------------------------------------------

-- draft -> in_review -> published -> archived -> draft
-- Runs for everyone, including the dashboard's table editor: publishing always
-- needs the login of an approver, which is what gets stamped on the record.
create function private.guard_publication() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff uuid := private.current_staff_id();
  -- Set only by private.approve_revision(): who proposed the change being applied.
  v_revision_author uuid := nullif(current_setting('private.revision_author', true), '')::uuid;
  -- Set only while consent is being withdrawn or has run out.
  v_consent_ended boolean := coalesce(current_setting('private.consent_ended', true), '') = 'on';
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' or old.published_at is not null then
      raise exception 'Only a draft that was never published can be deleted. Archive it instead.' using errcode = '42501';
    end if;
    perform private.log_action('delete_draft', tg_table_name, old.id);
    return old;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'New records start as drafts' using errcode = '42501';
    end if;
    new.created_by := v_staff;
    new.updated_by := v_staff;
    new.verified_by := null;
    new.verified_at := null;
    new.published_at := null;
    new.archived_at := null;
    return new;
  end if;

  -- The stamps are the database's own: whatever was sent for them is ignored.
  new.id := old.id;
  new.created_at := old.created_at;
  new.created_by := old.created_by;
  new.updated_by := old.updated_by;
  new.verified_by := old.verified_by;
  new.verified_at := old.verified_at;
  new.published_at := old.published_at;
  new.archived_at := old.archived_at;
  new.updated_at := clock_timestamp();

  if new.status = old.status then
    if old.status = 'draft' then
      new.updated_by := v_staff;
    elsif old.status = 'published' then
      if not private.is_approver() then
        raise exception 'Only an approver can change published content' using errcode = '42501';
      end if;
      new.updated_by := coalesce(v_revision_author, v_staff);
      new.verified_by := v_staff;
      new.verified_at := clock_timestamp();
      perform private.log_action(
        case when v_revision_author is null then 'edit_published' else 'approve_revision' end,
        tg_table_name, old.id, coalesce(v_revision_author, v_staff) = v_staff
      );
    else
      raise exception 'A record that is % cannot be changed. Return it to draft first.', old.status using errcode = '42501';
    end if;
    return new;
  end if;

  if old.status = 'draft' and new.status = 'in_review' then
    if not private.is_editor() then
      raise exception 'Only staff can submit content for review' using errcode = '42501';
    end if;
    perform private.log_action('submit_for_review', tg_table_name, old.id);

  elsif old.status = 'in_review' and new.status = 'draft' then
    if not private.is_editor() then
      raise exception 'Only staff can return content to draft' using errcode = '42501';
    end if;
    perform private.log_action('return_to_draft', tg_table_name, old.id);

  elsif old.status in ('draft', 'in_review') and new.status = 'published' then
    if not private.is_approver() then
      raise exception 'Only an approver can publish' using errcode = '42501';
    end if;
    new.verified_by := v_staff;
    new.verified_at := clock_timestamp();
    new.published_at := coalesce(old.published_at, clock_timestamp());
    new.archived_at := null;
    perform private.log_action(
      'publish', tg_table_name, old.id,
      coalesce(old.created_by = v_staff, false) or coalesce(old.updated_by = v_staff, false)
    );

  elsif new.status = 'archived' then
    if not (private.is_approver() or v_consent_ended) then
      raise exception 'Only an approver can archive' using errcode = '42501';
    end if;
    new.archived_at := clock_timestamp();
    perform private.log_action(
      case when v_consent_ended then 'archive_consent_ended' else 'archive' end, tg_table_name, old.id
    );

  elsif old.status = 'archived' and new.status = 'draft' then
    if not private.is_approver() then
      raise exception 'Only an approver can restore archived content' using errcode = '42501';
    end if;
    new.verified_by := null;
    new.verified_at := null;
    new.archived_at := null;
    perform private.log_action('restore_to_draft', tg_table_name, old.id);

  else
    raise exception 'Content cannot go from % to %', old.status, new.status using errcode = '42501';
  end if;
  return new;
end
$$;

-- Gives a content table its publishing columns, trigger, row policies and grants.
--   p_public_columns    what visitors may read (and editors may write)
--   p_internal_columns  what only staff may read and write
-- Row policies decide which rows a person reaches; the column grants keep status
-- and the approval stamps out of everyone's hands, admins included.
-- For a new column later, add it and grant it:
--   grant select (c) on public.t to anon;
--   grant insert (c), update (c) on public.t to authenticated;
create procedure private.make_publishable(
  p_table text,
  p_public_columns text[],
  p_internal_columns text[] default '{}'
)
language plpgsql set search_path = ''
as $$
declare
  v_public text := (select string_agg(quote_ident(c), ', ') from unnest(p_public_columns) c);
  v_editable text := (
    select string_agg(quote_ident(c), ', ')
    from unnest(p_public_columns || p_internal_columns || array['internal_note']) c
  );
begin
  execute format($f$
    alter table public.%1$I
      add column status public.publication_status not null default 'draft',
      add column created_by uuid references private.staff_profiles (id) on delete restrict,
      add column updated_by uuid references private.staff_profiles (id) on delete restrict,
      add column verified_by uuid references private.staff_profiles (id) on delete restrict,
      add column verified_at timestamptz,
      add column published_at timestamptz,
      add column archived_at timestamptz,
      add column internal_note text,
      add column created_at timestamptz not null default now(),
      add column updated_at timestamptz not null default now(),
      add constraint %2$I check (
        status <> 'published' or (verified_by is not null and verified_at is not null and published_at is not null)
      )
  $f$, p_table, p_table || '_published_is_verified');

  execute format(
    'create trigger a_guard_publication before insert or update or delete on public.%I
       for each row execute function private.guard_publication()', p_table);

  execute format('alter table public.%I enable row level security', p_table);
  execute format('create policy visitors_read on public.%I for select to anon
    using (status = ''published'')', p_table);
  execute format('create policy staff_read on public.%I for select to authenticated
    using ((select private.is_staff()))', p_table);
  execute format('create policy staff_insert on public.%I for insert to authenticated
    with check ((select private.is_editor()) and status = ''draft'')', p_table);
  execute format('create policy editors_update on public.%I for update to authenticated
    using ((select private.is_editor()) and status = ''draft'')
    with check ((select private.is_editor()) and status = ''draft'')', p_table);
  execute format('create policy approvers_update on public.%I for update to authenticated
    using ((select private.is_approver()) and status <> ''archived'')
    with check ((select private.is_approver()) and status <> ''archived'')', p_table);
  execute format('create policy approvers_delete on public.%I for delete to authenticated
    using ((select private.is_approver()) and status = ''draft'' and published_at is null)', p_table);

  execute format('revoke all on public.%I from public, anon, authenticated, service_role', p_table);
  execute format('grant select (id, status, published_at, updated_at, %s) on public.%I to anon', v_public, p_table);
  execute format('grant select, delete on public.%I to authenticated', p_table);
  execute format('grant insert (%1$s), update (%1$s) on public.%2$I to authenticated', v_editable, p_table);
end
$$;

-- For rows that belong to a content record (its photos, highlights, sources): they
-- follow the record's own rules, so nobody can alter approved content through them.
-- The trigger's argument maps each foreign key column to its table.
create function private.guard_child_row() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_rows jsonb[];
  v_row jsonb;
  v_column text;
  v_table text;
  v_parent uuid;
  v_status public.publication_status;
begin
  if tg_op = 'INSERT' then
    v_rows := array[to_jsonb(new)];
  elsif tg_op = 'DELETE' then
    v_rows := array[to_jsonb(old)];
  else
    v_rows := array[to_jsonb(old), to_jsonb(new)];
  end if;

  foreach v_row in array v_rows loop
    for v_column, v_table in select m.key, m.value from jsonb_each_text(tg_argv[0]::jsonb) m loop
      v_parent := (v_row ->> v_column)::uuid;
      continue when v_parent is null;
      v_status := null;
      execute format('select status from public.%I where id = $1 for update', v_table) into v_status using v_parent;
      -- No parent: it is being deleted and takes this row along (a wrong id is stopped by the foreign key).
      continue when v_status is null;
      if v_status = 'published' and not private.is_approver() then
        raise exception 'Only an approver can change published content' using errcode = '42501';
      elsif v_status in ('in_review', 'archived') then
        raise exception 'A record that is % cannot be changed. Return it to draft first.', v_status using errcode = '42501';
      end if;
      -- Counts as an edit of the record: new version, and a new approval if it is live.
      execute format('update public.%I set updated_at = clock_timestamp() where id = $1', v_table) using v_parent;
    end loop;
  end loop;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;

-- Row policies and grants for those tables. p_visible: when a visitor may see a row.
create procedure private.protect_child_table(p_table text, p_columns text[], p_visible text, p_parents jsonb)
language plpgsql set search_path = ''
as $$
declare
  v_columns text := (select string_agg(quote_ident(c), ', ') from unnest(p_columns) c);
begin
  execute format('create trigger a_guard_child_row before insert or update or delete on public.%I
    for each row execute function private.guard_child_row(%L)', p_table, p_parents::text);
  execute format('create trigger set_updated_at before update on public.%I
    for each row execute function private.set_updated_at()', p_table);

  execute format('alter table public.%I enable row level security', p_table);
  execute format('create policy visitors_read on public.%I for select to anon using (%s)', p_table, p_visible);
  execute format('create policy staff_read on public.%I for select to authenticated
    using ((select private.is_staff()))', p_table);
  execute format('create policy staff_insert on public.%I for insert to authenticated
    with check ((select private.is_editor()))', p_table);
  execute format('create policy staff_update on public.%I for update to authenticated
    using ((select private.is_editor())) with check ((select private.is_editor()))', p_table);
  execute format('create policy staff_delete on public.%I for delete to authenticated
    using ((select private.is_editor()))', p_table);

  execute format('revoke all on public.%I from public, anon, authenticated, service_role', p_table);
  execute format('grant select (id, %s) on public.%I to anon', v_columns, p_table);
  execute format('grant select, delete on public.%I to authenticated', p_table);
  execute format('grant insert (%1$s), update (%1$s) on public.%2$I to authenticated', v_columns, p_table);
end
$$;
