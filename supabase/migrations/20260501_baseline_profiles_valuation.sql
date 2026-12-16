-- ============================================================================
-- Baseline: profiles and the valuation data tables
--
-- These six tables existed in the live database but no migration created
-- them, so a fresh database couldn't be rebuilt from the repo. This file
-- recreates their structure exactly as it was on 16 December 2026.
--
-- SAFE ON THE LIVE DATABASE: every statement is "if not exists" or checks
-- first, so running it there changes nothing. Dated 2026-05-01 so it runs
-- before every other migration on a fresh database.
--
-- Not included:
--   * the data itself (LINZ DVR, Auckland Council rates, LINZ addresses) -
--     it's loaded from the source files, and the trap records stay out of
--     source control on purpose
--   * the handle_new_user trigger on auth.users (creates a profile row at
--     sign-up) - it lives in the auth schema; see the note at the end
-- ============================================================================

-- Finds pg_trgm and unaccent whether they're installed in public or extensions.
set search_path = public, extensions;

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Used by the Auckland suburb index. Only created if it's missing.
do $do$
begin
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'unaccent_safe') then
    execute $f$
      create function public.unaccent_safe(text) returns text
      language sql immutable parallel safe strict
      set search_path = public, extensions
      as $b$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $b$
    $f$;
  end if;
end $do$;

-- ---- profiles ---------------------------------------------------------------
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  email             text,
  is_admin          boolean default false,
  created_at        timestamptz default now(),
  role              text not null default 'user',
  full_name         text,
  phone             text,
  address_line1     text,
  address_line2     text,
  city              text,
  country           text,
  onboarding_status text default 'details',
  submitted_at      timestamptz,
  date_of_birth     date,
  updated_at        timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles using btree (role);
alter table public.profiles enable row level security;
revoke all on table public.profiles from anon;

do $do$
begin
  if not exists (select 1 from pg_policies where tablename = 'profiles' and policyname = 'profiles_self_read') then
    create policy profiles_self_read on public.profiles for select using (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'profiles' and policyname = 'profiles_self_insert') then
    create policy profiles_self_insert on public.profiles for insert with check (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'profiles' and policyname = 'profiles_self_update') then
    create policy profiles_self_update on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
  end if;
  -- is_admin() is defined in a later migration; this is added when it exists.
  if not exists (select 1 from pg_policies where tablename = 'profiles' and policyname = 'profiles_admin_update')
     and exists (select 1 from pg_proc where proname = 'is_admin') then
    create policy profiles_admin_update on public.profiles for update using (is_admin()) with check (is_admin());
  end if;
end $do$;
-- Column-level limits (users can't change role, email or id) are set in
-- 20261115_ops_console.sql.

-- ---- nz_dvr_114085 (LINZ district valuation roll) ---------------------------
create table if not exists public.nz_dvr_114085 (
  unit_of_property_id              text primary key,
  district_ta_code                 integer,
  situation_name                   text,
  legal_description                text,
  land_area                        double precision,
  property_category                text,
  current_effective_valuation_date date,
  capital_value                    bigint,
  land_value                       bigint,
  improvements_value               bigint,
  no_of_bedrooms                   integer,
  off_street_parking               integer,
  zoning                           text,
  actual_property_use              text,
  building_total_floor_area        integer,
  mass_total_living_area           integer
);
create index if not exists idx_dvr_ta on public.nz_dvr_114085 using btree (district_ta_code);
create index if not exists idx_dvr_category on public.nz_dvr_114085 using btree (property_category);
create index if not exists idx_dvr_beds on public.nz_dvr_114085 using btree (no_of_bedrooms);
create index if not exists idx_dvr_situation_name_trgm on public.nz_dvr_114085 using gin (situation_name gin_trgm_ops);

-- ---- nz_akl_rate_assessment (Auckland Council rating database) --------------
create table if not exists public.nz_akl_rate_assessment (
  rate_account_key      text primary key,
  rates_assessment_num  text,
  formatted_address     text,
  address_norm          text,
  valuation_ref         text,
  ct                    text,
  legal                 text,
  cv                    numeric,
  lv                    numeric,
  iv                    numeric,
  valuation_date        timestamptz,
  latest_valuation_date timestamptz,
  land_use_description  text,
  improvement           text,
  arealabel             text,
  rateability           text,
  gstflag               text,
  objectid              bigint
);
create index if not exists idx_akl_address_norm on public.nz_akl_rate_assessment using btree (address_norm);
create index if not exists idx_akl_address_norm_trgm on public.nz_akl_rate_assessment using gin (address_norm gin_trgm_ops);
create index if not exists idx_akl_suburb on public.nz_akl_rate_assessment
  using btree (lower(public.unaccent_safe(split_part(formatted_address, E'\n', 2))));

-- ---- nz_addresses (LINZ addresses) ------------------------------------------
create table if not exists public.nz_addresses (
  address_id            text primary key,
  house_number          text,
  road_name             text,
  road_type             text,
  suburb_locality       text,
  town_city             text,
  territorial_authority text,
  postcode              text,
  address_norm          text not null
);
create index if not exists idx_nz_addresses_norm on public.nz_addresses using btree (address_norm);
-- The live database also has idx_addresses_norm, an exact duplicate of the
-- index above. It isn't recreated here; it can be dropped from live.

-- ---- nz_address_property_map ------------------------------------------------
create table if not exists public.nz_address_property_map (
  address_norm        text primary key,
  unit_of_property_id text not null
);
create index if not exists idx_address_map_uop on public.nz_address_property_map using btree (unit_of_property_id);

-- ---- nz_property_boundaries -------------------------------------------------
create table if not exists public.nz_property_boundaries (
  source_id             text primary key,
  unit_of_property_id   text,
  territorial_authority text
);
create index if not exists idx_prop_bounds_uop on public.nz_property_boundaries using btree (unit_of_property_id);

-- ---- Valuation data is server only (anti-cloning) ---------------------------
alter table public.nz_dvr_114085 enable row level security;
alter table public.nz_akl_rate_assessment enable row level security;
alter table public.nz_addresses enable row level security;
alter table public.nz_address_property_map enable row level security;
alter table public.nz_property_boundaries enable row level security;
revoke all on table public.nz_dvr_114085, public.nz_akl_rate_assessment, public.nz_addresses,
                    public.nz_address_property_map, public.nz_property_boundaries
  from anon, authenticated;

-- ---- Note: handle_new_user ----------------------------------------------------
-- The live database has public.handle_new_user() and a trigger on auth.users
-- that creates a profiles row at sign-up. Its definition isn't in this file
-- yet. Until it is, a fresh database still works: the sign-up page upserts
-- the profile row itself.

-- Check (on live this should show 6 tables, all with rls = true)
select c.relname as table_name, c.relrowsecurity as rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('profiles', 'nz_dvr_114085', 'nz_akl_rate_assessment', 'nz_addresses',
                    'nz_address_property_map', 'nz_property_boundaries')
order by 1;
