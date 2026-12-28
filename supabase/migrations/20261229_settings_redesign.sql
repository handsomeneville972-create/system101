-- Settings redesign: user preferences, encrypted payment methods, audit log,
-- server-side account switcher sessions, and payout recipient tokens.
-- Idempotent.

-- 1) User preferences (auto-saved appearance controls only)
create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  text_size int not null default 100 check (text_size between 90 and 115),
  reduce_motion boolean not null default false,
  hover_spin boolean not null default true,
  high_contrast boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;
drop policy if exists "preferences self read" on public.user_preferences;
create policy "preferences self read" on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "preferences self insert" on public.user_preferences;
create policy "preferences self insert" on public.user_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "preferences self update" on public.user_preferences;
create policy "preferences self update" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke all on public.user_preferences from anon, authenticated;
grant select, insert, update on public.user_preferences to authenticated;
grant all on public.user_preferences to service_role;

-- 2) Payment methods (only provider tokens, never PAN/CVV)
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'paystack',
  provider_ref_hash text not null,
  provider_ref_encrypted text not null,
  brand text,
  last4 text,
  exp_month int,
  exp_year int,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider_ref_hash)
);
create index if not exists idx_payment_methods_user on public.payment_methods(user_id, created_at desc);
create unique index if not exists uq_payment_methods_default
  on public.payment_methods(user_id) where is_default;

alter table public.payment_methods enable row level security;
drop policy if exists "payment methods self read" on public.payment_methods;
create policy "payment methods self read" on public.payment_methods
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.payment_methods from anon, authenticated;
grant select on public.payment_methods to authenticated;
grant all on public.payment_methods to service_role;

-- 3) Audit log (no sensitive values)
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_log_actor on public.audit_log(actor_id, created_at desc);

alter table public.audit_log enable row level security;
drop policy if exists "audit log self read" on public.audit_log;
create policy "audit log self read" on public.audit_log
  for select to authenticated using ((select auth.uid()) = actor_id);
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
grant all on public.audit_log to service_role;

-- 4) Server-side multi-account switcher sessions (opaque cookie id only)
create table if not exists public.account_switcher_sessions (
  id text primary key,
  encrypted_payload text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists idx_account_switcher_expires on public.account_switcher_sessions(expires_at);
alter table public.account_switcher_sessions enable row level security;
revoke all on public.account_switcher_sessions from public, anon, authenticated;
grant all on public.account_switcher_sessions to service_role;

-- 5) Payment history/invoice fields + webhook idempotency
alter table public.payments drop constraint if exists payments_status_check;
alter table public.payments add constraint payments_status_check
  check (status in ('pending','requires_action','success','failed','refunded','abandoned'));
alter table public.payments add column if not exists kind text;
alter table public.payments add column if not exists channel text;
alter table public.payments add column if not exists receipt_number text;
alter table public.payments add column if not exists paid_at timestamptz;
alter table public.payments add column if not exists failure_reason text;
alter table public.payments add column if not exists invoice_number text;
alter table public.payments add column if not exists campaign_id uuid references public.app_ad_campaigns(id) on delete set null;
alter table public.payments add column if not exists metadata jsonb not null default '{}'::jsonb;
create index if not exists idx_payments_buyer_created on public.payments(buyer_id, created_at desc);

create table if not exists public.payment_webhook_events (
  event_key text primary key,
  provider text not null default 'paystack',
  event_type text not null,
  reference text,
  received_at timestamptz not null default now()
);
alter table public.payment_webhook_events enable row level security;
revoke all on public.payment_webhook_events from public, anon, authenticated;
grant all on public.payment_webhook_events to service_role;

-- 6) Payout recipient tokens (delete raw account numbers once migrated)
alter table public.payout_accounts add column if not exists paystack_recipient_code text;
alter table public.payout_accounts add column if not exists account_last4 text;
create unique index if not exists uq_payout_accounts_recipient
  on public.payout_accounts(paystack_recipient_code)
  where paystack_recipient_code is not null;
update public.payout_accounts
  set account_last4 = right(account_number, 4)
  where account_last4 is null and account_number is not null;

alter table public.payout_requests add column if not exists transfer_reference text;
alter table public.payout_requests add column if not exists transfer_code text;

-- self-service payout account writes go through server actions; keep RLS read
drop policy if exists "payout self" on public.payout_accounts;
drop policy if exists "payout self read" on public.payout_accounts;
create policy "payout self read" on public.payout_accounts
  for select to authenticated using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.payout_accounts from anon, authenticated;

notify pgrst, 'reload schema';
