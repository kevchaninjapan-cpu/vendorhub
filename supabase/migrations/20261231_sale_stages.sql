-- supabase/migrations/20261231_sale_stages.sql
-- VendorHub: under offer, unconditional (sold), fell through, sold outside VendorHub.
-- These stages TRACK the sale on VendorHub. The legal agreement is handled by lawyers.
-- Safe to run more than once.

-- 1. Sale stage columns on offers
alter table public.offers add column if not exists unconditional_at timestamptz;
alter table public.offers add column if not exists fell_through_at timestamptz;
alter table public.offers add column if not exists fell_through_reason text;

-- 2. Private sale record (price never shown publicly)
create table if not exists public.listing_sales (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  price numeric(12,2) check (price is null or price > 0),
  source text not null check (source in ('vendorhub', 'outside')),
  marked_by uuid references auth.users(id) on delete set null,
  sold_at timestamptz not null default now(),
  undone_at timestamptz
);
alter table public.listing_sales enable row level security;
revoke all on public.listing_sales from anon, authenticated;
grant select on public.listing_sales to authenticated;
drop policy if exists "Sellers read their own sales" on public.listing_sales;
create policy "Sellers read their own sales" on public.listing_sales for select to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.member_id = (select auth.uid())));

-- 3. Accepting an offer now puts the listing Under offer, and only one sale can be in progress.
--    New offers can still arrive as backups, but can't be accepted until that sale falls through.
create or replace function public.accept_offer(p_offer_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_actor uuid := auth.uid();
  v_o record;
  v_role text;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;

  select o.*, l.member_id as seller_id, l.status::text as listing_status
    into v_o
  from offers o join listings l on l.id = o.listing_id
  where o.id = p_offer_id
  for update of o;

  if not found then raise exception 'OFFER_NOT_FOUND'; end if;
  if v_o.seller_id = v_actor then v_role := 'seller';
  elsif v_o.buyer_id = v_actor then v_role := 'buyer';
  else raise exception 'NOT_PARTICIPANT'; end if;

  if v_o.status::text <> 'submitted' then raise exception 'OFFER_NOT_ACTIVE'; end if;
  if v_o.expires_at is not null and v_o.expires_at <= now() then raise exception 'OFFER_EXPIRED'; end if;
  if v_o.proposed_by = v_role then raise exception 'NOT_YOUR_TURN'; end if;
  if v_o.listing_status not in ('live', 'under_offer') then raise exception 'LISTING_NOT_ACCEPTING_OFFERS'; end if;
  if exists (select 1 from offers x where x.listing_id = v_o.listing_id and x.id <> p_offer_id
             and x.status::text = 'accepted' and x.fell_through_at is null) then
    raise exception 'SALE_IN_PROGRESS';
  end if;

  update offers set status = 'accepted' where id = p_offer_id;

  update offers set status = 'declined'
  where listing_id = v_o.listing_id and id <> p_offer_id and status::text = 'submitted';

  update listings set status = 'under_offer' where id = v_o.listing_id and status::text = 'live';

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (v_actor, 'offer_accepted', 'offer', p_offer_id,
          jsonb_build_object('listing_id', v_o.listing_id, 'by', v_role));
end $function$;

-- 4. Seller confirms the accepted offer has gone unconditional: listing Sold
create or replace function public.confirm_unconditional(p_offer_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_actor uuid := auth.uid();
  v_o record;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  select o.*, l.member_id as seller_id, l.status::text as listing_status into v_o
  from offers o join listings l on l.id = o.listing_id
  where o.id = p_offer_id
  for update of o, l;
  if not found then raise exception 'OFFER_NOT_FOUND'; end if;
  if v_o.seller_id <> v_actor then raise exception 'NOT_SELLER'; end if;
  if v_o.status::text <> 'accepted' or v_o.fell_through_at is not null then raise exception 'OFFER_NOT_ACCEPTED'; end if;
  if v_o.unconditional_at is not null then raise exception 'ALREADY_SOLD'; end if;
  if v_o.listing_status not in ('live', 'under_offer') then raise exception 'LISTING_NOT_ON_MARKET'; end if;

  update offers set unconditional_at = now() where id = p_offer_id;
  update offers set status = 'declined' where listing_id = v_o.listing_id and status::text = 'submitted';
  update listings set status = 'sold' where id = v_o.listing_id;
  insert into listing_sales (listing_id, offer_id, price, source, marked_by)
  values (v_o.listing_id, p_offer_id, v_o.amount, 'vendorhub', v_actor)
  on conflict (listing_id) do update
    set offer_id = excluded.offer_id, price = excluded.price, source = excluded.source,
        marked_by = excluded.marked_by, sold_at = now(), undone_at = null;
  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (v_actor, 'sale_unconditional', 'offer', p_offer_id, jsonb_build_object('listing_id', v_o.listing_id));
end $function$;

-- 5. Seller says the sale fell through: listing back to Live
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

  update offers set fell_through_at = now(), fell_through_reason = nullif(left(trim(coalesce(p_reason, '')), 500), '')
  where id = p_offer_id;
  update listings set status = 'live' where id = v_o.listing_id and status::text = 'under_offer';
  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (v_actor, 'sale_fell_through', 'offer', p_offer_id, jsonb_build_object('listing_id', v_o.listing_id));
end $function$;

-- 6. Seller sold outside VendorHub (no accepted offer here): listing Sold
create or replace function public.mark_sold_outside(p_listing_id uuid, p_price numeric default null)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_actor uuid := auth.uid();
  v_l record;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  select id, member_id, status::text as status into v_l from listings where id = p_listing_id for update;
  if not found then raise exception 'LISTING_NOT_FOUND'; end if;
  if v_l.member_id <> v_actor then raise exception 'NOT_SELLER'; end if;
  if v_l.status not in ('live', 'under_offer') then raise exception 'LISTING_NOT_ON_MARKET'; end if;
  if p_price is not null and p_price <= 0 then raise exception 'AMOUNT_INVALID'; end if;
  if exists (select 1 from offers where listing_id = p_listing_id and status::text = 'accepted'
             and fell_through_at is null and unconditional_at is null) then
    raise exception 'USE_ACCEPTED_OFFER';
  end if;

  update offers set status = 'declined' where listing_id = p_listing_id and status::text = 'submitted';
  update listings set status = 'sold' where id = p_listing_id;
  insert into listing_sales (listing_id, offer_id, price, source, marked_by)
  values (p_listing_id, null, p_price, 'outside', v_actor)
  on conflict (listing_id) do update
    set offer_id = null, price = excluded.price, source = 'outside',
        marked_by = excluded.marked_by, sold_at = now(), undone_at = null;
  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (v_actor, 'sale_outside', 'listing', p_listing_id, '{}'::jsonb);
end $function$;

-- 7. Admin undo (SQL Editor only): select public.admin_undo_sold('<listing id>');
--    Note: a monthly fee already stopped by the sale does NOT restart.
create or replace function public.admin_undo_sold(p_listing_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  update listings set status = 'live' where id = p_listing_id and status::text = 'sold';
  if not found then raise exception 'LISTING_NOT_SOLD'; end if;
  update listing_sales set undone_at = now() where listing_id = p_listing_id;
  update offers set unconditional_at = null where listing_id = p_listing_id and unconditional_at is not null;
  perform public.refresh_listings_search();
end $function$;

-- 8. Who can call what
revoke execute on function public.confirm_unconditional(uuid) from public, anon;
revoke execute on function public.sale_fell_through(uuid, text) from public, anon;
revoke execute on function public.mark_sold_outside(uuid, numeric) from public, anon;
revoke execute on function public.admin_undo_sold(uuid) from public, anon, authenticated;
grant execute on function public.confirm_unconditional(uuid) to authenticated;
grant execute on function public.sale_fell_through(uuid, text) to authenticated;
grant execute on function public.mark_sold_outside(uuid, numeric) to authenticated;

-- 9. Check: expect 5 rows. anon_can_call false for all; admin_undo_sold also false for authenticated.
select p.proname,
       has_function_privilege('anon', p.oid, 'execute') as anon_can_call,
       has_function_privilege('authenticated', p.oid, 'execute') as signed_in_can_call
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('accept_offer', 'confirm_unconditional', 'sale_fell_through', 'mark_sold_outside', 'admin_undo_sold')
order by 1;