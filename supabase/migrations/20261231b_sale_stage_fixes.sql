-- supabase/migrations/20261231b_sale_stage_fixes.sql
-- 1. A fallen-through sale shows as "Withdrawn" to the buyer instead of "Accepted".
-- 2. Admin undo puts the listing back to Under offer when its accepted offer is still in progress.
-- Safe to run more than once.

create or replace function public.sale_fell_through(p_offer_id uuid, p_reason text default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_actor uuid := auth.uid();
  v_o record;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  select o.*, l.member_id as seller_id into v_o
  from offers o join listings l on l.id = o.listing_id
  where o.id = p_offer_id
  for update of o, l;
  if not found then raise exception 'OFFER_NOT_FOUND'; end if;
  if v_o.seller_id <> v_actor then raise exception 'NOT_SELLER'; end if;
  if v_o.status::text <> 'accepted' or v_o.fell_through_at is not null or v_o.unconditional_at is not null then
    raise exception 'OFFER_NOT_ACCEPTED';
  end if;

  update offers
     set status = 'withdrawn',
         fell_through_at = now(),
         fell_through_reason = nullif(left(trim(coalesce(p_reason, '')), 500), '')
   where id = p_offer_id;
  update listings set status = 'live' where id = v_o.listing_id and status::text = 'under_offer';
  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (v_actor, 'sale_fell_through', 'offer', p_offer_id, jsonb_build_object('listing_id', v_o.listing_id));
end $function$;

-- Sales that fell through before this fix: show them as withdrawn too
update public.offers set status = 'withdrawn'
 where fell_through_at is not null and status::text = 'accepted';

create or replace function public.admin_undo_sold(p_listing_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_offer uuid;
begin
  select offer_id into v_offer from listing_sales where listing_id = p_listing_id and undone_at is null;
  update offers set unconditional_at = null where listing_id = p_listing_id and unconditional_at is not null;
  update listings
     set status = case when v_offer is not null then 'under_offer'::listing_status else 'live'::listing_status end
   where id = p_listing_id and status::text = 'sold';
  if not found then raise exception 'LISTING_NOT_SOLD'; end if;
  update listing_sales set undone_at = now() where listing_id = p_listing_id;
  perform public.refresh_listings_search();
end $function$;

revoke execute on function public.sale_fell_through(uuid, text) from public, anon;
grant execute on function public.sale_fell_through(uuid, text) to authenticated;
revoke execute on function public.admin_undo_sold(uuid) from public, anon, authenticated;

-- Check: expect 2 rows, anon_can_call false; admin_undo_sold signed_in_can_call false
select p.proname,
       has_function_privilege('anon', p.oid, 'execute') as anon_can_call,
       has_function_privilege('authenticated', p.oid, 'execute') as signed_in_can_call
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname in ('sale_fell_through', 'admin_undo_sold')
order by 1;