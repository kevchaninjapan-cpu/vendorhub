-- ============================================================================
-- UNDO for 20261229_listing_slug_privacy.sql
-- Removes the trigger and puts street-based links back on hidden listings.
-- ============================================================================

drop trigger if exists trg_listings_slug_privacy on public.listings;
drop function if exists public.listings_slug_privacy();

update public.listings
set slug = public.slugify(street_address) || '-' || short_id
where street_address is not null
  and coalesce(display_address_masked, true)
  and slug is distinct from public.slugify(street_address) || '-' || short_id;

do $do$
begin
  perform public.refresh_listings_search();
exception when others then
  raise warning 'search refresh skipped: %', sqlerrm;
end $do$;

notify pgrst, 'reload schema';

select short_id, status, display_address_masked as address_hidden, slug
from public.listings
where status in ('live', 'under_offer', 'pending_review', 'payment_hold')
order by short_id;
