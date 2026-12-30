-- ============================================================================
-- UNDO for 20261230_listing_status_payment_hold.sql
--
-- PostgreSQL can't remove a value from a status list once added. Leaving
-- 'payment_hold' in place is harmless. This puts any listing that is on
-- payment hold back to the status it had before.
-- ============================================================================

update public.listings l
set status = coalesce(nullif(b.held_from_status, ''), 'live')::public.listing_status
from public.listing_billing b
where b.listing_id = l.id
  and l.status = 'payment_hold';

select short_id, status from public.listings where status::text = 'payment_hold';
