-- De'System subscription plans, entitlements, feature flags, subscriptions,
-- invoices and ledger extensions. Idempotent. Run after 20261230_settings_followups.sql.

-- 1) Plans and entitlements ------------------------------------------------
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('basic', 'pro', 'plus')),
  name text not null,
  description text,
  currency text not null default 'USD',
  monthly_price_cents integer not null default 0 check (monthly_price_cents >= 0),
  annual_price_cents integer not null default 0 check (annual_price_cents >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  paystack_plan_monthly_code text,
  paystack_plan_annual_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plans_annual_ten_x check (annual_price_cents = monthly_price_cents * 10)
);

create or replace function public.plans_annual_price()
returns trigger language plpgsql set search_path = public as $$
begin
  new.annual_price_cents := new.monthly_price_cents * 10;
  new.updated_at := coalesce(new.updated_at, now());
  return new;
end;
$$;

drop trigger if exists plans_set_annual on public.plans;
create trigger plans_set_annual
  before insert or update of monthly_price_cents on public.plans
  for each row execute function public.plans_annual_price();

insert into public.plans (code, name, description, monthly_price_cents, annual_price_cents, sort_order)
values
  ('basic', 'Basic', 'Start here: posts, networking, messages, Guilds, Signals and Shelf.', 0, 0, 0),
  ('pro', 'Pro', 'Longer videos, ad-free, editing, search, Rooms and deeper planning tools.', 14900, 149000, 1),
  ('plus', 'Plus', 'Very long videos, advanced analytics, private/paid Guilds and the highest limits.', 34900, 349000, 2)
on conflict (code) do nothing;

create table if not exists public.plan_entitlements (
  plan_id uuid not null references public.plans(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (plan_id, key)
);

create table if not exists public.feature_flags (
  key text primary key,
  description text,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.feature_flags (key, description) values
  ('local_ai', 'Local AI features available on all plans'),
  ('edit_history', 'Post editing with edit history'),
  ('scheduled_posts', 'Scheduled posts'),
  ('advanced_search', 'Advanced search and filters'),
  ('chat_organization', 'Chat organization and advanced search'),
  ('signal_bundle_types', 'Research, Demo and Document signal bundles'),
  ('post_analytics', 'Post and Signal analytics'),
  ('shelf_collections', 'Shelf collections and reading lists'),
  ('bookmark_folders', 'Bookmark folders'),
  ('profile_themes', 'Profile themes'),
  ('banner_customization', 'Banner customization'),
  ('guild_customization', 'Advanced Guild customization'),
  ('private_paid_guilds', 'Private and paid Guilds'),
  ('subscriber_posts', 'Subscriber-only posts in paid Guilds'),
  ('multiple_app_listings', 'Multiple app listings'),
  ('long_form_posts', 'Long-form posts'),
  ('premium_badge', 'Plus premium profile badge'),
  ('early_access', 'Early access to new features'),
  ('priority_support', 'Priority support'),
  ('pinned_archived_rooms', 'Pinned and archived Rooms')
on conflict (key) do nothing;

-- Seed default entitlements without overwriting admin edits.
with seed(plan_code, key, value) as (
  values
    -- Basic
    ('basic', 'video_max_seconds', '120'::jsonb),
    ('basic', 'video_max_mb', '100'::jsonb),
    ('basic', 'attachment_max_mb', '10'::jsonb),
    ('basic', 'signal_bundle_mb', '25'::jsonb),
    ('basic', 'media_quality', '"standard"'::jsonb),
    ('basic', 'rooms_limit', '10'::jsonb),
    ('basic', 'guilds_limit', '3'::jsonb),
    ('basic', 'app_listings_limit', '1'::jsonb),
    ('basic', 'analytics_level', '"none"'::jsonb),
    ('basic', 'ad_free', 'false'::jsonb),
    ('basic', 'local_ai', 'true'::jsonb),
    ('basic', 'edit_history', 'false'::jsonb),
    ('basic', 'scheduled_posts', 'false'::jsonb),
    ('basic', 'advanced_search', 'false'::jsonb),
    ('basic', 'chat_organization', 'false'::jsonb),
    ('basic', 'signal_bundle_types', 'false'::jsonb),
    ('basic', 'post_analytics', 'false'::jsonb),
    ('basic', 'shelf_collections', 'false'::jsonb),
    ('basic', 'bookmark_folders', 'false'::jsonb),
    ('basic', 'profile_themes', 'false'::jsonb),
    ('basic', 'banner_customization', 'false'::jsonb),
    ('basic', 'guild_customization', 'false'::jsonb),
    ('basic', 'private_paid_guilds', 'false'::jsonb),
    ('basic', 'subscriber_posts', 'false'::jsonb),
    ('basic', 'multiple_app_listings', 'false'::jsonb),
    ('basic', 'long_form_posts', 'false'::jsonb),
    ('basic', 'premium_badge', 'false'::jsonb),
    ('basic', 'early_access', 'false'::jsonb),
    ('basic', 'priority_support', 'false'::jsonb),
    ('basic', 'pinned_archived_rooms', 'false'::jsonb),
    ('basic', 'app_listing_analytics', 'false'::jsonb),
    ('basic', 'audience_analytics_export', 'false'::jsonb),
    -- Pro
    ('pro', 'video_max_seconds', '600'::jsonb),
    ('pro', 'video_max_mb', '500'::jsonb),
    ('pro', 'attachment_max_mb', '50'::jsonb),
    ('pro', 'signal_bundle_mb', '100'::jsonb),
    ('pro', 'media_quality', '"high"'::jsonb),
    ('pro', 'rooms_limit', '25'::jsonb),
    ('pro', 'guilds_limit', '10'::jsonb),
    ('pro', 'app_listings_limit', '1'::jsonb),
    ('pro', 'analytics_level', '"standard"'::jsonb),
    ('pro', 'ad_free', 'true'::jsonb),
    ('pro', 'local_ai', 'true'::jsonb),
    ('pro', 'edit_history', 'true'::jsonb),
    ('pro', 'scheduled_posts', 'true'::jsonb),
    ('pro', 'advanced_search', 'true'::jsonb),
    ('pro', 'chat_organization', 'true'::jsonb),
    ('pro', 'signal_bundle_types', 'true'::jsonb),
    ('pro', 'post_analytics', 'true'::jsonb),
    ('pro', 'shelf_collections', 'true'::jsonb),
    ('pro', 'bookmark_folders', 'true'::jsonb),
    ('pro', 'profile_themes', 'true'::jsonb),
    ('pro', 'banner_customization', 'true'::jsonb),
    ('pro', 'guild_customization', 'true'::jsonb),
    ('pro', 'private_paid_guilds', 'false'::jsonb),
    ('pro', 'subscriber_posts', 'false'::jsonb),
    ('pro', 'multiple_app_listings', 'false'::jsonb),
    ('pro', 'long_form_posts', 'false'::jsonb),
    ('pro', 'premium_badge', 'false'::jsonb),
    ('pro', 'early_access', 'false'::jsonb),
    ('pro', 'priority_support', 'false'::jsonb),
    ('pro', 'pinned_archived_rooms', 'false'::jsonb),
    ('pro', 'app_listing_analytics', 'true'::jsonb),
    ('pro', 'audience_analytics_export', 'false'::jsonb),
    -- Plus
    ('plus', 'video_max_seconds', '3600'::jsonb),
    ('plus', 'video_max_mb', '2048'::jsonb),
    ('plus', 'attachment_max_mb', '200'::jsonb),
    ('plus', 'signal_bundle_mb', '500'::jsonb),
    ('plus', 'media_quality', '"ultra"'::jsonb),
    ('plus', 'rooms_limit', '50'::jsonb),
    ('plus', 'guilds_limit', '25'::jsonb),
    ('plus', 'app_listings_limit', '5'::jsonb),
    ('plus', 'analytics_level', '"advanced"'::jsonb),
    ('plus', 'ad_free', 'true'::jsonb),
    ('plus', 'local_ai', 'true'::jsonb),
    ('plus', 'edit_history', 'true'::jsonb),
    ('plus', 'scheduled_posts', 'true'::jsonb),
    ('plus', 'advanced_search', 'true'::jsonb),
    ('plus', 'chat_organization', 'true'::jsonb),
    ('plus', 'signal_bundle_types', 'true'::jsonb),
    ('plus', 'post_analytics', 'true'::jsonb),
    ('plus', 'shelf_collections', 'true'::jsonb),
    ('plus', 'bookmark_folders', 'true'::jsonb),
    ('plus', 'profile_themes', 'true'::jsonb),
    ('plus', 'banner_customization', 'true'::jsonb),
    ('plus', 'guild_customization', 'true'::jsonb),
    ('plus', 'private_paid_guilds', 'true'::jsonb),
    ('plus', 'subscriber_posts', 'true'::jsonb),
    ('plus', 'multiple_app_listings', 'true'::jsonb),
    ('plus', 'long_form_posts', 'true'::jsonb),
    ('plus', 'premium_badge', 'true'::jsonb),
    ('plus', 'early_access', 'true'::jsonb),
    ('plus', 'priority_support', 'true'::jsonb),
    ('plus', 'pinned_archived_rooms', 'true'::jsonb),
    ('plus', 'app_listing_analytics', 'true'::jsonb),
    ('plus', 'audience_analytics_export', 'true'::jsonb)
)
insert into public.plan_entitlements (plan_id, key, value)
select p.id, s.key, s.value
from seed s
join public.plans p on p.code = s.plan_code
on conflict (plan_id, key) do nothing;

-- 2) Subscriptions and invoices --------------------------------------------
create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  billing_interval text not null check (billing_interval in ('monthly', 'annual')),
  status text not null default 'active' check (status in ('active', 'past_due', 'canceled', 'expired')),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  grace_until timestamptz,
  pending_plan_id uuid references public.plans(id) on delete set null,
  pending_interval text check (pending_interval in ('monthly', 'annual')),
  provider text not null default 'paystack',
  provider_subscription_code text,
  provider_email text,
  provider_email_token_encrypted text,
  provider_plan_code text,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_user_subscriptions_status
  on public.user_subscriptions(status, current_period_end);

create sequence if not exists public.invoice_number_seq start 1000;

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('INV-' || to_char(now(), 'YYYYMM') || '-' || lpad(nextval('public.invoice_number_seq')::text, 6, '0')),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subscription_id uuid references public.user_subscriptions(id) on delete set null,
  plan_id uuid references public.plans(id) on delete set null,
  billing_interval text check (billing_interval in ('monthly', 'annual')),
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'USD',
  status text not null default 'open' check (status in ('open', 'paid', 'void', 'uncollectible')),
  period_start timestamptz,
  period_end timestamptz,
  due_at timestamptz,
  paid_at timestamptz,
  payment_id uuid references public.payments(id) on delete set null,
  provider_reference text,
  receipt_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invoices_user_created
  on public.invoices(user_id, created_at desc);
create index if not exists idx_invoices_status_due
  on public.invoices(status, due_at);

alter table public.payments
  add column if not exists subscription_id uuid references public.user_subscriptions(id) on delete set null;
alter table public.payments
  add column if not exists invoice_id uuid references public.invoices(id) on delete set null;

create index if not exists idx_payments_subscription
  on public.payments(subscription_id);

-- 3) Effective plan / entitlement helpers ----------------------------------
create or replace function public.effective_plan_id(p_user uuid)
returns uuid language sql stable security definer set search_path = public as $$
  with current_sub as (
    select s.plan_id
    from public.user_subscriptions s
    where s.user_id = p_user
      and (
        (s.status = 'active' and s.current_period_end > now())
        or (s.status = 'past_due' and coalesce(s.grace_until, s.current_period_end) > now())
      )
    limit 1
  )
  select coalesce(
    (select plan_id from current_sub),
    (select id from public.plans where code = 'basic')
  );
$$;

create or replace function public.user_has_entitlement(p_user uuid, p_key text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  v_value jsonb;
begin
  if p_user is null then
    return false;
  end if;
  select pe.value into v_value
  from public.plan_entitlements pe
  where pe.plan_id = public.effective_plan_id(p_user)
    and pe.key = p_key
  limit 1;
  if v_value is null then
    return false;
  end if;
  if jsonb_typeof(v_value) = 'boolean' then
    return (v_value #>> '{}')::boolean;
  end if;
  if jsonb_typeof(v_value) = 'number' then
    return (v_value #>> '{}')::numeric > 0;
  end if;
  return lower(coalesce(v_value #>> '{}', '')) in ('true', '1', 'yes', 'standard', 'advanced', 'high', 'ultra');
end;
$$;

revoke all on function public.effective_plan_id(uuid) from public, anon;
revoke all on function public.user_has_entitlement(uuid, text) from public, anon;
grant execute on function public.effective_plan_id(uuid) to authenticated, service_role;
grant execute on function public.user_has_entitlement(uuid, text) to authenticated, service_role;

-- 4) RLS --------------------------------------------------------------------
alter table public.plans enable row level security;
alter table public.plan_entitlements enable row level security;
alter table public.feature_flags enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.invoices enable row level security;

drop policy if exists "plans read" on public.plans;
create policy "plans read" on public.plans for select to authenticated using (true);
drop policy if exists "plan entitlements read" on public.plan_entitlements;
create policy "plan entitlements read" on public.plan_entitlements for select to authenticated using (true);
drop policy if exists "feature flags read" on public.feature_flags;
create policy "feature flags read" on public.feature_flags for select to authenticated using (true);
drop policy if exists "subscriptions self read" on public.user_subscriptions;
create policy "subscriptions self read" on public.user_subscriptions for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "invoices self read" on public.invoices;
create policy "invoices self read" on public.invoices for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.plans from anon, authenticated;
revoke all on public.plan_entitlements from anon, authenticated;
revoke all on public.feature_flags from anon, authenticated;
revoke all on public.user_subscriptions from anon, authenticated;
revoke all on public.invoices from anon, authenticated;
grant select on public.plans to authenticated;
grant select on public.plan_entitlements to authenticated;
grant select on public.feature_flags to authenticated;
grant select on public.user_subscriptions to authenticated;
grant select on public.invoices to authenticated;
grant all on public.plans to service_role;
grant all on public.plan_entitlements to service_role;
grant all on public.feature_flags to service_role;
grant all on public.user_subscriptions to service_role;
grant all on public.invoices to service_role;

-- Payments ledger is service-write; authenticated reads remain as before.
grant select on public.payments to authenticated;

notify pgrst, 'reload schema';
