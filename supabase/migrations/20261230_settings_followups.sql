-- Settings redesign follow-ups: payouts use Paystack transfer recipient codes
-- only. Raw account numbers are deleted once the recipient code exists.

create or replace function public.request_payout(p_min_cents int default 1000)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_available bigint;
  v_has_account boolean;
  v_id uuid;
  v_min int := greatest(coalesce(p_min_cents, 1000), 100);
begin
  if v_uid is null then
    return jsonb_build_object('error', 'Sign in required.');
  end if;

  select exists(
    select 1 from public.payout_accounts
    where user_id = v_uid
      and paystack_recipient_code is not null
      and account_last4 is not null
  ) into v_has_account;
  if not v_has_account then
    return jsonb_build_object('error', 'Add your payout details first.');
  end if;

  if exists (
    select 1 from public.payout_requests
    where seller_id = v_uid and status = 'requested'
  ) then
    return jsonb_build_object('error', 'You already have a payout in progress.');
  end if;

  select coalesce(sum(p.amount_cents - coalesce(p.platform_fee_cents, round(p.amount_cents * 0.10)::int)), 0)
  into v_available
  from public.payments p
  join public.ebooks e on e.id = p.ebook_id
  where p.status = 'success' and e.uploader_id = v_uid;

  select v_available - coalesce(sum(amount_cents), 0)
  into v_available
  from public.payout_requests
  where seller_id = v_uid and status in ('requested', 'paid');

  if v_available < v_min then
    return jsonb_build_object(
      'error',
      'The minimum payout is $' || to_char(v_min / 100.0, 'FM999990.00') || '.'
    );
  end if;

  insert into public.payout_requests (seller_id, amount_cents)
  values (v_uid, v_available)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'amount_cents', v_available);
end;
$$;

revoke all on function public.request_payout(int) from public, anon;
grant execute on function public.request_payout(int) to authenticated;

alter table public.payout_accounts drop column if exists account_number;
alter table public.payout_accounts drop column if exists bank_code;

notify pgrst, 'reload schema';
