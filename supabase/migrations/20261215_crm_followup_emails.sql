-- ============================================================================
-- CRM follow-up emails to buyers. Safe to run more than once.
--
-- crm_emails          log of every follow-up email (for the 3-day limit)
-- crm_email_optouts   buyers who asked not to be emailed about a listing
-- Both are reachable only through the functions below.
--
-- UNDO:
--   drop function if exists public.crm_email_status(uuid, uuid);
--   drop function if exists public.crm_record_email(uuid, uuid, text, text, text);
--   drop function if exists public.crm_record_optout(uuid, uuid, text);
--   drop function if exists public.crm_set_my_optout(uuid, boolean);
--   drop function if exists public.crm_my_optout(uuid);
--   drop table if exists public.crm_emails;
--   drop table if exists public.crm_email_optouts;
-- ============================================================================

create table if not exists public.crm_email_optouts (
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id   uuid not null references auth.users (id) on delete cascade,
  source     text not null default 'link',
  created_at timestamptz not null default now(),
  primary key (listing_id, buyer_id),
  constraint crm_email_optouts_source_check check (source in ('link', 'one_click', 'account', 'admin'))
);
alter table public.crm_email_optouts enable row level security;
revoke all on table public.crm_email_optouts from anon, authenticated;

create table if not exists public.crm_emails (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id   uuid not null references auth.users (id) on delete cascade,
  seller_id  uuid not null references auth.users (id) on delete cascade,
  template   text not null,
  subject    text not null,
  body       text not null,
  created_at timestamptz not null default now(),
  constraint crm_emails_template_check check (template in ('after_viewing', 'price_update', 'new_open_home', 'custom')),
  constraint crm_emails_subject_check check (length(subject) between 1 and 120),
  constraint crm_emails_body_check check (length(body) between 1 and 1800)
);
create index if not exists idx_crm_emails_lead on public.crm_emails (listing_id, buyer_id, created_at desc);
alter table public.crm_emails enable row level security;
revoke all on table public.crm_emails from anon, authenticated;

-- ---- Can the seller email this buyer right now? -----------------------------
create or replace function public.crm_email_status(p_listing_id uuid, p_buyer_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  v_tier  text;
  v_last  timestamptz;
  v_opt   boolean;
  v_email boolean;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select pack_tier::text into v_tier from listings where id = p_listing_id and member_id = auth.uid();
  if not found then raise exception 'NOT_LISTING_OWNER' using errcode = '42501'; end if;
  if p_buyer_id = auth.uid() or not _crm_is_lead(p_listing_id, p_buyer_id) then raise exception 'LEAD_NOT_FOUND'; end if;

  v_opt := exists (select 1 from crm_email_optouts where listing_id = p_listing_id and buyer_id = p_buyer_id);
  select max(created_at) into v_last from crm_emails where listing_id = p_listing_id and buyer_id = p_buyer_id;
  v_email := exists (select 1 from profiles where id = p_buyer_id and coalesce(email, '') <> '')
          or exists (select 1 from auth.users where id = p_buyer_id and coalesce(email, '') <> '');

  return jsonb_build_object(
    'allowed', v_tier in ('pro', 'elite') and not v_opt and v_email
               and (v_last is null or v_last <= now() - interval '3 days'),
    'reason', case
                when v_tier not in ('pro', 'elite') then 'pro_feature'
                when v_opt then 'opted_out'
                when not v_email then 'no_email'
                when v_last is not null and v_last > now() - interval '3 days' then 'rate_limited'
              end,
    'last_sent_at', v_last,
    'next_allowed_at', case when v_last is null then null else v_last + interval '3 days' end,
    'opted_out', v_opt
  );
end $fn$;

-- ---- Record an email (checks every rule) and copy it to Messages ------------
create or replace function public.crm_record_email(
  p_listing_id uuid, p_buyer_id uuid, p_template text, p_subject text, p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_uid     uuid := auth.uid();
  v_tier    text;
  v_last    timestamptz;
  v_subject text := trim(coalesce(p_subject, ''));
  v_body    text := trim(coalesce(p_body, ''));
  v_id      uuid;
  v_conv    uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;

  select pack_tier::text into v_tier from listings
  where id = p_listing_id and member_id = v_uid
  for update;
  if not found then raise exception 'NOT_LISTING_OWNER' using errcode = '42501'; end if;
  if v_tier not in ('pro', 'elite') then raise exception 'PRO_FEATURE'; end if;
  if p_buyer_id = v_uid or not _crm_is_lead(p_listing_id, p_buyer_id) then raise exception 'LEAD_NOT_FOUND'; end if;
  if exists (select 1 from crm_email_optouts where listing_id = p_listing_id and buyer_id = p_buyer_id) then
    raise exception 'OPTED_OUT';
  end if;
  if p_template not in ('after_viewing', 'price_update', 'new_open_home', 'custom') then raise exception 'TEMPLATE_INVALID'; end if;
  if length(v_subject) not between 1 and 120 or length(v_body) not between 1 and 1800 then raise exception 'EMAIL_INVALID'; end if;
  if v_subject ~ '\[[^]]+\]' or v_body ~ '\[[^]]+\]' then raise exception 'PLACEHOLDER'; end if;

  select max(created_at) into v_last from crm_emails where listing_id = p_listing_id and buyer_id = p_buyer_id;
  if v_last is not null and v_last > now() - interval '3 days' then raise exception 'RATE_LIMITED'; end if;

  insert into crm_emails (listing_id, buyer_id, seller_id, template, subject, body)
  values (p_listing_id, p_buyer_id, v_uid, p_template, v_subject, v_body)
  returning id into v_id;

  v_conv := _vh_ensure_conversation(p_listing_id, p_buyer_id);
  insert into listing_messages (conversation_id, sender_id, kind, body)
  values (v_conv, v_uid, 'text', left('Email: ' || v_subject || E'\n\n' || v_body, 2000));
  update listing_conversations set last_message_at = now(), seller_last_read_at = now() where id = v_conv;

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'crm_email_sent', 'crm_email', v_id,
          jsonb_build_object('listing_id', p_listing_id, 'buyer_id', p_buyer_id, 'template', p_template));

  return jsonb_build_object('email_id', v_id, 'conversation_id', v_conv);
end $fn$;

-- ---- Opt-out from an unsubscribe link (server only) -------------------------
create or replace function public.crm_record_optout(p_listing_id uuid, p_buyer_id uuid, p_source text)
returns void
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if not exists (select 1 from listings where id = p_listing_id) then return; end if;
  if not exists (select 1 from auth.users where id = p_buyer_id) then return; end if;
  insert into crm_email_optouts (listing_id, buyer_id, source)
  values (p_listing_id, p_buyer_id,
          case when p_source in ('link', 'one_click', 'account', 'admin') then p_source else 'link' end)
  on conflict (listing_id, buyer_id) do nothing;
  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (null, 'crm_email_optout', 'listing', p_listing_id,
          jsonb_build_object('buyer_id', p_buyer_id, 'source', p_source));
end $fn$;

-- ---- Buyer's own setting ---------------------------------------------------
create or replace function public.crm_set_my_optout(p_listing_id uuid, p_opt_out boolean)
returns void
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if not exists (select 1 from listings where id = p_listing_id) then raise exception 'LISTING_NOT_FOUND'; end if;
  if p_opt_out then
    insert into crm_email_optouts (listing_id, buyer_id, source)
    values (p_listing_id, auth.uid(), 'account')
    on conflict (listing_id, buyer_id) do nothing;
  else
    delete from crm_email_optouts where listing_id = p_listing_id and buyer_id = auth.uid();
  end if;
end $fn$;

create or replace function public.crm_my_optout(p_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select exists (select 1 from crm_email_optouts where listing_id = p_listing_id and buyer_id = auth.uid());
$fn$;

revoke execute on function public.crm_email_status(uuid, uuid) from public, anon;
revoke execute on function public.crm_record_email(uuid, uuid, text, text, text) from public, anon;
revoke execute on function public.crm_record_optout(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.crm_set_my_optout(uuid, boolean) from public, anon;
revoke execute on function public.crm_my_optout(uuid) from public, anon;

grant execute on function public.crm_email_status(uuid, uuid) to authenticated;
grant execute on function public.crm_record_email(uuid, uuid, text, text, text) to authenticated;
grant execute on function public.crm_record_optout(uuid, uuid, text) to service_role;
grant execute on function public.crm_set_my_optout(uuid, boolean) to authenticated;
grant execute on function public.crm_my_optout(uuid) to authenticated;

notify pgrst, 'reload schema';

-- Check: want 5 rows, anon_can_call false for all.
select proname, has_function_privilege('anon', oid, 'execute') as anon_can_call
from pg_proc
where proname in ('crm_email_status', 'crm_record_email', 'crm_record_optout', 'crm_set_my_optout', 'crm_my_optout')
order by proname;