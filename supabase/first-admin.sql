-- ===========================================================================
-- Makes one person the first admin. Works once.
--
-- Before running it (README, step 3):
--   1. The person needs a login, confirmed, under Authentication > Users.
--   2. Fill in the two lines below IN THE SQL EDITOR ONLY. Don't save a real
--      name or address in this file.
-- ===========================================================================
select private.bootstrap_first_admin(
  p_email        => 'REPLACE-WITH-THEIR-EMAIL',
  p_display_name => 'REPLACE-WITH-THEIR-NAME'
) as first_admin_id;
