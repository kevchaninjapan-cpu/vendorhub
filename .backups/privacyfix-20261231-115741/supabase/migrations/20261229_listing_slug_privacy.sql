-- ============================================================================
-- Listing links without the street for hidden addresses
--
-- Before: every listing link was built from the street address, e.g.
--   /listings/auckland/remuera/24-waimea-lane-remuera-g8qlru
-- so a hidden address could still be read from the link.
--
-- Now: when the street address is hidden, the link uses the suburb instead:
--   /listings/auckland/remuera/remuera-g8qlru
-- Showing the address again switches back to the street link automatically.
-- Old links keep working, because the site finds the listing by the
-- 6-character code at the end.
--
-- This adds a separate trigger, so listings_before_save (ranking and the
-- Ready to buy badge) is not changed. It runs after that trigger because
-- triggers run in name order.
--
-- UNDO: run 20261229_listing_slug_privacy_undo.sql
-- ============================================================================

create or replace function public.listings_slug_privacy()
returns trigger
language plpgsql
as $fn$
begin
  if coalesce(new.display_address_masked, true) and new.short_id is not null then
    new.slug := coalesce(nullif(public.slugify(coalesce(new.suburb, '')), ''), 'home') || '-' || new.short_id;
  end if;
  return new;
end $fn$;

drop trigger if exists trg_listings_slug_privacy on public.listings;
create trigger trg_listings_slug_privacy
  before insert or update on public.listings
  for each row execute function public.listings_slug_privacy();

-- Update existing listings with a hidden address (only the ones that change)
update public.listings
set slug = coalesce(nullif(public.slugify(coalesce(suburb, '')), ''), 'home') || '-' || short_id
where coalesce(display_address_masked, true)
  and slug is distinct from coalesce(nullif(public.slugify(coalesce(suburb, '')), ''), 'home') || '-' || short_id;

-- The search view carries the link
do $do$
begin
  perform public.refresh_listings_search();
exception when others then
  raise warning 'search refresh skipped: %', sqlerrm;
end $do$;

notify pgrst, 'reload schema';

-- Check: hidden listings should now have suburb-based links
select short_id, status, display_address_masked as address_hidden, slug
from public.listings
where status in ('live', 'under_offer', 'pending_review', 'payment_hold')
order by short_id;
