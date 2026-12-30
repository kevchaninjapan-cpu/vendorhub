-- supabase/migrations/20261230_stripe_billing.sql
-- VendorHub: Stripe billing for listing packs.
-- Safe to run more than once.

-- 1. New listing status: hidden because a monthly payment failed
alter type public.listing_status add value if not exists 'payment_hold';

-- 2. Stripe customer per member (test and live mode kept apart)
create table if not exists public.stripe_customers (
  member_id uuid not null references auth.users(id) on delete cascade,
  livemode boolean not null default false,
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now(),
  primary key (member_id, livemode)
);

-- 3. One billing record per listing
create table if not exists public.listing_billing (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  pack_tier public.pack_tier not null,
  stripe_customer_id text not null,
  stripe_subscription_id text unique,
  stripe_checkout_session_id text,
  status text not null default 'checkout',
  paid_at timestamptz,
  current_period_end timestamptz,
  held_from_status public.listing_status,
  pay_url text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists listing_billing_member_idx on public.listing_billing (member_id);

-- 4. Stripe events already handled (stops double-processing)
create table if not exists public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- 5. Security: only the server (service role) writes. Sellers can read their own billing.
alter table public.stripe_customers enable row level security;
alter table public.listing_billing enable row level security;
alter table public.stripe_events enable row level security;

revoke all on public.stripe_customers from anon, authenticated;
revoke all on public.listing_billing from anon, authenticated;
revoke all on public.stripe_events from anon, authenticated;
grant select on public.listing_billing to authenticated;

drop policy if exists "Sellers read their own billing" on public.listing_billing;
create policy "Sellers read their own billing"
  on public.listing_billing for select to authenticated
  using (member_id = (select auth.uid()));

-- 6. Check: expect 3 rows, all rls_enabled = true, and payment_hold = true
select c.relname as table_name, c.relrowsecurity as rls_enabled,
       exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
               where t.typname = 'listing_status' and e.enumlabel = 'payment_hold') as payment_hold
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('stripe_customers', 'listing_billing', 'stripe_events')
order by 1;