-- UNDO for 20261231_buyer_alerts.sql. Removes the limits. Saved alerts are kept.
drop trigger if exists trg_saved_searches_before_insert on public.saved_searches;
drop function if exists public.saved_searches_before_insert();
alter table public.saved_searches drop constraint if exists saved_searches_name_len;
alter table public.saved_searches drop constraint if exists saved_searches_filters_shape;
drop index if exists public.saved_searches_due_idx;
notify pgrst, 'reload schema';
