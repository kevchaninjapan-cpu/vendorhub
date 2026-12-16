-- Test for CRM follow-up emails.
-- Supabase SQL Editor as postgres, NEW tab, Ctrl+A, Ctrl+Enter.
-- EVERYTHING IS ROLLED BACK. A red "ALL TESTS PASSED (everything rolled back)" is a pass.

do $t$
declare
  l uuid;
  s uuid;
  b uuid;
  r jsonb;
  n integer;
begin
  select id, member_id into l, s from public.listings where status in ('live', 'under_offer') order by id limit 1;
  if l is null then raise exception 'SETUP FAILED: no live listing'; end if;
  select id into b from public.profiles where id <> s order by id limit 1;
  if b is null then raise exception 'SETUP FAILED: need a second profile'; end if;

  update public.profiles set role = 'member' where id in (s, b);
  update public.listings set pack_tier = 'pro' where id = l;
  delete from public.crm_emails where listing_id = l;
  delete from public.crm_email_optouts where listing_id = l;
  delete from public.offers where listing_id = l;
  insert into public.offers (listing_id, buyer_id, amount, status, proposed_by)
  values (l, b, 900000, 'submitted', 'buyer');

  -- 1. Seller can email the buyer, and a copy lands in Messages.
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := public.crm_email_status(l, b);
  if r->>'reason' = 'no_email' then raise exception 'SETUP FAILED: the test buyer has no email address'; end if;
  if not (r->>'allowed')::boolean then raise exception 'TEST FAILED: should be allowed, reason %', r->>'reason'; end if;
  r := public.crm_record_email(l, b, 'custom', 'Test subject', 'Test body');
  select count(*) into n from public.listing_messages
  where conversation_id = (r->>'conversation_id')::uuid and body like 'Email: Test subject%';
  if n <> 1 then raise exception 'TEST FAILED: copy not found in Messages'; end if;

  -- 2. Second email within 3 days is refused.
  begin
    perform public.crm_record_email(l, b, 'custom', 'Again', 'Again');
    raise exception 'TEST FAILED: second email within 3 days was allowed';
  exception when others then
    if sqlerrm like 'TEST FAILED%' then raise; end if;
    if sqlerrm not like '%RATE_LIMITED%' then raise exception 'TEST FAILED: expected RATE_LIMITED, got %', sqlerrm; end if;
  end;

  -- 3. Placeholders left in are refused.
  reset role;
  delete from public.crm_emails where listing_id = l;
  set local role authenticated;
  begin
    perform public.crm_record_email(l, b, 'price_update', 'Price update', 'The new price is [price].');
    raise exception 'TEST FAILED: placeholder was allowed';
  exception when others then
    if sqlerrm like 'TEST FAILED%' then raise; end if;
    if sqlerrm not like '%PLACEHOLDER%' then raise exception 'TEST FAILED: expected PLACEHOLDER, got %', sqlerrm; end if;
  end;

  -- 4. Buyer opts out; the seller can't email them.
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.crm_set_my_optout(l, true);
  if not public.crm_my_optout(l) then raise exception 'TEST FAILED: buyer opt-out not saved'; end if;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := public.crm_email_status(l, b);
  if (r->>'reason') is distinct from 'opted_out' then raise exception 'TEST FAILED: status should be opted_out, got %', r->>'reason'; end if;
  begin
    perform public.crm_record_email(l, b, 'custom', 'Hello', 'Hello');
    raise exception 'TEST FAILED: emailed an opted-out buyer';
  exception when others then
    if sqlerrm like 'TEST FAILED%' then raise; end if;
    if sqlerrm not like '%OPTED_OUT%' then raise exception 'TEST FAILED: expected OPTED_OUT, got %', sqlerrm; end if;
  end;

  -- 5. Starter listings can't send.
  reset role;
  update public.listings set pack_tier = 'starter' where id = l;
  delete from public.crm_email_optouts where listing_id = l;
  set local role authenticated;
  begin
    perform public.crm_record_email(l, b, 'custom', 'Hello', 'Hello');
    raise exception 'TEST FAILED: Starter listing could send';
  exception when others then
    if sqlerrm like 'TEST FAILED%' then raise; end if;
    if sqlerrm not like '%PRO_FEATURE%' then raise exception 'TEST FAILED: expected PRO_FEATURE, got %', sqlerrm; end if;
  end;

  -- 6. Tables can't be read directly.
  begin
    select count(*) into n from public.crm_emails;
    raise exception 'TEST FAILED: crm_emails readable directly';
  exception when insufficient_privilege then
    null;
  end;

  -- 7. Someone else can't check or send.
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    perform public.crm_email_status(l, b);
    raise exception 'TEST FAILED: a non-owner checked email status';
  exception when others then
    if sqlerrm like 'TEST FAILED%' then raise; end if;
    if sqlerrm not like '%NOT_LISTING_OWNER%' then raise exception 'TEST FAILED: expected NOT_LISTING_OWNER, got %', sqlerrm; end if;
  end;

  -- 8. Unsubscribe-link function is server only.
  begin
    perform public.crm_record_optout(l, b, 'link');
    raise exception 'TEST FAILED: users can call crm_record_optout';
  exception when insufficient_privilege then
    null;
  end;
  reset role;
  perform public.crm_record_optout(l, b, 'one_click');
  if not exists (select 1 from public.crm_email_optouts where listing_id = l and buyer_id = b) then
    raise exception 'TEST FAILED: unsubscribe link opt-out not saved';
  end if;

  raise exception 'ALL TESTS PASSED (everything rolled back)';
end $t$;