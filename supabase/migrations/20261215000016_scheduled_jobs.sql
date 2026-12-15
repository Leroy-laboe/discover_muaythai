-- ---------------------------------------------------------------------------
-- 16  Daily jobs: retention and expired consent
-- ---------------------------------------------------------------------------

-- Deletes private data past its retention period (private.retention_policies).
-- A policy that is not active deletes nothing.
create function private.purge_expired_data() returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_policy private.retention_policies;
  v_count integer;
  v_result jsonb := '{}';
begin
  -- Lets the audit log's own rule through (private.protect_audit_log), until the end of this function.
  perform set_config('private.purging', 'on', true);
  for v_policy in select * from private.retention_policies r where r.is_active order by r.data_type loop
    case v_policy.data_type
      when 'enquiries_closed' then
        delete from private.enquiries e
        where e.status = 'closed' and not e.legal_hold and e.closed_at < now() - make_interval(days => v_policy.keep_days);
      when 'enquiries_spam' then
        delete from private.enquiries e
        where e.status = 'spam' and not e.legal_hold and e.created_at < now() - make_interval(days => v_policy.keep_days);
      when 'enquiries_maximum' then
        delete from private.enquiries e
        where not e.legal_hold and e.created_at < now() - make_interval(days => v_policy.keep_days);
      when 'rate_limits' then
        delete from private.rate_limits r where r.window_start < now() - make_interval(days => v_policy.keep_days);
      when 'chat_usage' then
        delete from private.chat_usage_daily u where u.day < private.today() - v_policy.keep_days;
      when 'audit_log' then
        delete from private.audit_log a where a.created_at < now() - make_interval(days => v_policy.keep_days);
      else
        raise warning 'No purge rule for "%"', v_policy.data_type;
        continue;
    end case;
    get diagnostics v_count = row_count;
    if v_count > 0 then
      v_result := v_result || jsonb_build_object(v_policy.data_type, v_count);
    end if;
  end loop;
  perform set_config('private.purging', '', true);
  if v_result <> '{}' then
    perform private.log_action('purge_expired_data', null, null, false, v_result);
  end if;
  return v_result;
end
$$;

-- Takes stories and files offline once any person's consent has run out. Their
-- files still have to be deleted from site-media (see the README).
create function private.archive_expired_consent() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  for v_id in select s.id from public.success_stories s
    where s.status = 'published' and not private.consent_is_valid('success_stories', s.id)
  loop
    perform private.archive_for_consent('success_stories', v_id);
  end loop;
  for v_id in select m.id from public.media_assets m
    where m.status = 'published' and m.needs_consent and not private.consent_is_valid('media_assets', m.id)
  loop
    perform private.archive_for_consent('media_assets', v_id);
  end loop;
end
$$;

-- Times are UTC: 00:05 and 02:15 in Malaysia.
select cron.schedule('dmt-archive-expired-consent', '5 16 * * *', 'select private.archive_expired_consent()');
select cron.schedule('dmt-purge-expired-data', '15 18 * * *', 'select private.purge_expired_data()');
