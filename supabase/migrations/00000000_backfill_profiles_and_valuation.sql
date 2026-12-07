-- ============================================================================
-- Backfill: profiles and the valuation tables
--
-- BACKFILLED from the live database on 2026-11-27 using a read-only catalogue
-- export. This file documents objects that already exist in production.
-- Do NOT run it against the live database. It is for rebuilding a fresh one.
--
-- Named 00000000_ so it runs before every other migration, because other
-- tables, policies and functions depend on profiles.
--
-- Structure only: no rows. Load the valuation data separately afterwards.
--
-- Tables: profiles, nz_address_property_map, nz_addresses,
--         nz_akl_rate_assessment, nz_dvr_114085, nz_property_boundaries,
--         nz_ta_regions
-- ============================================================================

begin;

-- Function bodies are checked when they first run, not when created,
-- so functions can refer to tables created later in the rebuild.
set local check_function_bodies = off;

-- ----------------------------------------------------------------------------
-- Prerequisites: extensions
-- ----------------------------------------------------------------------------

-- Needed by the gin_trgm_ops indexes on nz_akl_rate_assessment and nz_dvr_114085
create extension if not exists pg_trgm with schema public;

-- ----------------------------------------------------------------------------
-- Functions used by these tables' policies, triggers and indexes
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $function$
;
revoke all on function handle_new_user() from public, anon, authenticated, service_role;
grant execute on function handle_new_user() to public;
grant execute on function handle_new_user() to anon;
grant execute on function handle_new_user() to authenticated;
grant execute on function handle_new_user() to service_role;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and role in ('moderator','admin')
  );
$function$
;
revoke all on function is_admin() from public, anon, authenticated, service_role;
grant execute on function is_admin() to public;
grant execute on function is_admin() to anon;
grant execute on function is_admin() to authenticated;
grant execute on function is_admin() to service_role;

CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.updated_at := now();
  return new;
end $function$
;
revoke all on function set_updated_at() from public, anon, authenticated, service_role;
grant execute on function set_updated_at() to public;
grant execute on function set_updated_at() to anon;
grant execute on function set_updated_at() to authenticated;
grant execute on function set_updated_at() to service_role;

-- Used by the idx_akl_suburb index, so it must exist before that index
CREATE OR REPLACE FUNCTION public.unaccent_safe(value text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select translate(value,
    'ÀÁÂÃÄÅàáâãäåÒÓÔÕÖØòóôõöøÈÉÊËèéêëÌÍÎÏìíîïÙÚÛÜùúûüÑñÇçĀĒĪŌŪāēīōū',
    'AAAAAAaaaaaaOOOOOOooooooEEEEeeeeIIIIiiiiUUUUuuuuNnCcAEIOUaeiou');
$function$
;
revoke all on function unaccent_safe(text) from public, anon, authenticated, service_role;
grant execute on function unaccent_safe(text) to public;
grant execute on function unaccent_safe(text) to anon;
grant execute on function unaccent_safe(text) to authenticated;
grant execute on function unaccent_safe(text) to service_role;

-- ----------------------------------------------------------------------------
-- Table: profiles
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid not null,
  email text,
  is_admin boolean default false,
  created_at timestamp with time zone default now(),
  role text default 'user'::text not null,
  full_name text,
  phone text,
  address_line1 text,
  address_line2 text,
  city text,
  country text,
  onboarding_status text default 'details'::text,
  submitted_at timestamp with time zone,
  date_of_birth date,
  updated_at timestamp with time zone default now() not null,
  constraint profiles_pkey PRIMARY KEY (id)
);

create index if not exists profiles_role_idx ON public.profiles USING btree (role);

alter table public.profiles enable row level security;

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles as permissive for update to public
  using (is_admin())
  with check (is_admin());
drop policy if exists profiles_self_insert on public.profiles;
create policy profiles_self_insert on public.profiles as permissive for insert to public
  with check ((auth.uid() = id));
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles as permissive for select to public
  using (((auth.uid() = id) OR is_admin()));
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles as permissive for update to public
  using ((auth.uid() = id))
  with check ((auth.uid() = id));

revoke all on table public.profiles from anon, authenticated, service_role;
grant maintain, select on table public.profiles to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on table public.profiles to service_role;
grant insert (id, email, created_at, full_name, phone, address_line1, address_line2, city, country, onboarding_status, submitted_at, date_of_birth, updated_at) on table public.profiles to authenticated;
grant update (full_name, phone, address_line1, address_line2, city, country, onboarding_status, submitted_at, date_of_birth, updated_at) on table public.profiles to authenticated;

drop trigger if exists trg_profiles_updated_at on public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- Table: nz_address_property_map
-- ----------------------------------------------------------------------------

create table if not exists public.nz_address_property_map (
  address_norm text not null,
  unit_of_property_id text not null,
  constraint nz_address_property_map_pkey PRIMARY KEY (address_norm)
);

create index if not exists idx_address_map_uop ON public.nz_address_property_map USING btree (unit_of_property_id);

alter table public.nz_address_property_map enable row level security;

revoke all on table public.nz_address_property_map from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on table public.nz_address_property_map to service_role;

-- ----------------------------------------------------------------------------
-- Table: nz_addresses
-- ----------------------------------------------------------------------------

create table if not exists public.nz_addresses (
  address_id text not null,
  house_number text,
  road_name text,
  road_type text,
  suburb_locality text,
  town_city text,
  territorial_authority text,
  postcode text,
  address_norm text not null,
  constraint nz_addresses_pkey PRIMARY KEY (address_id)
);

-- Note: these two indexes are identical (both on address_norm). Kept to match production.
create index if not exists idx_addresses_norm ON public.nz_addresses USING btree (address_norm);
create index if not exists idx_nz_addresses_norm ON public.nz_addresses USING btree (address_norm);

alter table public.nz_addresses enable row level security;

revoke all on table public.nz_addresses from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on table public.nz_addresses to service_role;

-- ----------------------------------------------------------------------------
-- Table: nz_akl_rate_assessment
-- ----------------------------------------------------------------------------

create table if not exists public.nz_akl_rate_assessment (
  rate_account_key text not null,
  rates_assessment_num text,
  formatted_address text,
  address_norm text,
  valuation_ref text,
  ct text,
  legal text,
  cv numeric,
  lv numeric,
  iv numeric,
  valuation_date timestamp with time zone,
  latest_valuation_date timestamp with time zone,
  land_use_description text,
  improvement text,
  arealabel text,
  rateability text,
  gstflag text,
  objectid bigint,
  constraint nz_akl_rate_assessment_pkey PRIMARY KEY (rate_account_key)
);

create index if not exists idx_akl_address_norm ON public.nz_akl_rate_assessment USING btree (address_norm);
create index if not exists idx_akl_address_norm_trgm ON public.nz_akl_rate_assessment USING gin (address_norm gin_trgm_ops);
-- The line break inside the quotes below is intentional: the suburb is the
-- second line of formatted_address. Written as E'\n' so it can't be lost.
create index if not exists idx_akl_suburb ON public.nz_akl_rate_assessment USING btree (lower(unaccent_safe(split_part(formatted_address, E'\n'::text, 2))));

alter table public.nz_akl_rate_assessment enable row level security;

revoke all on table public.nz_akl_rate_assessment from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on table public.nz_akl_rate_assessment to service_role;

-- ----------------------------------------------------------------------------
-- Table: nz_dvr_114085
-- ----------------------------------------------------------------------------

create table if not exists public.nz_dvr_114085 (
  unit_of_property_id text not null,
  district_ta_code integer,
  situation_name text,
  legal_description text,
  land_area double precision,
  property_category text,
  current_effective_valuation_date date,
  capital_value bigint,
  land_value bigint,
  improvements_value bigint,
  no_of_bedrooms integer,
  off_street_parking integer,
  zoning text,
  actual_property_use text,
  building_total_floor_area integer,
  mass_total_living_area integer,
  constraint nz_dvr_114085_pkey PRIMARY KEY (unit_of_property_id)
);

create index if not exists idx_dvr_beds ON public.nz_dvr_114085 USING btree (no_of_bedrooms);
create index if not exists idx_dvr_category ON public.nz_dvr_114085 USING btree (property_category);
create index if not exists idx_dvr_situation_name_trgm ON public.nz_dvr_114085 USING gin (situation_name gin_trgm_ops);
create index if not exists idx_dvr_ta ON public.nz_dvr_114085 USING btree (district_ta_code);

alter table public.nz_dvr_114085 enable row level security;

revoke all on table public.nz_dvr_114085 from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on table public.nz_dvr_114085 to service_role;

-- ----------------------------------------------------------------------------
-- Table: nz_property_boundaries
-- ----------------------------------------------------------------------------

create table if not exists public.nz_property_boundaries (
  source_id text not null,
  unit_of_property_id text,
  territorial_authority text,
  constraint nz_property_boundaries_pkey PRIMARY KEY (source_id)
);

create index if not exists idx_prop_bounds_uop ON public.nz_property_boundaries USING btree (unit_of_property_id);

alter table public.nz_property_boundaries enable row level security;

revoke all on table public.nz_property_boundaries from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on table public.nz_property_boundaries to service_role;

-- ----------------------------------------------------------------------------
-- Table: nz_ta_regions
-- ----------------------------------------------------------------------------

create table if not exists public.nz_ta_regions (
  ta_ascii text not null,
  region text not null,
  region_slug text not null,
  constraint nz_ta_regions_pkey PRIMARY KEY (ta_ascii)
);

alter table public.nz_ta_regions enable row level security;

revoke all on table public.nz_ta_regions from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on table public.nz_ta_regions to service_role;

-- ----------------------------------------------------------------------------
-- Foreign keys (added after every table exists)
-- ----------------------------------------------------------------------------

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_id_fkey' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- Sign-up trigger on auth.users
-- ----------------------------------------------------------------------------

drop trigger if exists trg_on_auth_user_created on auth.users;
CREATE TRIGGER trg_on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

commit;
