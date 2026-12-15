-- ---------------------------------------------------------------------------
-- After: undo everything if the result is not what it should be
-- ---------------------------------------------------------------------------
do $$
declare
  v_tables integer;
  v_open text;
begin
  select count(*), string_agg(n.nspname || '.' || c.relname, ', ') filter (where not c.relrowsecurity)
  into v_tables, v_open
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind = 'r';

  if v_tables <> 30 then
    raise exception 'STOPPED: expected 30 tables, found %. Everything has been undone.', v_tables;
  end if;
  if v_open is not null then
    raise exception 'STOPPED: row level security is off on %. Everything has been undone.', v_open;
  end if;
end
$$;
