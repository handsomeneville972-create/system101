-- Apps directory v3: real interactions, campaign ads, GitHub cache, new statuses.
-- Idempotent; safe to apply more than once.

alter table public.apps add column if not exists subcategory text;
alter table public.apps add column if not exists github_repo text;
alter table public.apps add column if not exists discount_code text;
alter table public.apps add column if not exists is_ai_native boolean not null default false;
alter table public.apps add column if not exists is_self_hosted boolean not null default false;
alter table public.apps add column if not exists is_coming_soon boolean not null default false;
alter table public.apps add column if not exists verified boolean not null default false;
alter table public.apps add column if not exists pricing_text text;
alter table public.apps add column if not exists paid_at timestamptz;
alter table public.apps add column if not exists approved_at timestamptz;
alter table public.apps add column if not exists removed_at timestamptz;
alter table public.apps add column if not exists github_cache jsonb;
alter table public.apps add column if not exists repo_forks integer;
alter table public.apps add column if not exists repo_open_issues integer;
alter table public.apps add column if not exists repo_license text;
alter table public.apps add column if not exists repo_default_branch text;
alter table public.apps add column if not exists repo_last_commit_at timestamptz;

-- Drop the legacy protection trigger and old status check while migrating.
drop trigger if exists protect_app_listing on public.apps;
alter table public.apps drop constraint if exists apps_status_check;

-- Migrate legacy status values to the three public/owner states.
update public.apps set status = 'unpaid' where status = 'draft';
update public.apps set removed_at = coalesce(removed_at, now()), status = 'unpaid' where status = 'removed';
update public.apps set status = 'approved' where status = 'published';

alter table public.apps alter column status set default 'unpaid';
alter table public.apps add constraint apps_status_check
  check (status in ('unpaid', 'live_under_review', 'approved'));

update public.apps
set pricing_text = coalesce(
  pricing_text,
  case pricing
    when 'free' then 'Free'
    when 'freemium' then 'Freemium'
    when 'paid' then 'Paid'
    when 'contact' then 'Contact'
    else null
  end
)
where pricing_text is null and pricing is not null;

update public.apps
set github_repo = coalesce(github_repo, substring(repo_url from 'github\.com/([^/?#]+/[^/?#]+)'))
where github_repo is null and repo_url ilike '%github.com/%';

-- RLS: public/authenticated reads see paid public listings; owners see their own.
drop policy if exists "apps read" on public.apps;
create policy "apps read" on public.apps for select
  using (
    removed_at is null
    and (
      status in ('approved', 'live_under_review')
      or auth.uid() = uploader_id
    )
  );

create index if not exists idx_apps_public_status on public.apps(status, removed_at, created_at desc);
create index if not exists idx_apps_github_repo on public.apps(github_repo) where github_repo is not null;

-- Likes and saves: real member signals only.
create table if not exists public.app_likes (
  app_id uuid not null references public.apps(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (app_id, user_id)
);
create index if not exists idx_app_likes_app on public.app_likes(app_id);
create index if not exists idx_app_likes_user on public.app_likes(user_id);
alter table public.app_likes enable row level security;
drop policy if exists "app likes read" on public.app_likes;
drop policy if exists "app likes self insert" on public.app_likes;
drop policy if exists "app likes self delete" on public.app_likes;
create policy "app likes read" on public.app_likes for select to authenticated using (true);
create policy "app likes self insert" on public.app_likes for insert to authenticated
  with check (auth.uid() = user_id);
create policy "app likes self delete" on public.app_likes for delete to authenticated
  using (auth.uid() = user_id);
revoke all on public.app_likes from anon;
grant select, insert, delete on public.app_likes to authenticated;

create table if not exists public.app_saves (
  app_id uuid not null references public.apps(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (app_id, user_id)
);
create index if not exists idx_app_saves_app on public.app_saves(app_id);
create index if not exists idx_app_saves_user on public.app_saves(user_id);
alter table public.app_saves enable row level security;
drop policy if exists "app saves read" on public.app_saves;
drop policy if exists "app saves self insert" on public.app_saves;
drop policy if exists "app saves self delete" on public.app_saves;
create policy "app saves read" on public.app_saves for select to authenticated using (true);
create policy "app saves self insert" on public.app_saves for insert to authenticated
  with check (auth.uid() = user_id);
create policy "app saves self delete" on public.app_saves for delete to authenticated
  using (auth.uid() = user_id);
revoke all on public.app_saves from anon;
grant select, insert, delete on public.app_saves to authenticated;

-- Sponsored campaign subscriptions.
create table if not exists public.app_ad_campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  tier text not null check (tier in ('silver', 'gold', 'platinum')),
  billing text not null check (billing in ('monthly', 'yearly')),
  price_kes_cents integer not null check (price_kes_cents > 0),
  brand_name text not null,
  pitch text not null,
  cta text not null default 'Learn more',
  destination_url text not null,
  placements text[] not null default array['in-list'],
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'active', 'paused', 'expired')),
  payment_reference text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_app_ad_campaigns_owner on public.app_ad_campaigns(owner_id, created_at desc);
create index if not exists idx_app_ad_campaigns_active on public.app_ad_campaigns(status, ends_at);
create index if not exists idx_app_ad_campaigns_type on public.app_ad_campaigns(tier)
  where status = 'active';
create table if not exists public.app_ad_events (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references public.app_ad_campaigns(id) on delete cascade,
  placement text not null default 'in-list',
  kind text not null check (kind in ('impression', 'click')),
  visitor_hash text not null,
  dedupe_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists idx_app_ad_events_campaign on public.app_ad_events(campaign_id, kind, created_at desc);
create index if not exists idx_app_ad_events_created on public.app_ad_events(created_at);

alter table public.app_ad_campaigns enable row level security;
alter table public.app_ad_events enable row level security;
drop policy if exists "app ad campaigns owner read" on public.app_ad_campaigns;
create policy "app ad campaigns owner read" on public.app_ad_campaigns
  for select to authenticated using (owner_id = auth.uid());
drop policy if exists "app ad events owner read" on public.app_ad_events;
create policy "app ad events owner read" on public.app_ad_events
  for select to authenticated using (
    exists (
      select 1 from public.app_ad_campaigns c
      where c.id = app_ad_events.campaign_id and c.owner_id = auth.uid()
    )
  );
revoke all on public.app_ad_campaigns from anon, authenticated;
revoke all on public.app_ad_events from anon, authenticated;
grant select on public.app_ad_campaigns to authenticated;
grant select on public.app_ad_events to authenticated;
grant all on public.app_ad_campaigns to service_role;
grant all on public.app_ad_events to service_role;
grant usage, select on sequence public.app_ad_events_id_seq to service_role;

-- Service-maintained updated_at for campaigns.
create or replace function public.touch_app_ad_campaigns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists app_ad_campaigns_touch on public.app_ad_campaigns;
create trigger app_ad_campaigns_touch
  before update on public.app_ad_campaigns
  for each row execute function public.touch_app_ad_campaigns();

-- Protect listing fields from client tampering and enforce new status flow.
create or replace function public.protect_app_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_path text;
begin
  if tg_op = 'INSERT' then
    if new.slug is null or new.slug = '' then
      new.slug := public.slugify_app_title(new.title);
    end if;
  else
    new.slug := old.slug;
  end if;

  if auth.role() is distinct from 'service_role' then
    if tg_op = 'INSERT' then
      new.uploader_id := auth.uid();
      new.status := 'unpaid';
      new.verified := false;
      new.paid_at := null;
      new.approved_at := null;
      new.removed_at := null;
      new.github_cache := null;
      new.repo_stars := null;
      new.repo_forks := null;
      new.repo_open_issues := null;
      new.repo_license := null;
      new.repo_language := null;
      new.repo_pushed_at := null;
      new.repo_last_commit_at := null;
      new.repo_synced_at := null;
    else
      new.uploader_id := old.uploader_id;
      new.status := old.status;
      new.verified := old.verified;
      new.paid_at := old.paid_at;
      new.approved_at := old.approved_at;
      new.removed_at := old.removed_at;
      new.github_cache := old.github_cache;
      new.repo_stars := old.repo_stars;
      new.repo_forks := old.repo_forks;
      new.repo_open_issues := old.repo_open_issues;
      new.repo_license := old.repo_license;
      new.repo_language := old.repo_language;
      new.repo_pushed_at := old.repo_pushed_at;
      new.repo_last_commit_at := old.repo_last_commit_at;
      new.repo_synced_at := old.repo_synced_at;
    end if;

    if new.icon_path is not null and new.uploader_id is not null
       and not starts_with(new.icon_path, new.uploader_id::text || '/') then
      raise exception 'invalid icon path';
    end if;
    if new.screenshot_paths is not null then
      foreach v_path in array new.screenshot_paths loop
        if new.uploader_id is not null
           and not starts_with(v_path, new.uploader_id::text || '/') then
          raise exception 'invalid screenshot path';
        end if;
      end loop;
    end if;
    if new.screenshot_paths is not null
       and (cardinality(new.screenshot_paths) < 1 or cardinality(new.screenshot_paths) > 3) then
      raise exception 'screenshots must be between 1 and 3';
    end if;
  end if;
  return new;
end;
$$;

-- Notify followers/owner when a listing becomes public.
create or replace function public.notify_app_published()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status not in ('approved', 'live_under_review') then return new; end if;
  if old.status in ('approved', 'live_under_review') then return new; end if;

  perform public.push_notification(
    new.uploader_id, null, 'app_published', null, 'app', new.id,
    '/apps/' || coalesce(new.slug, new.id::text), 'Listing live',
    new.title || ' is now live on Apps.',
    'app:' || new.id || ':published'
  );
  return new;
end;
$$;
revoke all on function public.notify_app_published() from public, anon, authenticated;

notify pgrst, 'reload schema';
