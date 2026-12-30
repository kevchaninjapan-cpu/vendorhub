-- ============================================================================
-- Buyer alerts: limits and defaults for saved searches
--
-- saved_searches already exists. This adds:
--   1. A name length limit and a filters size limit (the checks are added as
--      NOT VALID, so any rows already there are left alone and only new rows
--      are checked).
--   2. A limit of 10 alerts per buyer, enforced here in the database so it
--      also applies if someone skips the website and writes to the table.
--   3. New alerts start "from now": last_run_at is set to the time the alert
--      is created, so the first email only covers homes listed afterwards.
--   4. An index so the daily job finds due alerts quickly.
--
-- Run this on its own in the Supabase SQL editor.
-- To undo: supabase/manual/20261231_buyer_alerts_undo.sql
-- ============================================================================

alter table public.saved_searches drop constraint if exists saved_searches_name_len;
alter table public.saved_searches
  add constraint saved_searches_name_len
  check (char_length(name) between 1 and 100) not valid;

alter table public.saved_searches drop constraint if exists saved_searches_filters_shape;
alter table public.saved_searches
  add constraint saved_searches_filters_shape
  check (jsonb_typeof(filters) = 'object' and char_length(filters::text) <= 2000) not valid;

create or replace function public.saved_searches_before_insert()
returns trigger
language plpgsql
as $fn$
begin
  -- One buyer's inserts wait for each other, so two at once can't both slip under the limit
  perform pg_advisory_xact_lock(hashtext('saved_searches:' || new.user_id::text));

  if (select count(*) from public.saved_searches where user_id = new.user_id) >= 10 then
    raise exception 'ALERT_LIMIT: a buyer can have up to 10 alerts' using errcode = 'P0001';
  end if;

  if new.last_run_at is null then
    new.last_run_at := now();
  end if;
  return new;
end $fn$;

drop trigger if exists trg_saved_searches_before_insert on public.saved_searches;
create trigger trg_saved_searches_before_insert
  before insert on public.saved_searches
  for each row execute function public.saved_searches_before_insert();

create index if not exists saved_searches_due_idx
  on public.saved_searches (last_run_at)
  where alert_frequency = 'daily';

notify pgrst, 'reload schema';
