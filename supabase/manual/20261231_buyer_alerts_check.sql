-- Run AFTER 20261231_buyer_alerts.sql. Read-only. You should see 4 rows, all "true".
select 'name length check'   as item, exists (select 1 from pg_constraint where conname = 'saved_searches_name_len')      as present
union all
select 'filters size check',          exists (select 1 from pg_constraint where conname = 'saved_searches_filters_shape')
union all
select '10-alert limit trigger',      exists (select 1 from pg_trigger    where tgname  = 'trg_saved_searches_before_insert')
union all
select 'daily job index',             exists (select 1 from pg_indexes    where indexname = 'saved_searches_due_idx');
