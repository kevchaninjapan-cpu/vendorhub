-- Run AFTER 20261230_listing_status_payment_hold.sql has finished.

-- 1. The status list should now end with payment_hold
select unnest(enum_range(null::public.listing_status)) as listing_status;

-- 2. Test that a listing can be put on hold, then undo it straight away.
--    "rollback" means nothing is saved. Expect one row showing payment_hold.
begin;
update public.listings set status = 'payment_hold' where short_id = 'g8qlru';
select short_id, status from public.listings where short_id = 'g8qlru';
rollback;

-- 3. Confirm the test didn't stick. Expect 'live'.
select short_id, status from public.listings where short_id = 'g8qlru';
