-- ============================================================================
-- Adds the 'payment_hold' listing status
--
-- The Stripe code (src/lib/stripe/server.ts) moves a listing to
-- 'payment_hold' when its monthly payment finally fails, and back to where it
-- was once paid. The status was missing from the database, so that update
-- would fail and the unpaid listing would stay live.
--
-- Nothing else needs changing: public pages, search and the map only show
-- 'live' and 'under_offer', so a listing on payment hold is hidden
-- automatically. The seller still sees it on My listings as "Payment needed".
--
-- Run this on its own. Then run 20261230_listing_status_payment_hold_check.sql.
-- ============================================================================

alter type public.listing_status add value if not exists 'payment_hold';

notify pgrst, 'reload schema';
