-- De`System schema (Supabase Postgres + RLS) — project geqyrbpdxlqhicoytgrq
-- Order: tables → helper functions → RLS → trigger → RPCs → indexes
-- Idempotent: safe to re-run in full.

-- =========================================================
-- 1) tables
-- =========================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text, avatar_url text, interest text, bio text,
  goals text,
  created_at timestamptz default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, name text not null, interest text not null,
  leader_id uuid references public.profiles(id) on delete set null,
  rules text, active boolean default false,
  created_at timestamptz default now()
);

-- 1b) profession -> interest rename + legacy value backfill (idempotent)
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'profession'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'interest'
  ) then
    alter table public.profiles rename column profession to interest;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'groups' and column_name = 'profession'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'groups' and column_name = 'interest'
  ) then
    alter table public.groups rename column profession to interest;
  end if;
end $$;

update public.profiles set interest = case interest
  when 'traders' then 'trading'
  when 'dropshippers' then 'business'
  when 'creators' then 'content'
  when 'startup-founders' then 'business'
  when 'founders' then 'business'
  when 'musicians' then 'music'
  when 'affiliates' then 'marketing'
  when 'engineers' then 'tech'
  when 'developers' then 'tech'
  else interest
end
where interest in (
  'traders','dropshippers','creators','startup-founders','founders',
  'musicians','affiliates','engineers','developers'
);

update public.groups set interest = case interest
  when 'traders' then 'trading'
  when 'dropshippers' then 'business'
  when 'creators' then 'content'
  when 'startup-founders' then 'business'
  when 'founders' then 'business'
  when 'musicians' then 'music'
  when 'affiliates' then 'marketing'
  when 'engineers' then 'tech'
  when 'developers' then 'tech'
  else interest
end
where interest in (
  'traders','dropshippers','creators','startup-founders','founders',
  'musicians','affiliates','engineers','developers'
);

drop index if exists public.idx_groups_profession;

notify pgrst, 'reload schema';

create table if not exists public.group_members (
  group_id uuid references public.groups(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  role text default 'member' check (role in ('leader','co-leader','member')),
  joined_at timestamptz default now(),
  primary key (group_id, user_id)
);

create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  reason text not null, status text default 'pending' check (status in ('pending','approved','denied')),
  decide_by timestamptz default (now() + interval '48 hours'),
  outcome_reason text,
  created_at timestamptz default now()
);

create table if not exists public.request_votes (
  request_id uuid references public.join_requests(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade,
  yes boolean not null,
  reason text,
  created_at timestamptz default now(),
  primary key (request_id, voter_id)
);

create table if not exists public.ebooks (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, author_bio text,
  price_cents int default 0 check (price_cents = 0 or price_cents >= 299),
  currency text default 'USD',
  file_path text, cover_path text, tags text[],
  status text default 'published' check (status in ('draft','published','removed')),
  subaccount_code text,
  uploader_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  ebook_id uuid references public.ebooks(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text, verified_purchase boolean default false,
  created_at timestamptz default now(),
  unique (ebook_id, user_id)
);

create table if not exists public.suggies (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  title text not null, description text, hashtags text[],
  status text default 'voting' check (status in ('draft','voting','published','rejected')),
  votes_yes int default 0, votes_no int default 0,
  outcome_reason text,
  decide_by timestamptz default (now() + interval '48 hours'),
  created_at timestamptz default now()
);

create table if not exists public.suggy_votes (
  suggy_id uuid references public.suggies(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade,
  up boolean not null,
  reason text,
  created_at timestamptz default now(),
  primary key (suggy_id, voter_id)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  ebook_id uuid references public.ebooks(id) on delete set null,
  buyer_id uuid references public.profiles(id) on delete set null,
  amount_cents int not null, currency text default 'USD',
  status text default 'pending' check (status in ('pending','success','failed')),
  created_at timestamptz default now()
);

create table if not exists public.payout_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  bank_code text, account_number text, account_name text,
  subaccount_code text unique,
  created_at timestamptz default now()
);

create table if not exists public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  email text,
  token text unique not null default replace(gen_random_uuid()::text, '-', ''),
  status text default 'invited' check (status in ('invited','accepted','expired')),
  expires_at timestamptz default (now() + interval '72 hours'),
  created_at timestamptz default now()
);

create table if not exists public.suggy_global_votes (
  suggy_id uuid references public.suggies(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade,
  up boolean not null,
  created_at timestamptz default now(),
  primary key (suggy_id, voter_id)
);

-- migrations for pre-existing databases
alter table public.profiles add column if not exists goals text;
alter table public.suggies add column if not exists outcome_reason text;
alter table public.join_requests add column if not exists decided_at timestamptz;
update public.join_requests set decided_at = created_at
  where status in ('approved','denied') and decided_at is null;

-- =========================================================
-- 2) helper functions (after tables so bodies validate)
-- =========================================================

create or replace function public.is_group_member(gid uuid, uid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.group_members m where m.group_id = gid and m.user_id = uid);
$$;

create or replace function public.is_group_leader(gid uuid, uid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.groups g where g.id = gid and g.leader_id = uid);
$$;

-- =========================================================
-- 3) RLS + policies
-- =========================================================

alter table public.profiles enable row level security;
drop policy if exists "profiles read" on public.profiles;
drop policy if exists "profiles self insert" on public.profiles;
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
create policy "profiles self insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles self update" on public.profiles for update using (auth.uid() = id);

alter table public.groups enable row level security;
drop policy if exists "groups read" on public.groups;
drop policy if exists "groups leader insert" on public.groups;
drop policy if exists "groups leader update" on public.groups;
create policy "groups read" on public.groups for select using (true);
create policy "groups leader insert" on public.groups for insert with check (auth.uid() = leader_id);
create policy "groups leader update" on public.groups for update using (auth.uid() = leader_id);

alter table public.group_members enable row level security;
drop policy if exists "members read" on public.group_members;
drop policy if exists "members leader insert" on public.group_members;
drop policy if exists "members leader delete" on public.group_members;
create policy "members read" on public.group_members for select using (true);
create policy "members leader insert" on public.group_members for insert
  with check (auth.uid() = user_id or public.is_group_leader(group_id, auth.uid()));
create policy "members leader delete" on public.group_members for delete
  using (public.is_group_leader(group_id, auth.uid()));

alter table public.join_requests enable row level security;
drop policy if exists "join read" on public.join_requests;
drop policy if exists "join applicant insert" on public.join_requests;
drop policy if exists "join member update" on public.join_requests;
create policy "join read" on public.join_requests for select
  using (auth.uid() = user_id or public.is_group_member(group_id, auth.uid()));
create policy "join applicant insert" on public.join_requests for insert
  with check (auth.uid() = user_id);
create policy "join member update" on public.join_requests for update
  using (public.is_group_member(group_id, auth.uid()));

alter table public.request_votes enable row level security;
drop policy if exists "votes read" on public.request_votes;
drop policy if exists "votes member insert" on public.request_votes;
drop policy if exists "votes member update" on public.request_votes;
create policy "votes read" on public.request_votes for select
  using (exists (select 1 from public.join_requests r where r.id = request_id
         and (r.user_id = auth.uid() or public.is_group_member(r.group_id, auth.uid()))));
create policy "votes member insert" on public.request_votes for insert
  with check (auth.uid() = voter_id
    and exists (select 1 from public.join_requests r where r.id = request_id and public.is_group_member(r.group_id, auth.uid())));
create policy "votes member update" on public.request_votes for update
  using (auth.uid() = voter_id) with check (auth.uid() = voter_id);

alter table public.ebooks enable row level security;
drop policy if exists "ebooks read" on public.ebooks;
drop policy if exists "ebooks uploader insert" on public.ebooks;
drop policy if exists "ebooks uploader update" on public.ebooks;
create policy "ebooks read" on public.ebooks for select using (status = 'published' or auth.uid() = uploader_id);
create policy "ebooks uploader insert" on public.ebooks for insert with check (auth.uid() = uploader_id);
create policy "ebooks uploader update" on public.ebooks for update using (auth.uid() = uploader_id);

alter table public.reviews enable row level security;
drop policy if exists "reviews read" on public.reviews;
drop policy if exists "reviews self insert" on public.reviews;
drop policy if exists "reviews self update" on public.reviews;
create policy "reviews read" on public.reviews for select using (true);
create policy "reviews self insert" on public.reviews for insert with check (auth.uid() = user_id);
create policy "reviews self update" on public.reviews for update using (auth.uid() = user_id);

alter table public.suggies enable row level security;
drop policy if exists "suggies read" on public.suggies;
drop policy if exists "suggies leader insert" on public.suggies;
drop policy if exists "suggies leader update" on public.suggies;
create policy "suggies read" on public.suggies for select
  using (status = 'published' or public.is_group_member(group_id, auth.uid()));
create policy "suggies leader insert" on public.suggies for insert
  with check (public.is_group_leader(group_id, auth.uid()));
create policy "suggies leader update" on public.suggies for update
  using (public.is_group_leader(group_id, auth.uid()));

alter table public.suggy_votes enable row level security;
drop policy if exists "suggy_votes read" on public.suggy_votes;
drop policy if exists "suggy_votes member insert" on public.suggy_votes;
drop policy if exists "suggy_votes member update" on public.suggy_votes;
create policy "suggy_votes read" on public.suggy_votes for select
  using (exists (select 1 from public.suggies s where s.id = suggy_id
         and (s.status = 'published' or public.is_group_member(s.group_id, auth.uid()))));
create policy "suggy_votes member insert" on public.suggy_votes for insert
  with check (auth.uid() = voter_id
    and exists (select 1 from public.suggies s where s.id = suggy_id and public.is_group_member(s.group_id, auth.uid())));
create policy "suggy_votes member update" on public.suggy_votes for update
  using (auth.uid() = voter_id) with check (auth.uid() = voter_id);

alter table public.payments enable row level security;
drop policy if exists "payments self read" on public.payments;
create policy "payments self read" on public.payments for select using (auth.uid() = buyer_id);

alter table public.payout_accounts enable row level security;
drop policy if exists "payout self" on public.payout_accounts;
create policy "payout self" on public.payout_accounts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.group_invites enable row level security;
drop policy if exists "invites leader read" on public.group_invites;
drop policy if exists "invites leader insert" on public.group_invites;
create policy "invites leader read" on public.group_invites for select
  using (public.is_group_leader(group_id, auth.uid()));
create policy "invites leader insert" on public.group_invites for insert
  with check (public.is_group_leader(group_id, auth.uid()));

alter table public.suggy_global_votes enable row level security;
drop policy if exists "global votes read" on public.suggy_global_votes;
drop policy if exists "global votes insert" on public.suggy_global_votes;
drop policy if exists "global votes update" on public.suggy_global_votes;
create policy "global votes read" on public.suggy_global_votes for select using (true);
create policy "global votes insert" on public.suggy_global_votes for insert
  with check (auth.uid() = voter_id
    and exists (select 1 from public.suggies s where s.id = suggy_id and s.status = 'published'));
create policy "global votes update" on public.suggy_global_votes for update
  using (auth.uid() = voter_id) with check (auth.uid() = voter_id);

-- =========================================================
-- 4) auto-create profile on signup
-- =========================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- 5) RPCs
-- =========================================================

-- atomic join-request settlement (80% supermajority, 48h, leader tie-break)
create or replace function public.settle_join_request(p_request uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.join_requests;
  v_members int;
  v_yes int;
  v_no int;
  v_leader_yes boolean := false;
  v_reason text;
  v_pass boolean;
begin
  select * into r from public.join_requests where id = p_request for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if r.status <> 'pending' then return jsonb_build_object('status', r.status); end if;

  select count(*) into v_members from public.group_members where group_id = r.group_id;
  select count(*) filter (where yes), count(*) filter (where not yes)
    into v_yes, v_no from public.request_votes where request_id = p_request;
  select coalesce(bool_or(vv.yes), false) into v_leader_yes
    from public.request_votes vv
    join public.groups g on g.id = r.group_id
    where vv.request_id = p_request and vv.voter_id = g.leader_id;
  select reason into v_reason from public.request_votes
    where request_id = p_request and not yes and reason is not null
    order by created_at desc limit 1;

  if (v_yes + v_no) = 0 then
    v_pass := false;
  elsif (v_yes + v_no) >= v_members then
    v_pass := (v_yes::numeric / greatest(v_members, 1)) >= 0.8
              or (v_yes = v_no and v_leader_yes);
  else
    v_pass := (v_yes::numeric / (v_yes + v_no)) >= 0.8;
  end if;

  if v_pass then
    insert into public.group_members(group_id, user_id, role)
      values (r.group_id, r.user_id, 'member') on conflict do nothing;
    update public.join_requests
      set status = 'approved', decided_at = now(), outcome_reason = null
      where id = p_request;
    return jsonb_build_object('status', 'approved');
  end if;

  if (v_yes + v_no) >= v_members or now() >= r.decide_by then
    update public.join_requests
      set status = 'denied', decided_at = now(),
          outcome_reason = coalesce(
            v_reason,
            case when now() >= r.decide_by
              then 'Vote window ended without approval.'
              else 'Not enough yes votes (80% required).'
            end
          )
      where id = p_request;
    return jsonb_build_object('status', 'denied');
  end if;

  return jsonb_build_object('status', 'pending', 'yes', v_yes, 'no', v_no);
end;
$$;

-- lazily settle requests whose 48h window has passed (no cron required)
create or replace function public.settle_due_join_requests(p_group uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_count int := 0;
begin
  if auth.uid() is null then return 0; end if;
  for r in
    select id from public.join_requests
    where group_id = p_group and status = 'pending' and decide_by <= now()
  loop
    perform public.settle_join_request(r.id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- atomic leadership transfer (leader -> any member)
create or replace function public.transfer_group_leadership(p_group uuid, p_new_leader uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.groups;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  select * into g from public.groups where id = p_group for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id <> uid then return jsonb_build_object('status', 'forbidden'); end if;
  if p_new_leader = uid then return jsonb_build_object('status', 'same'); end if;
  if not exists (
    select 1 from public.group_members
    where group_id = p_group and user_id = p_new_leader
  ) then return jsonb_build_object('status', 'not_member'); end if;

  update public.groups set leader_id = p_new_leader where id = p_group;
  update public.group_members set role = 'leader'
    where group_id = p_group and user_id = p_new_leader;
  update public.group_members set role = 'member'
    where group_id = p_group and user_id = uid;

  return jsonb_build_object('status', 'transferred');
end;
$$;

-- accept an invite link; activates group once 2 invites accepted
create or replace function public.accept_group_invite(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  inv public.group_invites;
  uid uuid := auth.uid();
  v_accepted int;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  select * into inv from public.group_invites where token = p_token for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if inv.status = 'accepted' then
    insert into public.group_members(group_id, user_id, role)
      values (inv.group_id, uid, 'member') on conflict do nothing;
    return jsonb_build_object('status', 'already');
  end if;
  if inv.expires_at is not null and now() > inv.expires_at then
    update public.group_invites set status = 'expired' where id = inv.id;
    return jsonb_build_object('status', 'expired');
  end if;

  update public.group_invites set status = 'accepted' where id = inv.id;
  insert into public.group_members(group_id, user_id, role)
    values (inv.group_id, uid, 'member') on conflict do nothing;

  select count(*) into v_accepted
    from public.group_invites where group_id = inv.group_id and status = 'accepted';
  if v_accepted >= 2 then
    update public.groups set active = true where id = inv.group_id;
  end if;

  return jsonb_build_object('status', 'accepted', 'active', v_accepted >= 2);
end;
$$;

-- public-safe invite preview by token
create or replace function public.join_invite_info(p_token text)
returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'group_name', g.name,
    'group_slug', g.slug,
    'status', i.status,
    'expired', (i.expires_at is not null and now() > i.expires_at)
  )
  from public.group_invites i
  join public.groups g on g.id = i.group_id
  where i.token = p_token;
$$;

-- atomic suggy settlement (80% of members, 48h, leader tie-break)
create or replace function public.settle_suggy(p_suggy uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.suggies;
  v_members int;
  v_up int;
  v_down int;
  v_leader_up boolean := false;
  v_pass boolean;
  v_reason text;
begin
  select * into s from public.suggies where id = p_suggy for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if s.status <> 'voting' then return jsonb_build_object('status', s.status); end if;

  select count(*) into v_members from public.group_members where group_id = s.group_id;
  select count(*) filter (where up), count(*) filter (where not up)
    into v_up, v_down from public.suggy_votes where suggy_id = p_suggy;
  select coalesce(bool_or(vv.up), false) into v_leader_up
    from public.suggy_votes vv
    join public.groups g on g.id = s.group_id
    where vv.suggy_id = p_suggy and vv.voter_id = g.leader_id;
  select reason into v_reason from public.suggy_votes
    where suggy_id = p_suggy and not up and reason is not null
    order by created_at desc limit 1;

  if (v_up + v_down) = 0 then
    v_pass := false;
  elsif (v_up + v_down) >= v_members then
    v_pass := (v_up::numeric / greatest(v_members, 1)) >= 0.8 or (v_up = v_down and v_leader_up);
  else
    v_pass := (v_up::numeric / (v_up + v_down)) >= 0.8;
  end if;

  update public.suggies set votes_yes = v_up, votes_no = v_down where id = p_suggy;

  if v_pass then
    update public.suggies set status = 'published', outcome_reason = null where id = p_suggy;
    return jsonb_build_object('status', 'published');
  end if;

  if (v_up + v_down) >= v_members or now() >= s.decide_by then
    update public.suggies set status = 'rejected', outcome_reason = v_reason where id = p_suggy;
    return jsonb_build_object('status', 'rejected');
  end if;

  return jsonb_build_object('status', 'voting', 'up', v_up, 'down', v_down);
end;
$$;

-- =========================================================
-- 6) indexes
-- =========================================================

create index if not exists idx_groups_interest on public.groups(interest);
create index if not exists idx_join_requests_group on public.join_requests(group_id, status);
create index if not exists idx_suggies_status on public.suggies(status);
create index if not exists idx_suggies_group_status on public.suggies(group_id, status);
create index if not exists idx_ebooks_status on public.ebooks(status);
create index if not exists idx_reviews_ebook on public.reviews(ebook_id);
create index if not exists idx_payments_buyer on public.payments(buyer_id);
create index if not exists idx_group_invites_group on public.group_invites(group_id, status);
create index if not exists idx_global_votes_suggy on public.suggy_global_votes(suggy_id, up);
create index if not exists idx_join_requests_user_group
  on public.join_requests(user_id, group_id, status, decided_at desc);

-- =========================================================
-- 7) P3 — Ebooku, settings, notify
-- =========================================================

create table if not exists public.notify_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  surface text not null check (surface in ('apps','decourse')),
  created_at timestamptz default now(),
  unique (email, surface)
);

alter table public.notify_requests enable row level security;

create index if not exists idx_ebooks_uploader on public.ebooks(uploader_id);
create index if not exists idx_notify_requests_surface on public.notify_requests(surface);

-- Storage: public image buckets are served via media.system101.network.
-- Private documents/chat keep using signed URLs. Uploads stay own-folder only.
insert into storage.buckets (id, name, public)
values ('ebook-files','ebook-files',false), ('ebook-covers','ebook-covers',true)
on conflict (id) do nothing;

drop policy if exists "ebook files upload own" on storage.objects;
create policy "ebook files upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('ebook-files','ebook-covers')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "ebook files delete own" on storage.objects;
create policy "ebook files delete own" on storage.objects for delete to authenticated
  using (
    bucket_id in ('ebook-files','ebook-covers')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- =========================================================
-- 8) Community core — avatars
-- =========================================================

insert into storage.buckets (id, name, public)
values ('avatars','avatars',true)
on conflict (id) do nothing;

drop policy if exists "avatars upload own" on storage.objects;
create policy "avatars upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars update own" on storage.objects;
create policy "avatars update own" on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars delete own" on storage.objects;
create policy "avatars delete own" on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- =========================================================
-- 9) De-Course — video links + PDF resources
-- =========================================================

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  level text not null default 'beginner'
    check (level in ('beginner','intermediate','advanced')),
  video_provider text not null check (video_provider in ('youtube','vimeo')),
  video_id text not null,
  video_hash text,
  video_url text not null,
  pdf_path text,
  tags text[],
  status text default 'published' check (status in ('published','removed')),
  creator_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

alter table public.courses enable row level security;
drop policy if exists "courses read" on public.courses;
drop policy if exists "courses creator insert" on public.courses;
drop policy if exists "courses creator update" on public.courses;
create policy "courses read" on public.courses for select
  using (status = 'published' or auth.uid() = creator_id);
create policy "courses creator insert" on public.courses for insert
  with check (auth.uid() = creator_id);
create policy "courses creator update" on public.courses for update
  using (auth.uid() = creator_id);

create index if not exists idx_courses_status on public.courses(status);
create index if not exists idx_courses_creator on public.courses(creator_id);

insert into storage.buckets (id, name, public)
values ('course-files','course-files',false)
on conflict (id) do nothing;

drop policy if exists "course files upload own" on storage.objects;
create policy "course files upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'course-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "course files update own" on storage.objects;
create policy "course files update own" on storage.objects for update to authenticated
  using (
    bucket_id = 'course-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "course files delete own" on storage.objects;
create policy "course files delete own" on storage.objects for delete to authenticated
  using (
    bucket_id = 'course-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- =========================================================
-- 10) Trust & membership integrity hardening
-- =========================================================

alter table public.group_invites add column if not exists accepted_by uuid
  references public.profiles(id) on delete set null;
alter table public.group_invites add column if not exists accepted_at timestamptz;

alter table public.ebooks drop constraint if exists ebooks_file_path_owner;
alter table public.ebooks add constraint ebooks_file_path_owner check (
  file_path is null or uploader_id is null
  or starts_with(file_path, uploader_id::text || '/')
);

alter table public.ebooks drop constraint if exists ebooks_cover_path_owner;
alter table public.ebooks add constraint ebooks_cover_path_owner check (
  cover_path is null or uploader_id is null
  or starts_with(cover_path, uploader_id::text || '/')
);

alter table public.courses drop constraint if exists courses_pdf_path_owner;
alter table public.courses add constraint courses_pdf_path_owner check (
  pdf_path is null or creator_id is null
  or starts_with(pdf_path, creator_id::text || '/')
);

alter table public.payments drop constraint if exists payments_status_check;
alter table public.payments add constraint payments_status_check
  check (status in ('pending','success','failed','refunded'));

-- column-level write limits: governance and payout fields are server-managed
revoke update on public.groups from anon, authenticated;
grant update (name, rules) on public.groups to authenticated;

revoke update on public.ebooks from anon, authenticated;
grant update (title, description, author_bio, price_cents, currency, tags, status)
  on public.ebooks to authenticated;

create or replace function public.protect_ebook_subaccount()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.role() is distinct from 'service_role' then
    if tg_op = 'INSERT' then
      new.subaccount_code := null;
    else
      new.subaccount_code := old.subaccount_code;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_ebook_subaccount on public.ebooks;
create trigger protect_ebook_subaccount
  before insert or update on public.ebooks
  for each row execute function public.protect_ebook_subaccount();

create or replace function public.set_review_verified()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.verified_purchase := exists (
    select 1
    from public.payments p
    join public.ebooks e on e.id = p.ebook_id
    where p.ebook_id = new.ebook_id
      and p.buyer_id = new.user_id
      and p.status = 'success'
      and e.uploader_id is distinct from new.user_id
  );
  return new;
end;
$$;

drop trigger if exists set_review_verified on public.reviews;
create trigger set_review_verified
  before insert or update on public.reviews
  for each row execute function public.set_review_verified();

create or replace function public.request_to_join(p_group uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.groups;
  v_reason text := btrim(coalesce(p_reason, ''));
  v_last public.join_requests;
  v_id uuid;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  if char_length(v_reason) < 50 then
    return jsonb_build_object('status', 'reason_too_short');
  end if;

  select * into g from public.groups where id = p_group;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if not g.active then return jsonb_build_object('status', 'group_not_active'); end if;
  if exists (
    select 1 from public.group_members where group_id = p_group and user_id = uid
  ) then return jsonb_build_object('status', 'already_member'); end if;
  if exists (
    select 1 from public.join_requests
    where group_id = p_group and user_id = uid and status = 'pending'
  ) then return jsonb_build_object('status', 'pending'); end if;

  select * into v_last from public.join_requests
    where group_id = p_group and user_id = uid and status = 'denied'
      and decided_at > now() - interval '7 days'
    order by decided_at desc limit 1;
  if found then
    return jsonb_build_object(
      'status', 'cooldown',
      'retry_at', v_last.decided_at + interval '7 days'
    );
  end if;

  begin
    insert into public.join_requests(group_id, user_id, reason)
      values (p_group, uid, v_reason)
      returning id into v_id;
  exception when unique_violation then
    return jsonb_build_object('status', 'pending');
  end;

  return jsonb_build_object('status', 'created', 'id', v_id);
end;
$$;

create or replace function public.cancel_join_request(p_request uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  delete from public.join_requests
    where id = p_request and user_id = uid and status = 'pending';
  if not found then return jsonb_build_object('status', 'not_cancellable'); end if;
  return jsonb_build_object('status', 'cancelled');
end;
$$;

create or replace function public.leave_group(p_group uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.groups;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  select * into g from public.groups where id = p_group for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id = uid then
    return jsonb_build_object('status', 'leader_transfer_required');
  end if;
  delete from public.group_members where group_id = p_group and user_id = uid;
  if not found then return jsonb_build_object('status', 'not_member'); end if;
  return jsonb_build_object('status', 'left', 'slug', g.slug);
end;
$$;

create or replace function public.settle_due_suggies(p_group uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_count int := 0;
begin
  if auth.uid() is null then return 0; end if;
  for r in
    select id from public.suggies
    where group_id = p_group and status = 'voting' and decide_by <= now()
  loop
    perform public.settle_suggy(r.id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- groups: leaders may only edit presentation fields (column grants above)
drop policy if exists "groups leader update" on public.groups;
create policy "groups leader update" on public.groups for update to authenticated
  using ((select auth.uid()) = leader_id)
  with check ((select auth.uid()) = leader_id);

-- membership is leader-managed; leaving is the only self-service write
drop policy if exists "members leader insert" on public.group_members;
drop policy if exists "members leader delete" on public.group_members;
create policy "members leader insert" on public.group_members for insert to authenticated
  with check (public.is_group_leader(group_id, (select auth.uid())));
create policy "members leader delete" on public.group_members for delete to authenticated
  using (public.is_group_leader(group_id, (select auth.uid())));

-- join requests only through request_to_join; voting only while pending
drop policy if exists "join applicant insert" on public.join_requests;
drop policy if exists "join member update" on public.join_requests;
drop policy if exists "join read" on public.join_requests;
create policy "join read" on public.join_requests for select to authenticated
  using (
    (select auth.uid()) = user_id
    or public.is_group_member(group_id, (select auth.uid()))
  );

drop policy if exists "votes member insert" on public.request_votes;
drop policy if exists "votes member update" on public.request_votes;
drop policy if exists "votes read" on public.request_votes;
create policy "votes read" on public.request_votes for select to authenticated
  using (
    exists (
      select 1 from public.join_requests r
      where r.id = request_id
        and (r.user_id = (select auth.uid())
          or public.is_group_member(r.group_id, (select auth.uid())))
    )
  );
create policy "votes member insert" on public.request_votes for insert to authenticated
  with check (
    (select auth.uid()) = voter_id
    and exists (
      select 1 from public.join_requests r
      where r.id = request_id
        and r.status = 'pending'
        and public.is_group_member(r.group_id, (select auth.uid()))
    )
  );
create policy "votes member update" on public.request_votes for update to authenticated
  using (
    (select auth.uid()) = voter_id
    and exists (
      select 1 from public.join_requests r
      where r.id = request_id and r.status = 'pending'
    )
  )
  with check (
    (select auth.uid()) = voter_id
    and exists (
      select 1 from public.join_requests r
      where r.id = request_id and r.status = 'pending'
    )
  );

create unique index if not exists uq_join_requests_pending
  on public.join_requests(group_id, user_id) where status = 'pending';
create index if not exists idx_group_members_user
  on public.group_members(user_id, group_id);

-- invites: single use, leader can regenerate/revoke
drop policy if exists "invites leader insert" on public.group_invites;
drop policy if exists "invites leader read" on public.group_invites;
drop policy if exists "invites leader update" on public.group_invites;
drop policy if exists "invites leader delete" on public.group_invites;
create policy "invites leader read" on public.group_invites for select to authenticated
  using (public.is_group_leader(group_id, (select auth.uid())));
create policy "invites leader insert" on public.group_invites for insert to authenticated
  with check (public.is_group_leader(group_id, (select auth.uid())));
create policy "invites leader update" on public.group_invites for update to authenticated
  using (public.is_group_leader(group_id, (select auth.uid())))
  with check (public.is_group_leader(group_id, (select auth.uid())));
create policy "invites leader delete" on public.group_invites for delete to authenticated
  using (public.is_group_leader(group_id, (select auth.uid())));

-- ebooks: owners cannot redirect payout splits or point at foreign files
drop policy if exists "ebooks uploader insert" on public.ebooks;
drop policy if exists "ebooks uploader update" on public.ebooks;
create policy "ebooks uploader insert" on public.ebooks for insert to authenticated
  with check ((select auth.uid()) = uploader_id);
create policy "ebooks uploader update" on public.ebooks for update to authenticated
  using ((select auth.uid()) = uploader_id)
  with check ((select auth.uid()) = uploader_id);

-- reviews: authorship + purchase verification are server-computed
drop policy if exists "reviews read" on public.reviews;
drop policy if exists "reviews self insert" on public.reviews;
drop policy if exists "reviews self update" on public.reviews;
create policy "reviews read" on public.reviews for select
  using (
    exists (
      select 1 from public.ebooks e
      where e.id = ebook_id
        and (e.status = 'published' or e.uploader_id = (select auth.uid()))
    )
    or user_id = (select auth.uid())
  );
create policy "reviews self insert" on public.reviews for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.ebooks e
      where e.id = ebook_id and e.status = 'published'
    )
  );
create policy "reviews self update" on public.reviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- one review per reader per book; authors may delete their own review
drop policy if exists "reviews self delete" on public.reviews;
create policy "reviews self delete" on public.reviews for delete to authenticated
  using ((select auth.uid()) = user_id);
grant delete on public.reviews to authenticated;

-- signals and votes are immutable after creation; outcomes via settle_suggy
drop policy if exists "suggies leader insert" on public.suggies;
drop policy if exists "suggies leader update" on public.suggies;
create policy "suggies leader insert" on public.suggies for insert to authenticated
  with check (
    public.is_group_leader(group_id, (select auth.uid()))
    and status = 'voting'
    and votes_yes = 0
    and votes_no = 0
  );

drop policy if exists "suggy_votes member insert" on public.suggy_votes;
drop policy if exists "suggy_votes member update" on public.suggy_votes;
create policy "suggy_votes member insert" on public.suggy_votes for insert to authenticated
  with check (
    (select auth.uid()) = voter_id
    and exists (
      select 1 from public.suggies s
      where s.id = suggy_id
        and s.status = 'voting'
        and public.is_group_member(s.group_id, (select auth.uid()))
    )
  );
create policy "suggy_votes member update" on public.suggy_votes for update to authenticated
  using (
    (select auth.uid()) = voter_id
    and exists (select 1 from public.suggies s where s.id = suggy_id and s.status = 'voting')
  )
  with check (
    (select auth.uid()) = voter_id
    and exists (select 1 from public.suggies s where s.id = suggy_id and s.status = 'voting')
  );

-- payments: buyer or seller may read; one success per buyer/book
drop policy if exists "payments self read" on public.payments;
create policy "payments self read" on public.payments for select to authenticated
  using (
    (select auth.uid()) = buyer_id
    or exists (
      select 1 from public.ebooks e
      where e.id = ebook_id and e.uploader_id = (select auth.uid())
    )
  );
create unique index if not exists uq_payments_success_book_buyer
  on public.payments(ebook_id, buyer_id) where status = 'success';
create index if not exists idx_payments_ebook on public.payments(ebook_id, status);

-- bucket limits + content immutability after upload
update storage.buckets
  set file_size_limit = 20971520,
      allowed_mime_types = array['application/pdf','application/epub+zip']
  where id in ('ebook-files','course-files');

update storage.buckets
  set file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg','image/png','image/webp']
  where id = 'ebook-covers';

-- Avatars bucket also stores profile banners (UI/action cap 5 MB; avatars
-- remain capped at 2 MB by the app).
update storage.buckets
  set file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg','image/png','image/webp']
  where id = 'avatars';

drop policy if exists "ebook files delete own" on storage.objects;
drop policy if exists "ebook covers delete own" on storage.objects;
create policy "ebook covers delete own" on storage.objects for delete to authenticated
  using (
    bucket_id = 'ebook-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "course files delete own" on storage.objects;

-- =========================================================
-- 11) hardened settlement (all-voted early, 80% of cast at deadline)
-- =========================================================

create or replace function public.settle_join_request(p_request uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.join_requests;
  v_members int;
  v_yes int;
  v_no int;
  v_leader_yes boolean := false;
  v_reason text;
  v_all_voted boolean;
  v_pass boolean;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'auth_required'); end if;
  select * into r from public.join_requests where id = p_request for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if r.status <> 'pending' then return jsonb_build_object('status', r.status); end if;

  select count(*) into v_members from public.group_members where group_id = r.group_id;
  select count(*) filter (where yes), count(*) filter (where not yes)
    into v_yes, v_no from public.request_votes where request_id = p_request;
  select coalesce(bool_or(vv.yes), false) into v_leader_yes
    from public.request_votes vv
    join public.groups g on g.id = r.group_id
    where vv.request_id = p_request and vv.voter_id = g.leader_id;
  select reason into v_reason from public.request_votes
    where request_id = p_request and not yes and reason is not null
    order by created_at desc limit 1;

  v_all_voted := v_members > 0 and (v_yes + v_no) >= v_members;

  if (v_yes + v_no) = 0 then
    v_pass := false;
  elsif v_all_voted then
    v_pass := (v_yes::numeric / greatest(v_members, 1)) >= 0.8
              or (v_yes = v_no and v_leader_yes);
  elsif now() >= r.decide_by then
    v_pass := (v_yes::numeric / (v_yes + v_no)) >= 0.8;
  else
    v_pass := false;
  end if;

  if v_pass then
    insert into public.group_members(group_id, user_id, role)
      values (r.group_id, r.user_id, 'member') on conflict do nothing;
    update public.join_requests
      set status = 'approved', decided_at = now(), outcome_reason = v_reason
      where id = p_request;
    return jsonb_build_object('status', 'approved');
  end if;

  if v_all_voted or now() >= r.decide_by then
    update public.join_requests
      set status = 'denied', decided_at = now(),
          outcome_reason = coalesce(
            v_reason,
            case when now() >= r.decide_by
              then 'Vote window ended without approval.'
              else 'Not enough yes votes (80% required).'
            end
          )
      where id = p_request;
    return jsonb_build_object('status', 'denied');
  end if;

  return jsonb_build_object('status', 'pending', 'yes', v_yes, 'no', v_no);
end;
$$;

create or replace function public.settle_suggy(p_suggy uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.suggies;
  v_members int;
  v_up int;
  v_down int;
  v_leader_up boolean := false;
  v_reason text;
  v_all_voted boolean;
  v_pass boolean;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'auth_required'); end if;
  select * into s from public.suggies where id = p_suggy for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if s.status <> 'voting' then return jsonb_build_object('status', s.status); end if;

  select count(*) into v_members from public.group_members where group_id = s.group_id;
  select count(*) filter (where up), count(*) filter (where not up)
    into v_up, v_down from public.suggy_votes where suggy_id = p_suggy;
  select coalesce(bool_or(vv.up), false) into v_leader_up
    from public.suggy_votes vv
    join public.groups g on g.id = s.group_id
    where vv.suggy_id = p_suggy and vv.voter_id = g.leader_id;
  select reason into v_reason from public.suggy_votes
    where suggy_id = p_suggy and not up and reason is not null
    order by created_at desc limit 1;

  v_all_voted := v_members > 0 and (v_up + v_down) >= v_members;

  if (v_up + v_down) = 0 then
    v_pass := false;
  elsif v_all_voted then
    v_pass := (v_up::numeric / greatest(v_members, 1)) >= 0.8
              or (v_up = v_down and v_leader_up);
  elsif now() >= s.decide_by then
    v_pass := (v_up::numeric / (v_up + v_down)) >= 0.8;
  else
    v_pass := false;
  end if;

  update public.suggies set votes_yes = v_up, votes_no = v_down where id = p_suggy;

  if v_pass then
    update public.suggies
      set status = 'published', outcome_reason = v_reason
      where id = p_suggy;
    return jsonb_build_object('status', 'published');
  end if;

  if v_all_voted or now() >= s.decide_by then
    update public.suggies
      set status = 'rejected',
          outcome_reason = coalesce(v_reason, 'Not enough yes votes (80% required).')
      where id = p_suggy;
    return jsonb_build_object('status', 'rejected');
  end if;

  return jsonb_build_object('status', 'voting', 'up', v_up, 'down', v_down);
end;
$$;

-- invites are single use and can only activate through two distinct members
create or replace function public.accept_group_invite(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  inv public.group_invites;
  uid uuid := auth.uid();
  g public.groups;
  v_members int;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  select * into inv from public.group_invites where token = p_token for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if inv.status <> 'invited' then
    return jsonb_build_object('status', case when inv.status = 'accepted' then 'already' else 'expired' end);
  end if;
  if inv.expires_at is not null and now() > inv.expires_at then
    update public.group_invites set status = 'expired' where id = inv.id;
    return jsonb_build_object('status', 'expired');
  end if;

  select * into g from public.groups where id = inv.group_id for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id = uid then
    return jsonb_build_object('status', 'leader_cannot_accept');
  end if;
  if g.active then return jsonb_build_object('status', 'group_active'); end if;
  if exists (
    select 1 from public.group_members where group_id = g.id and user_id = uid
  ) then return jsonb_build_object('status', 'already_member'); end if;

  update public.group_invites
    set status = 'accepted', accepted_by = uid, accepted_at = now()
    where id = inv.id;
  insert into public.group_members(group_id, user_id, role)
    values (g.id, uid, 'member') on conflict do nothing;

  select count(*) into v_members
    from public.group_members
    where group_id = g.id and user_id <> g.leader_id;
  if v_members >= 2 then
    update public.groups set active = true where id = g.id;
  end if;

  return jsonb_build_object('status', 'accepted', 'active', v_members >= 2);
end;
$$;

-- =========================================================
-- 11) Apps — community directory (developer-paid listing)
-- =========================================================

create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  tagline text,
  description text,
  developer_bio text,
  icon_path text,
  screenshot_paths text[],
  repo_url text,
  license text,
  category text,
  tags text[],
  alternative_to text,
  website_url text,
  contact_email text,
  status text default 'draft' check (status in ('draft','published','removed')),
  uploader_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

alter table public.apps enable row level security;
drop policy if exists "apps read" on public.apps;
drop policy if exists "apps uploader insert" on public.apps;
drop policy if exists "apps uploader update" on public.apps;
create policy "apps read" on public.apps for select
  using (status = 'published' or auth.uid() = uploader_id);
create policy "apps uploader insert" on public.apps for insert
  with check (auth.uid() = uploader_id);
create policy "apps uploader update" on public.apps for update
  using (auth.uid() = uploader_id);

create index if not exists idx_apps_status on public.apps(status);
create index if not exists idx_apps_uploader on public.apps(uploader_id);

insert into storage.buckets (id, name, public)
values ('app-icons','app-icons',true), ('app-screenshots','app-screenshots',true)
on conflict (id) do nothing;

drop policy if exists "app icons upload own" on storage.objects;
create policy "app icons upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'app-icons'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "app icons delete own" on storage.objects;
create policy "app icons delete own" on storage.objects for delete to authenticated
  using (
    bucket_id = 'app-icons'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "app screenshots upload own" on storage.objects;
create policy "app screenshots upload own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'app-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "app screenshots delete own" on storage.objects;
create policy "app screenshots delete own" on storage.objects for delete to authenticated
  using (
    bucket_id = 'app-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

alter table public.payments add column if not exists app_id uuid
  references public.apps(id) on delete set null;

create index if not exists idx_payments_app on public.payments(app_id);

-- listings are born as drafts; only service role (Paystack webhook) may publish
create or replace function public.protect_app_listing()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_path text;
begin
  if auth.role() is distinct from 'service_role' then
    if tg_op = 'INSERT' then
      new.uploader_id := auth.uid();
      new.status := 'draft';
    else
      new.uploader_id := old.uploader_id;
      if new.status is distinct from old.status then
        if new.status = 'removed' then
          null;
        else
          new.status := old.status;
        end if;
      end if;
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
  end if;
  return new;
end;
$$;

drop trigger if exists protect_app_listing on public.apps;
create trigger protect_app_listing
  before insert or update on public.apps
  for each row execute function public.protect_app_listing();

-- =========================================================
-- 12) App analytics — aggregate listing events
-- =========================================================

create table if not exists public.app_events (
  id bigint generated always as identity primary key,
  app_id uuid not null references public.apps(id) on delete cascade,
  kind text not null check (kind in ('view','click')),
  target text check (target in ('website','repo')),
  source text not null default 'direct'
    check (source in ('directory','profile','external','direct')),
  visitor_hash text not null,
  dedupe_key text not null unique,
  country text,
  device text check (device in ('desktop','mobile','tablet','bot','unknown')),
  is_bot boolean not null default false,
  referrer_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

alter table public.app_events enable row level security;

drop policy if exists "app events owner read" on public.app_events;
create policy "app events owner read" on public.app_events for select to authenticated
  using (
    exists (
      select 1 from public.apps a
      where a.id = app_events.app_id and a.uploader_id = auth.uid()
    )
  );

create index if not exists idx_app_events_app_kind_time
  on public.app_events(app_id, kind, created_at desc);
create index if not exists idx_app_events_time
  on public.app_events(created_at);

-- raw events are kept for 180 days; callable by the service role only
create or replace function public.purge_app_events()
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_deleted integer;
begin
  delete from public.app_events
    where created_at < now() - interval '180 days';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.purge_app_events() from public;
revoke execute on function public.purge_app_events() from anon, authenticated;
grant execute on function public.purge_app_events() to service_role;

-- aggregate dashboard data for the signed-in listing owner
create or replace function public.app_analytics(p_app uuid default null, p_days integer default 30)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_days integer;
  v_from timestamptz;
  v_prev_from timestamptz;
  v_result jsonb;
begin
  if v_uid is null then return null; end if;

  v_days := greatest(1, least(coalesce(p_days, 30), 3650));
  v_from := date_trunc('day', now()) - ((v_days - 1) || ' days')::interval;
  v_prev_from := v_from - (v_days || ' days')::interval;

  if p_app is not null and not exists (
    select 1 from public.apps where id = p_app and uploader_id = v_uid
  ) then
    return null;
  end if;

  select jsonb_build_object(
    'range', jsonb_build_object(
      'days', v_days,
      'from', v_from,
      'to', now()
    ),
    'totals', (
      select jsonb_build_object(
        'views', count(*) filter (where e.kind = 'view'),
        'clicks', count(*) filter (where e.kind = 'click'),
        'uniques', count(distinct e.visitor_hash)
      )
      from public.app_events e
      join public.apps a on a.id = e.app_id
      where a.uploader_id = v_uid
        and (p_app is null or e.app_id = p_app)
        and e.created_at >= v_from
        and not e.is_bot
    ),
    'previous', (
      select jsonb_build_object(
        'views', count(*) filter (where e.kind = 'view'),
        'clicks', count(*) filter (where e.kind = 'click'),
        'uniques', count(distinct e.visitor_hash)
      )
      from public.app_events e
      join public.apps a on a.id = e.app_id
      where a.uploader_id = v_uid
        and (p_app is null or e.app_id = p_app)
        and e.created_at >= v_prev_from
        and e.created_at < v_from
        and not e.is_bot
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', to_char(d.day, 'YYYY-MM-DD'),
        'views', coalesce(s.views, 0),
        'clicks', coalesce(s.clicks, 0),
        'uniques', coalesce(s.uniques, 0)
      ) order by d.day)
      from generate_series(v_from, date_trunc('day', now()), interval '1 day') as d(day)
      left join (
        select
          date_trunc('day', e.created_at) as day,
          count(*) filter (where e.kind = 'view') as views,
          count(*) filter (where e.kind = 'click') as clicks,
          count(distinct e.visitor_hash) as uniques
        from public.app_events e
        join public.apps a on a.id = e.app_id
        where a.uploader_id = v_uid
          and (p_app is null or e.app_id = p_app)
          and e.created_at >= v_from
          and not e.is_bot
        group by 1
      ) s on s.day = d.day
    ), '[]'::jsonb),
    'apps', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id,
        'title', a.title,
        'status', a.status,
        'icon_path', a.icon_path,
        'created_at', a.created_at,
        'views', coalesce(s.views, 0),
        'clicks', coalesce(s.clicks, 0),
        'uniques', coalesce(s.uniques, 0),
        'last_click_at', s.last_click_at
      ) order by coalesce(s.clicks, 0) desc, a.created_at desc)
      from public.apps a
      left join (
        select
          e.app_id,
          count(*) filter (where e.kind = 'view') as views,
          count(*) filter (where e.kind = 'click') as clicks,
          count(distinct e.visitor_hash) as uniques,
          max(e.created_at) filter (where e.kind = 'click') as last_click_at
        from public.app_events e
        where e.created_at >= v_from and not e.is_bot
        group by e.app_id
      ) s on s.app_id = a.id
      where a.uploader_id = v_uid
        and (p_app is null or a.id = p_app)
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object(
        'source', x.source,
        'views', x.views,
        'clicks', x.clicks
      ) order by x.views + x.clicks desc)
      from (
        select
          e.source,
          count(*) filter (where e.kind = 'view') as views,
          count(*) filter (where e.kind = 'click') as clicks
        from public.app_events e
        join public.apps a on a.id = e.app_id
        where a.uploader_id = v_uid
          and (p_app is null or e.app_id = p_app)
          and e.created_at >= v_from
          and not e.is_bot
        group by e.source
      ) x
    ), '[]'::jsonb),
    'referrers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'host', x.host,
        'views', x.views,
        'clicks', x.clicks
      ) order by x.total desc)
      from (
        select
          e.referrer_host as host,
          count(*) filter (where e.kind = 'view') as views,
          count(*) filter (where e.kind = 'click') as clicks,
          count(*) as total
        from public.app_events e
        join public.apps a on a.id = e.app_id
        where a.uploader_id = v_uid
          and (p_app is null or e.app_id = p_app)
          and e.created_at >= v_from
          and not e.is_bot
          and e.source = 'external'
          and e.referrer_host is not null
        group by e.referrer_host
        order by total desc
        limit 8
      ) x
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'country', x.country,
        'views', x.views,
        'clicks', x.clicks
      ) order by x.views + x.clicks desc)
      from (
        select
          e.country,
          count(*) filter (where e.kind = 'view') as views,
          count(*) filter (where e.kind = 'click') as clicks
        from public.app_events e
        join public.apps a on a.id = e.app_id
        where a.uploader_id = v_uid
          and (p_app is null or e.app_id = p_app)
          and e.created_at >= v_from
          and not e.is_bot
          and e.country is not null
        group by e.country
        order by count(*) desc
        limit 8
      ) x
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(jsonb_build_object(
        'device', x.device,
        'views', x.views,
        'clicks', x.clicks
      ) order by x.views + x.clicks desc)
      from (
        select
          e.device,
          count(*) filter (where e.kind = 'view') as views,
          count(*) filter (where e.kind = 'click') as clicks
        from public.app_events e
        join public.apps a on a.id = e.app_id
        where a.uploader_id = v_uid
          and (p_app is null or e.app_id = p_app)
          and e.created_at >= v_from
          and not e.is_bot
          and e.device is not null
        group by e.device
      ) x
    ), '[]'::jsonb),
    'campaigns', coalesce((
      select jsonb_agg(jsonb_build_object(
        'source', x.utm_source,
        'medium', x.utm_medium,
        'campaign', x.utm_campaign,
        'views', x.views,
        'clicks', x.clicks
      ) order by x.views + x.clicks desc)
      from (
        select
          e.utm_source,
          e.utm_medium,
          e.utm_campaign,
          count(*) filter (where e.kind = 'view') as views,
          count(*) filter (where e.kind = 'click') as clicks
        from public.app_events e
        join public.apps a on a.id = e.app_id
        where a.uploader_id = v_uid
          and (p_app is null or e.app_id = p_app)
          and e.created_at >= v_from
          and not e.is_bot
          and e.utm_source is not null
        group by e.utm_source, e.utm_medium, e.utm_campaign
        order by count(*) desc
        limit 8
      ) x
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

-- =========================================================
-- 13) Notifications — in-app activity inbox
-- =========================================================

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null,
  group_id uuid references public.groups(id) on delete cascade,
  entity_type text,
  entity_id uuid,
  href text not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  dedupe_key text,
  unique (recipient_id, dedupe_key)
);

create index if not exists idx_notifications_recipient_created
  on public.notifications(recipient_id, created_at desc);
create index if not exists idx_notifications_unread
  on public.notifications(recipient_id) where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists "notifications read own" on public.notifications;
create policy "notifications read own" on public.notifications for select to authenticated
  using ((select auth.uid()) = recipient_id);

drop policy if exists "notifications update own" on public.notifications;
create policy "notifications update own" on public.notifications for update to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

revoke all on public.notifications from anon;
revoke insert, delete, update on public.notifications from authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- best-effort insert: a notification must never block the action that caused it
create or replace function public.push_notification(
  p_recipient uuid,
  p_actor uuid,
  p_kind text,
  p_group uuid,
  p_entity_type text,
  p_entity_id uuid,
  p_href text,
  p_title text,
  p_body text,
  p_dedupe text
)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_recipient is null or p_recipient = p_actor then return; end if;
  if p_href is null or p_href not like '/%' then return; end if;

  insert into public.notifications (
    recipient_id, actor_id, kind, group_id, entity_type, entity_id,
    href, title, body, dedupe_key
  ) values (
    p_recipient, p_actor, p_kind, p_group, p_entity_type, p_entity_id,
    p_href, left(coalesce(p_title, 'Update'), 160), left(nullif(p_body, ''), 500), p_dedupe
  )
  on conflict (recipient_id, dedupe_key) do nothing;
exception when others then
  raise warning 'push_notification failed: %', sqlerrm;
end;
$$;

revoke all on function public.push_notification(uuid, uuid, text, uuid, text, uuid, text, text, text, text)
  from public, anon, authenticated;

create or replace function public.purge_my_notifications()
returns int language plpgsql security definer set search_path = public as $$
declare
  v_count int;
begin
  if auth.uid() is null then return 0; end if;
  delete from public.notifications
    where recipient_id = auth.uid()
      and read_at is not null
      and created_at < now() - interval '180 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.purge_my_notifications() from public, anon;
grant execute on function public.purge_my_notifications() to authenticated;

create or replace function public.notify_join_request_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  v_name text;
  r record;
begin
  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;

  select coalesce(nullif(display_name, ''), 'Someone') into v_name
    from public.profiles where id = new.user_id;

  for r in select user_id from public.group_members where group_id = new.group_id loop
    perform public.push_notification(
      r.user_id, new.user_id, 'join_request', new.group_id, 'join_request', new.id,
      '/groups/' || g.slug, 'New join request',
      v_name || ' wants to join ' || g.name || '.',
      'join_request:' || new.id || ':created'
    );
  end loop;
  return new;
end;
$$;

drop trigger if exists notify_join_request_created on public.join_requests;
create trigger notify_join_request_created after insert on public.join_requests
  for each row execute function public.notify_join_request_created();

revoke all on function public.notify_join_request_created() from public, anon, authenticated;

create or replace function public.notify_join_request_settled()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
begin
  if new.status not in ('approved', 'denied') or old.status = new.status then
    return new;
  end if;

  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;

  perform public.push_notification(
    new.user_id, null,
    case when new.status = 'approved' then 'join_approved' else 'join_denied' end,
    new.group_id, 'join_request', new.id, '/groups/' || g.slug,
    case when new.status = 'approved' then 'You are in' else 'Request not approved' end,
    case when new.status = 'approved'
      then g.name || ' approved your request.'
      else g.name || ': ' || coalesce(new.outcome_reason, 'Not enough yes votes.')
    end,
    'join_request:' || new.id || ':' || new.status
  );
  return new;
end;
$$;

drop trigger if exists notify_join_request_settled on public.join_requests;
create trigger notify_join_request_settled after update of status on public.join_requests
  for each row execute function public.notify_join_request_settled();

revoke all on function public.notify_join_request_settled() from public, anon, authenticated;

create or replace function public.notify_suggy_open()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  r record;
begin
  if new.status <> 'voting' then return new; end if;

  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;

  for r in
    select user_id from public.group_members
    where group_id = new.group_id and user_id <> g.leader_id
  loop
    perform public.push_notification(
      r.user_id, g.leader_id, 'suggy_open', new.group_id, 'suggy', new.id,
      '/groups/' || g.slug, 'New signal to vote',
      new.title || ' is open for a vote.',
      'suggy:' || new.id || ':open'
    );
  end loop;
  return new;
end;
$$;

drop trigger if exists notify_suggy_open on public.suggies;
create trigger notify_suggy_open after insert on public.suggies
  for each row execute function public.notify_suggy_open();

revoke all on function public.notify_suggy_open() from public, anon, authenticated;

create or replace function public.notify_suggy_settled()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  v_href text;
  r record;
begin
  if new.status not in ('published', 'rejected') or old.status = new.status then
    return new;
  end if;

  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;

  v_href := case when new.status = 'published' then '/suggy' else '/groups/' || g.slug end;

  for r in
    select distinct u.user_id
    from (
      select g.leader_id as user_id
      union
      select voter_id as user_id from public.suggy_votes where suggy_id = new.id
    ) u
    where u.user_id is not null
  loop
    perform public.push_notification(
      r.user_id, null,
      case when new.status = 'published' then 'suggy_published' else 'suggy_rejected' end,
      new.group_id, 'suggy', new.id, v_href,
      case when new.status = 'published' then 'Signal passed' else 'Signal rejected' end,
      case when new.status = 'published'
        then new.title || ' is now on Signals.'
        else new.title || ' did not reach 80%.'
      end,
      'suggy:' || new.id || ':' || new.status
    );
  end loop;
  return new;
end;
$$;

drop trigger if exists notify_suggy_settled on public.suggies;
create trigger notify_suggy_settled after update of status on public.suggies
  for each row execute function public.notify_suggy_settled();

revoke all on function public.notify_suggy_settled() from public, anon, authenticated;

create or replace function public.notify_member_joined()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  v_name text;
begin
  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;
  if g.leader_id is null or g.leader_id = new.user_id then return new; end if;

  select coalesce(nullif(display_name, ''), 'Someone') into v_name
    from public.profiles where id = new.user_id;

  perform public.push_notification(
    g.leader_id, auth.uid(), 'member_joined', new.group_id, 'group_member', new.user_id,
    '/groups/' || g.slug, 'New member',
    v_name || ' joined ' || g.name || '.',
    'group:' || new.group_id || ':member:' || new.user_id || ':joined:' || to_char(new.joined_at, 'YYYYMMDDHH24MISS')
  );
  return new;
end;
$$;

drop trigger if exists notify_member_joined on public.group_members;
create trigger notify_member_joined after insert on public.group_members
  for each row execute function public.notify_member_joined();

revoke all on function public.notify_member_joined() from public, anon, authenticated;

create or replace function public.notify_leader_transferred()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.leader_id is null or new.leader_id = old.leader_id then return new; end if;

  perform public.push_notification(
    new.leader_id, old.leader_id, 'leadership_transferred', new.id, 'group', new.id,
    '/groups/' || new.slug, 'You are now leader',
    'You now lead ' || new.name || '.',
    'group:' || new.id || ':leader:' || new.leader_id
  );
  return new;
end;
$$;

drop trigger if exists notify_leader_transferred on public.groups;
create trigger notify_leader_transferred after update of leader_id on public.groups
  for each row execute function public.notify_leader_transferred();

revoke all on function public.notify_leader_transferred() from public, anon, authenticated;

create or replace function public.notify_payment_success()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_seller uuid;
  v_title text;
begin
  if new.status <> 'success' or old.status = 'success' then return new; end if;

  -- App listing payments are covered by notify_app_published.
  if new.app_id is not null or new.ebook_id is null then return new; end if;

  select uploader_id, title into v_seller, v_title
    from public.ebooks where id = new.ebook_id;

  if new.buyer_id is not null and new.buyer_id is distinct from v_seller then
    perform public.push_notification(
      new.buyer_id, v_seller, 'purchase', null, 'ebook', new.ebook_id,
      '/ebooku/' || new.ebook_id, 'Purchase confirmed',
      'You bought ' || coalesce(v_title, 'your book') || '.',
      'payment:' || new.id || ':buyer'
    );
  end if;

  if v_seller is not null and v_seller is distinct from new.buyer_id then
    perform public.push_notification(
      v_seller, new.buyer_id, 'sale', null, 'ebook', new.ebook_id,
      '/ebooku/' || new.ebook_id, 'You made a sale',
      coalesce(v_title, 'Your book') || ' sold.',
      'payment:' || new.id || ':seller'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists notify_payment_success on public.payments;
create trigger notify_payment_success after update of status on public.payments
  for each row execute function public.notify_payment_success();

revoke all on function public.notify_payment_success() from public, anon, authenticated;

create or replace function public.notify_review_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_seller uuid;
  v_title text;
  v_name text;
begin
  select uploader_id, title into v_seller, v_title
    from public.ebooks where id = new.ebook_id;
  if v_seller is null or v_seller = new.user_id then return new; end if;

  select coalesce(nullif(display_name, ''), 'Someone') into v_name
    from public.profiles where id = new.user_id;

  perform public.push_notification(
    v_seller, new.user_id, 'review', null, 'ebook', new.ebook_id,
    '/ebooku/' || new.ebook_id, 'New review',
    v_name || ' rated ' || coalesce(v_title, 'your book') || ' ' || new.rating || '/5.',
    'review:' || new.id
  );
  return new;
end;
$$;

drop trigger if exists notify_review_created on public.reviews;
create trigger notify_review_created after insert on public.reviews
  for each row execute function public.notify_review_created();

revoke all on function public.notify_review_created() from public, anon, authenticated;

create or replace function public.notify_app_published()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'published' or old.status = 'published' then return new; end if;

  perform public.push_notification(
    new.uploader_id, null, 'app_published', null, 'app', new.id,
    '/apps/' || new.id, 'Listing live',
    new.title || ' is now published.',
    'app:' || new.id || ':published'
  );
  return new;
end;
$$;

drop trigger if exists notify_app_published on public.apps;
create trigger notify_app_published after update of status on public.apps
  for each row execute function public.notify_app_published();

revoke all on function public.notify_app_published() from public, anon, authenticated;

-- =========================================================
-- 14) Seller earnings & manual payouts
-- =========================================================

-- Snapshot the platform fee per payment so historical earnings never move.
alter table public.payments add column if not exists platform_fee_cents int;

update public.payments
set platform_fee_cents = round(amount_cents * 0.10)::int
where platform_fee_cents is null and ebook_id is not null;

alter table public.payout_accounts add column if not exists bank_name text;
alter table public.payout_accounts add column if not exists country text;
alter table public.payout_accounts add column if not exists currency text;
alter table public.payout_accounts add column if not exists updated_at timestamptz default now();

create table if not exists public.payout_requests (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  amount_cents int not null check (amount_cents > 0),
  status text not null default 'requested' check (status in ('requested','paid','rejected')),
  note text,
  requested_at timestamptz not null default now(),
  decided_at timestamptz
);

alter table public.payout_requests enable row level security;

drop policy if exists "payout requests self read" on public.payout_requests;
create policy "payout requests self read" on public.payout_requests
  for select to authenticated using ((select auth.uid()) = seller_id);

create unique index if not exists uniq_payout_request_open
  on public.payout_requests (seller_id) where status = 'requested';
create index if not exists idx_payout_requests_seller
  on public.payout_requests (seller_id, requested_at desc);

-- Requests are created only here, so the amount is computed from real sales.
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
    where user_id = v_uid and account_number is not null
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
exception when unique_violation then
  return jsonb_build_object('error', 'You already have a payout in progress.');
end;
$$;

revoke all on function public.request_payout(int) from public, anon;
grant execute on function public.request_payout(int) to authenticated;

-- One call returns everything the earnings page needs, under the caller's RLS.
create or replace function public.seller_earnings()
returns jsonb language sql stable security invoker set search_path = public as $$
  with sales as (
    select p.id, p.ebook_id, e.title as book_title, p.amount_cents,
           coalesce(p.platform_fee_cents, round(p.amount_cents * 0.10)::int) as fee_cents,
           p.created_at
    from public.payments p
    join public.ebooks e on e.id = p.ebook_id
    where p.status = 'success' and e.uploader_id = (select auth.uid())
  ),
  totals as (
    select coalesce(sum(amount_cents), 0)::bigint as gross,
           coalesce(sum(fee_cents), 0)::bigint as fee,
           coalesce(sum(amount_cents - fee_cents), 0)::bigint as net
    from sales
  ),
  committed as (
    select coalesce(sum(amount_cents), 0)::bigint as paid
    from public.payout_requests
    where seller_id = (select auth.uid()) and status in ('requested','paid')
  )
  select jsonb_build_object(
    'gross_cents', (select gross from totals),
    'fee_cents', (select fee from totals),
    'net_cents', (select net from totals),
    'paid_cents', (select paid from committed),
    'available_cents', greatest((select net from totals) - (select paid from committed), 0),
    'sales', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'ebook_id', s.ebook_id, 'book_title', s.book_title,
        'amount_cents', s.amount_cents, 'fee_cents', s.fee_cents,
        'net_cents', s.amount_cents - s.fee_cents, 'created_at', s.created_at
      ) order by s.created_at desc)
      from sales s
    ), '[]'::jsonb),
    'payouts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'amount_cents', r.amount_cents, 'status', r.status,
        'note', r.note, 'requested_at', r.requested_at, 'decided_at', r.decided_at
      ) order by r.requested_at desc)
      from public.payout_requests r
      where r.seller_id = (select auth.uid())
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.seller_earnings() from public, anon;
grant execute on function public.seller_earnings() to authenticated;

-- =========================================================
-- 15) Messaging — group conversations, messages, images, reads
-- =========================================================
-- Conversations are deliberately generic: group_id is populated for group
-- chats today, and direct-message conversations can be added later without
-- changing the messages table or its indexes.

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'group' check (kind in ('group','direct')),
  group_id uuid references public.groups(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint conversations_target check (
    (kind = 'group' and group_id is not null) or
    (kind = 'direct' and group_id is null)
  )
);

create unique index if not exists uq_conversations_group
  on public.conversations(group_id)
  where group_id is not null;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  attachment_path text,
  attachment_mime text,
  attachment_bytes int,
  attachment_width int,
  attachment_height int,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint messages_body_len check (char_length(body) <= 4000),
  constraint messages_payload check (
    deleted_at is not null
    or char_length(btrim(body)) > 0
    or attachment_path is not null
  ),
  constraint messages_attachment check (
    attachment_path is null
    or (
      attachment_mime is not null
      and attachment_mime in ('image/jpeg','image/png','image/webp','image/gif')
      and attachment_bytes is not null
      and attachment_bytes between 1 and 5242880
    )
  )
);

create table if not exists public.conversation_reads (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists idx_messages_conversation_created
  on public.messages(conversation_id, created_at desc, id desc);
create index if not exists idx_messages_sender_created
  on public.messages(sender_id, created_at desc);
create index if not exists idx_conversation_reads_user
  on public.conversation_reads(user_id);

-- Group membership is the source of truth for group chat access. Direct
-- conversations will extend this helper when they ship.
create or replace function public.is_conversation_member(cid uuid, uid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1
    from public.conversations c
    join public.group_members m on m.group_id = c.group_id
    where c.id = cid and m.user_id = uid
  );
$$;

revoke all on function public.is_conversation_member(uuid, uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;

-- One conversation per group, created with the group and backfilled below.
create or replace function public.create_group_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.conversations(kind, group_id)
  values ('group', new.id)
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists groups_create_conversation on public.groups;
create trigger groups_create_conversation
  after insert on public.groups
  for each row execute function public.create_group_conversation();

insert into public.conversations(kind, group_id)
select 'group', g.id from public.groups g
on conflict do nothing;

-- Backstop for direct REST writes: the app rate limit is not enough because
-- an authenticated user can POST to PostgREST without going through Next.
create or replace function public.enforce_message_rate()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (
    select count(*)
    from public.messages
    where sender_id = new.sender_id
      and created_at > now() - interval '60 seconds'
  ) >= 30 then
    raise exception 'You are sending messages too quickly. Try again in a moment.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_rate_limit on public.messages;
create trigger messages_rate_limit
  before insert on public.messages
  for each row execute function public.enforce_message_rate();

-- RLS: chat contents are member-only. Attachment paths must stay in the
-- sender's own folder for the conversation.
alter table public.conversations enable row level security;

drop policy if exists "conversations member read" on public.conversations;
create policy "conversations member read" on public.conversations
  for select to authenticated
  using (public.is_conversation_member(id, (select auth.uid())));

revoke all on public.conversations from anon, authenticated;
grant select on public.conversations to authenticated;

alter table public.messages enable row level security;

drop policy if exists "messages member read" on public.messages;
create policy "messages member read" on public.messages
  for select to authenticated
  using (public.is_conversation_member(conversation_id, (select auth.uid())));

drop policy if exists "messages member insert" on public.messages;
create policy "messages member insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and deleted_at is null
    and public.is_conversation_member(conversation_id, (select auth.uid()))
    and (
      attachment_path is null
      or (
        split_part(attachment_path, '/', 1) = conversation_id::text
        and split_part(attachment_path, '/', 2) = (select auth.uid())::text
        and split_part(attachment_path, '/', 3) <> ''
      )
      or (
        kind = 'gif'
        and attachment_mime in ('image/gif', 'image/webp')
        and attachment_path ~* '^https://(media[0-4]?|i)\.giphy\.com/'
      )
    )
  );

revoke all on public.messages from anon, authenticated;
grant select, insert on public.messages to authenticated;

alter table public.conversation_reads enable row level security;

drop policy if exists "conversation reads own" on public.conversation_reads;
create policy "conversation reads own" on public.conversation_reads
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and public.is_conversation_member(conversation_id, (select auth.uid()))
  );

revoke all on public.conversation_reads from anon, authenticated;
grant select on public.conversation_reads to authenticated;

create or replace function public.mark_conversation_read(p_conversation uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  if not public.is_conversation_member(p_conversation, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;

  insert into public.conversation_reads(conversation_id, user_id, last_read_at)
  values (p_conversation, v_uid, now())
  on conflict (conversation_id, user_id) do update
    set last_read_at = greatest(public.conversation_reads.last_read_at, excluded.last_read_at);
end;
$$;

revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- Author or group leader may remove a message. The old attachment path is
-- returned so the server action can delete the stored object.
create or replace function public.delete_message(p_message uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_leader boolean;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;

  select * into v_msg from public.messages where id = p_message for update;
  if not found then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;

  select exists (
    select 1
    from public.conversations c
    join public.groups g on g.id = c.group_id
    where c.id = v_msg.conversation_id and g.leader_id = v_uid
  ) into v_leader;

  if not v_leader and not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;
  if v_msg.sender_id <> v_uid and not v_leader then
    raise exception 'You cannot remove this message.' using errcode = 'P0001';
  end if;
  if v_msg.deleted_at is not null then
    return null;
  end if;

  update public.messages
  set deleted_at = now(),
      body = '',
      attachment_path = null,
      attachment_mime = null,
      attachment_bytes = null,
      attachment_width = null,
      attachment_height = null
  where id = p_message;

  return v_msg.attachment_path;
end;
$$;

revoke all on function public.delete_message(uuid) from public, anon;
grant execute on function public.delete_message(uuid) to authenticated;

create or replace function public.unread_message_count()
returns int language sql stable security invoker set search_path = public as $$
  select coalesce(count(*), 0)::int
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  left join public.conversation_reads r
    on r.conversation_id = c.id and r.user_id = (select auth.uid())
  where (select auth.uid()) is not null
    and public.is_conversation_member(c.id, (select auth.uid()))
    and m.sender_id <> (select auth.uid())
    and m.deleted_at is null
    and m.created_at > coalesce(r.last_read_at, 'epoch'::timestamptz);
$$;

revoke all on function public.unread_message_count() from public, anon;
grant execute on function public.unread_message_count() to authenticated;

create or replace function public.my_conversations()
returns table (
  conversation_id uuid,
  group_slug text,
  group_name text,
  group_active boolean,
  last_body text,
  last_has_image boolean,
  last_sender text,
  last_at timestamptz,
  unread_count int
)
language sql stable security invoker set search_path = public as $$
  select
    c.id,
    g.slug,
    g.name,
    g.active,
    lm.body,
    (lm.id is not null and lm.attachment_path is not null),
    coalesce(p.display_name, 'Member'),
    lm.created_at,
    coalesce((
      select count(*)
      from public.messages um
      where um.conversation_id = c.id
        and um.sender_id <> (select auth.uid())
        and um.deleted_at is null
        and um.created_at > coalesce(r.last_read_at, 'epoch'::timestamptz)
    ), 0)::int
  from public.conversations c
  join public.groups g on g.id = c.group_id
  join public.group_members gm
    on gm.group_id = g.id and gm.user_id = (select auth.uid())
  left join public.conversation_reads r
    on r.conversation_id = c.id and r.user_id = (select auth.uid())
  left join lateral (
    select m.id, m.body, m.attachment_path, m.created_at, m.sender_id
    from public.messages m
    where m.conversation_id = c.id and m.deleted_at is null
    order by m.created_at desc, m.id desc
    limit 1
  ) lm on true
  left join public.profiles p on p.id = lm.sender_id
  where (select auth.uid()) is not null
  order by lm.created_at desc nulls last, g.name asc;
$$;

revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

-- Realtime publication. Postgres Changes evaluates the select policy for each
-- subscriber, so users only receive messages from chats they can read.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;

-- Private chat image bucket. Uploads are direct from the browser, so storage
-- RLS checks both conversation membership and the sender's own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat',
  'chat',
  false,
  5242880,
  array['image/jpeg','image/png','image/webp','image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "chat images read" on storage.objects;
create policy "chat images read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat'
    and array_length(storage.foldername(name), 1) >= 2
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_conversation_member(((storage.foldername(name))[1])::uuid, (select auth.uid()))
  );

drop policy if exists "chat images upload" on storage.objects;
create policy "chat images upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat'
    and array_length(storage.foldername(name), 1) >= 2
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_conversation_member(((storage.foldername(name))[1])::uuid, (select auth.uid()))
  );

drop policy if exists "chat images delete own" on storage.objects;
create policy "chat images delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat'
    and array_length(storage.foldername(name), 1) >= 2
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

-- =========================================================
-- 16) Usernames + username-based group invites
-- =========================================================

-- 16a) profile handles
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists username_changed_at timestamptz;

create or replace function public.username_reserved(p_username text)
returns boolean language sql immutable as $$
  select lower(coalesce(p_username, '')) = any (array[
    'admin','api','apps','auth','dashboard','decourse','desystem','ebooku',
    'findem','groups','help','home','inbox','messages','moderator',
    'notifications','official','onboarding','privacy','root','settings',
    'staff','suggy','support','system','terms'
  ]);
$$;
revoke all on function public.username_reserved(text) from public, anon, authenticated;

-- unique, readable placeholder derived from the display name
create or replace function public.suggest_username(p_seed text, p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_base text;
  v_candidate text;
  v_i int := 0;
begin
  v_base := lower(coalesce(p_seed, ''));
  v_base := regexp_replace(v_base, '[^a-z0-9]+', '_', 'g');
  v_base := btrim(v_base, '_');
  v_base := left(v_base, 12);
  v_base := btrim(v_base, '_');
  if v_base = '' then v_base := 'member'; end if;

  loop
    if v_i = 0 then
      v_candidate := left(v_base, 15) || '_' || substr(replace(p_id::text, '-', ''), 1, 4);
    else
      v_candidate := left(v_base, 12) || '_' || substr(md5(p_id::text || ':' || v_i::text), 1, 5);
    end if;
    exit when not exists (
      select 1 from public.profiles where lower(username) = v_candidate
    );
    v_i := v_i + 1;
    if v_i > 40 then
      v_candidate := 'member_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
      exit;
    end if;
  end loop;

  return v_candidate;
end;
$$;
revoke all on function public.suggest_username(text, uuid) from public, anon, authenticated;

-- backfill every existing profile before the unique/not-null gates below
do $$
declare
  r record;
begin
  for r in select id, display_name from public.profiles where username is null loop
    update public.profiles
      set username = public.suggest_username(r.display_name, r.id)
      where id = r.id;
  end loop;
end $$;

create unique index if not exists uq_profiles_username
  on public.profiles (lower(username));
create index if not exists idx_profiles_username_prefix
  on public.profiles (lower(username) text_pattern_ops);

alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles add constraint profiles_username_format check (
  username ~ '^[a-z0-9]([a-z0-9_]{1,18}[a-z0-9])$'
);

alter table public.profiles alter column username set not null;

-- profile writes become field grants; username only changes through set_username
revoke insert, update on public.profiles from anon, authenticated;
grant update (display_name, avatar_url, interest, bio, goals)
  on public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_seed text;
  v_username text;
  v_avatar text;
begin
  v_seed := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_seed := left(v_seed, 80);

  -- Only Google metadata may supply a remote avatar. app_metadata is
  -- server-controlled, unlike user_metadata, so an email signup cannot inject
  -- a tracking image into the public profile.
  if coalesce(new.raw_app_meta_data->>'provider', '') = 'google'
     or jsonb_exists(
       coalesce(new.raw_app_meta_data->'providers', '[]'::jsonb),
       'google'
     ) then
    v_avatar := coalesce(
      nullif(btrim(new.raw_user_meta_data->>'avatar_url'), ''),
      nullif(btrim(new.raw_user_meta_data->>'picture'), '')
    );
    if v_avatar is not null
       and (v_avatar !~ '^https://[^[:space:]]+$' or length(v_avatar) > 2048) then
      v_avatar := null;
    end if;
  end if;

  v_username := public.suggest_username(v_seed, new.id);
  insert into public.profiles (id, display_name, username, avatar_url)
  values (
    new.id,
    coalesce(nullif(btrim(v_seed), ''), split_part(coalesce(new.email, ''), '@', 1)),
    v_username,
    v_avatar
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- user-driven change: format + reserved + cooldown + uniqueness in one place
create or replace function public.set_username(p_username text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v text;
  v_current text;
  v_changed timestamptz;
  v_next timestamptz;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  v := lower(btrim(coalesce(p_username, '')));
  v := regexp_replace(v, '^@+', '');
  if v !~ '^[a-z0-9]([a-z0-9_]{1,18}[a-z0-9])$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if public.username_reserved(v) then
    return jsonb_build_object('status', 'reserved');
  end if;

  select username, username_changed_at into v_current, v_changed
    from public.profiles where id = uid for update;
  if not found then return jsonb_build_object('status', 'no_profile'); end if;

  if v_current = v then
    return jsonb_build_object(
      'status', 'unchanged',
      'username', v,
      'next_change_at',
        case when v_changed is null then null else v_changed + interval '7 days' end
    );
  end if;

  if v_changed is not null and now() < v_changed + interval '7 days' then
    return jsonb_build_object(
      'status', 'cooldown',
      'username', v_current,
      'next_change_at', v_changed + interval '7 days'
    );
  end if;

  begin
    update public.profiles
      set username = v, username_changed_at = now()
      where id = uid;
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;

  v_next := now() + interval '7 days';
  return jsonb_build_object('status', 'ok', 'username', v, 'next_change_at', v_next);
end;
$$;
revoke all on function public.set_username(text) from public, anon;
grant execute on function public.set_username(text) to authenticated;

create or replace function public.username_status(p_username text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v text;
  v_current text;
  v_changed timestamptz;
begin
  v := lower(btrim(coalesce(p_username, '')));
  v := regexp_replace(v, '^@+', '');
  if v !~ '^[a-z0-9]([a-z0-9_]{1,18}[a-z0-9])$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if public.username_reserved(v) then
    return jsonb_build_object('status', 'reserved');
  end if;

  if uid is not null then
    select username, username_changed_at into v_current, v_changed
      from public.profiles where id = uid;
    if v_current = v then
      return jsonb_build_object(
        'status', 'ok', 'self', true, 'username', v,
        'next_change_at',
          case when v_changed is null then null else v_changed + interval '7 days' end
      );
    end if;
  end if;

  if exists (select 1 from public.profiles where lower(username) = v) then
    return jsonb_build_object('status', 'taken');
  end if;
  return jsonb_build_object('status', 'ok', 'username', v);
end;
$$;
revoke all on function public.username_status(text) from public, anon;
grant execute on function public.username_status(text) to authenticated;

-- 16b) direct, member-only invites
alter table public.group_invites add column if not exists invitee_id uuid
  references public.profiles(id) on delete cascade;
alter table public.group_invites add column if not exists responded_at timestamptz;

alter table public.group_invites drop constraint if exists group_invites_status_check;
alter table public.group_invites add constraint group_invites_status_check
  check (status in ('invited','accepted','declined','expired'));

create unique index if not exists uq_group_invites_pending_invitee
  on public.group_invites(group_id, invitee_id)
  where invitee_id is not null and status = 'invited';
create index if not exists idx_group_invites_invitee
  on public.group_invites(invitee_id, status);

drop policy if exists "invites invitee read" on public.group_invites;
create policy "invites invitee read" on public.group_invites for select to authenticated
  using (invitee_id = (select auth.uid()));

create or replace function public.validate_group_invite()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  p public.profiles;
begin
  if new.invitee_id is null then return new; end if;

  select * into g from public.groups where id = new.group_id;
  if not found then raise exception 'group not found'; end if;
  select * into p from public.profiles where id = new.invitee_id;
  if not found then raise exception 'invitee not found'; end if;

  if p.interest is distinct from g.interest then
    raise exception 'invitee interest does not match group interest'
      using errcode = 'check_violation';
  end if;
  if p.id = g.leader_id then
    raise exception 'leader cannot be invited' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from public.group_members where group_id = new.group_id and user_id = new.invitee_id
  ) then
    raise exception 'invitee is already a member' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' and g.active then
    raise exception 'group is already active' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_group_invite() from public, anon, authenticated;

drop trigger if exists validate_group_invite on public.group_invites;
create trigger validate_group_invite
  before insert or update of group_id, invitee_id on public.group_invites
  for each row execute function public.validate_group_invite();

create or replace function public.activate_group_if_ready(p_group uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_leader uuid;
  v_members int;
begin
  select leader_id into v_leader from public.groups where id = p_group;
  if not found then return false; end if;

  select count(*) into v_members
    from public.group_members
    where group_id = p_group and user_id is distinct from v_leader;

  if v_members < 2 then return false; end if;

  update public.groups set active = true where id = p_group and not active;
  update public.group_invites set status = 'expired'
    where group_id = p_group and status = 'invited';
  return true;
end;
$$;
revoke all on function public.activate_group_if_ready(uuid) from public, anon, authenticated;

create or replace function public.search_group_invitees(p_group uuid, p_query text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.groups;
  v_q text;
  v_exact public.profiles;
  v_status text := 'ok';
  v_profile jsonb := null;
  v_suggestions jsonb;
  v_slots int;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  select * into g from public.groups where id = p_group;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id <> uid then return jsonb_build_object('status', 'not_leader'); end if;

  update public.group_invites set status = 'expired'
    where group_id = p_group and status = 'invited'
      and expires_at is not null and expires_at <= now();

  select count(*) into v_slots
    from public.group_invites where group_id = p_group and status = 'invited';

  v_q := lower(btrim(coalesce(p_query, '')));
  v_q := regexp_replace(v_q, '^@+', '');

  select * into v_exact from public.profiles
    where lower(username) = v_q limit 1;

  if found then
    if v_exact.id = uid then
      v_status := 'self';
    elsif v_exact.interest is distinct from g.interest then
      v_status := 'wrong_interest';
    elsif exists (
      select 1 from public.group_members where group_id = p_group and user_id = v_exact.id
    ) then
      v_status := 'member';
    elsif exists (
      select 1 from public.group_invites
      where group_id = p_group and invitee_id = v_exact.id and status = 'invited'
    ) then
      v_status := 'already_invited';
    elsif g.active then
      v_status := 'group_active';
    elsif v_slots >= 2 then
      v_status := 'full';
    end if;

    v_profile := jsonb_build_object(
      'id', v_exact.id,
      'username', v_exact.username,
      'display_name', v_exact.display_name,
      'avatar_url', v_exact.avatar_url,
      'interest', v_exact.interest
    );
  elsif v_q <> '' then
    v_status := 'not_found';
  end if;

  select coalesce(jsonb_agg(row_to_json(s)::jsonb), '[]'::jsonb)
    into v_suggestions
  from (
    select p.username, p.display_name, p.avatar_url,
      exists (
        select 1 from public.group_invites i
        where i.group_id = p_group and i.invitee_id = p.id and i.status = 'invited'
      ) as invited
    from public.profiles p
    where v_q <> ''
      and lower(p.username) like v_q || '%'
      and p.interest = g.interest
      and p.id <> uid
      and not exists (
        select 1 from public.group_members m
        where m.group_id = p_group and m.user_id = p.id
      )
    order by lower(p.username)
    limit 6
  ) s;

  return jsonb_build_object(
    'status', v_status,
    'query', v_q,
    'profile', v_profile,
    'suggestions', v_suggestions,
    'slots_left', greatest(0, 2 - v_slots),
    'active', g.active,
    'interest', g.interest
  );
end;
$$;
revoke all on function public.search_group_invitees(uuid, text) from public, anon;
grant execute on function public.search_group_invitees(uuid, text) to authenticated;

create or replace function public.invite_group_member(p_group uuid, p_username text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.groups;
  p public.profiles;
  v_q text;
  v_slots int;
  v_invite uuid;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  select * into g from public.groups where id = p_group for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id <> uid then return jsonb_build_object('status', 'not_leader'); end if;
  if g.active then return jsonb_build_object('status', 'group_active'); end if;

  v_q := lower(btrim(coalesce(p_username, '')));
  v_q := regexp_replace(v_q, '^@+', '');
  if v_q = '' then return jsonb_build_object('status', 'not_found'); end if;

  select * into p from public.profiles where lower(username) = v_q limit 1;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if p.interest is distinct from g.interest then
    return jsonb_build_object('status', 'wrong_interest', 'username', p.username);
  end if;
  if p.id = uid then return jsonb_build_object('status', 'self'); end if;
  if exists (
    select 1 from public.group_members where group_id = p_group and user_id = p.id
  ) then return jsonb_build_object('status', 'member', 'username', p.username); end if;

  update public.group_invites set status = 'expired'
    where group_id = p_group and status = 'invited'
      and expires_at is not null and expires_at <= now();

  select count(*) into v_slots
    from public.group_invites where group_id = p_group and status = 'invited';
  if v_slots >= 2 then return jsonb_build_object('status', 'full'); end if;

  if exists (
    select 1 from public.group_invites
    where group_id = p_group and invitee_id = p.id and status = 'invited'
  ) then return jsonb_build_object('status', 'already_invited', 'username', p.username); end if;

  begin
    insert into public.group_invites (group_id, invitee_id, status, expires_at)
    values (p_group, p.id, 'invited', now() + interval '72 hours')
    returning id into v_invite;
  exception when unique_violation then
    return jsonb_build_object('status', 'already_invited', 'username', p.username);
  end;

  return jsonb_build_object(
    'status', 'ok',
    'invite_id', v_invite,
    'username', p.username,
    'slots_left', greatest(0, 1 - v_slots)
  );
end;
$$;
revoke all on function public.invite_group_member(uuid, text) from public, anon;
grant execute on function public.invite_group_member(uuid, text) to authenticated;

create or replace function public.accept_group_invite_by_id(p_invite uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  inv public.group_invites;
  g public.groups;
  p public.profiles;
  v_active boolean := false;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  select * into inv from public.group_invites where id = p_invite for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if inv.invitee_id is null or inv.invitee_id <> uid then
    return jsonb_build_object('status', 'forbidden');
  end if;

  if inv.status = 'accepted' then return jsonb_build_object('status', 'already'); end if;
  if inv.status = 'declined' then return jsonb_build_object('status', 'declined'); end if;
  if inv.status = 'expired' then return jsonb_build_object('status', 'expired'); end if;
  if inv.expires_at is not null and now() > inv.expires_at then
    update public.group_invites set status = 'expired' where id = inv.id;
    return jsonb_build_object('status', 'expired');
  end if;

  select * into g from public.groups where id = inv.group_id for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  if g.active then
    update public.group_invites set status = 'expired' where id = inv.id;
    return jsonb_build_object('status', 'group_active');
  end if;

  if exists (
    select 1 from public.group_members where group_id = g.id and user_id = uid
  ) then
    update public.group_invites
      set status = 'accepted', accepted_by = uid, accepted_at = now(), responded_at = now()
      where id = inv.id;
    return jsonb_build_object('status', 'already_member', 'active', g.active);
  end if;

  select * into p from public.profiles where id = uid;
  if not found then return jsonb_build_object('status', 'no_profile'); end if;
  if p.interest is distinct from g.interest then
    return jsonb_build_object('status', 'wrong_interest');
  end if;

  update public.group_invites
    set status = 'accepted', accepted_by = uid, accepted_at = now(), responded_at = now()
    where id = inv.id;
  insert into public.group_members(group_id, user_id, role)
    values (g.id, uid, 'member') on conflict do nothing;

  v_active := public.activate_group_if_ready(g.id);
  return jsonb_build_object('status', 'accepted', 'active', v_active);
end;
$$;
revoke all on function public.accept_group_invite_by_id(uuid) from public, anon;
grant execute on function public.accept_group_invite_by_id(uuid) to authenticated;

create or replace function public.decline_group_invite(p_invite uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  inv public.group_invites;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  select * into inv from public.group_invites where id = p_invite for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if inv.invitee_id is null or inv.invitee_id <> uid then
    return jsonb_build_object('status', 'forbidden');
  end if;

  if inv.status = 'invited'
     and (inv.expires_at is null or now() <= inv.expires_at) then
    update public.group_invites
      set status = 'declined', responded_at = now()
      where id = inv.id;
    return jsonb_build_object('status', 'declined');
  end if;

  if inv.status = 'invited'
     and inv.expires_at is not null and now() > inv.expires_at then
    update public.group_invites set status = 'expired' where id = inv.id;
    return jsonb_build_object('status', 'expired');
  end if;

  return jsonb_build_object('status', inv.status);
end;
$$;
revoke all on function public.decline_group_invite(uuid) from public, anon;
grant execute on function public.decline_group_invite(uuid) to authenticated;

-- legacy token invites keep working, but a direct invite can only be used by its invitee
create or replace function public.accept_group_invite(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  inv public.group_invites;
  uid uuid := auth.uid();
  g public.groups;
  v_active boolean;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  select * into inv from public.group_invites where token = p_token for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if inv.invitee_id is not null and inv.invitee_id <> uid then
    return jsonb_build_object('status', 'invitee_only');
  end if;
  if inv.status <> 'invited' then
    return jsonb_build_object(
      'status',
      case when inv.status = 'accepted' then 'already' else inv.status end
    );
  end if;
  if inv.expires_at is not null and now() > inv.expires_at then
    update public.group_invites set status = 'expired' where id = inv.id;
    return jsonb_build_object('status', 'expired');
  end if;

  select * into g from public.groups where id = inv.group_id for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id = uid then
    return jsonb_build_object('status', 'leader_cannot_accept');
  end if;
  if g.active then return jsonb_build_object('status', 'group_active'); end if;
  if exists (
    select 1 from public.group_members where group_id = g.id and user_id = uid
  ) then return jsonb_build_object('status', 'already_member'); end if;

  update public.group_invites
    set status = 'accepted', accepted_by = uid, accepted_at = now(), responded_at = now()
    where id = inv.id;
  insert into public.group_members(group_id, user_id, role)
    values (g.id, uid, 'member') on conflict do nothing;

  v_active := public.activate_group_if_ready(g.id);
  return jsonb_build_object('status', 'accepted', 'active', v_active);
end;
$$;

-- membership now only enters through definer RPCs or self-service leadership
drop policy if exists "members leader insert" on public.group_members;
drop policy if exists "members self insert" on public.group_members;
drop policy if exists "members leader bootstrap" on public.group_members;
create policy "members leader bootstrap" on public.group_members for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and role = 'leader'
    and exists (
      select 1 from public.groups g
      where g.id = group_members.group_id
        and g.leader_id = (select auth.uid())
    )
  );

-- 16c) inbox activity for direct invites
create or replace function public.notify_group_invite_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  v_name text;
begin
  if new.invitee_id is null or new.status <> 'invited' then return new; end if;
  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;
  select coalesce(nullif(btrim(display_name), ''), 'The group leader') into v_name
    from public.profiles where id = g.leader_id;

  perform public.push_notification(
    new.invitee_id, g.leader_id, 'group_invite', g.id, 'group_invite', new.id,
    '/groups/' || g.slug, 'Group invite',
    coalesce(v_name, 'The group leader') || ' invited you to ' || g.name || '.',
    'group_invite:' || new.id || ':created'
  );
  return new;
end;
$$;
drop trigger if exists notify_group_invite_created on public.group_invites;
create trigger notify_group_invite_created after insert on public.group_invites
  for each row execute function public.notify_group_invite_created();

create or replace function public.notify_group_invite_response()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  v_name text;
  v_kind text;
  v_title text;
  v_body text;
begin
  if new.invitee_id is null or old.status = new.status then return new; end if;
  if new.status not in ('accepted', 'declined') then return new; end if;

  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;
  select coalesce(nullif(btrim(display_name), ''), 'A member') into v_name
    from public.profiles where id = new.invitee_id;

  if new.status = 'accepted' then
    v_kind := 'group_invite_accepted';
    v_title := 'Invite accepted';
    v_body := v_name || ' joined ' || g.name || '.';
  else
    v_kind := 'group_invite_declined';
    v_title := 'Invite declined';
    v_body := v_name || ' declined your invite to ' || g.name || '.';
  end if;

  perform public.push_notification(
    g.leader_id, new.invitee_id, v_kind, g.id, 'group_invite', new.id,
    '/groups/' || g.slug, v_title, v_body,
    'group_invite:' || new.id || ':' || new.status
  );
  return new;
end;
$$;
drop trigger if exists notify_group_invite_response on public.group_invites;
create trigger notify_group_invite_response after update on public.group_invites
  for each row execute function public.notify_group_invite_response();

notify pgrst, 'reload schema';

-- =========================================================
-- 16) Chat Pass 2: replies, edits, pins, reactions, read receipts
-- Mirrors supabase/migrations/20261129_chat_pass2.sql so a fresh
-- schema.sql paste includes the chat upgrade.
-- =========================================================

-- =========================================================
-- Chat Pass 2: replies, edits, pins, reactions, read receipts.
-- Idempotent. Apply after the base chat schema (schema.sql §15).
-- =========================================================

-- 1. Message metadata -----------------------------------------------------
alter table public.messages
  add column if not exists reply_to_id uuid,
  add column if not exists edited_at timestamptz,
  add column if not exists pinned_at timestamptz,
  add column if not exists pinned_by uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'messages_reply_to_id_fkey'
  ) then
    alter table public.messages
      add constraint messages_reply_to_id_fkey
      foreign key (reply_to_id) references public.messages(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'messages_pinned_by_fkey'
  ) then
    alter table public.messages
      add constraint messages_pinned_by_fkey
      foreign key (pinned_by) references public.profiles(id) on delete set null;
  end if;
end;
$$;

create index if not exists idx_messages_reply_to
  on public.messages(reply_to_id)
  where reply_to_id is not null;

create index if not exists idx_messages_pinned
  on public.messages(conversation_id, pinned_at desc)
  where pinned_at is not null;

-- A reply must point at a message in the same conversation. This is a trigger
-- rather than a plain FK because the target conversation must match too.
create or replace function public.validate_message_reply()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.reply_to_id is not null then
    if new.reply_to_id = new.id then
      raise exception 'You cannot reply to the same message.' using errcode = 'P0001';
    end if;
    if not exists (
      select 1
      from public.messages m
      where m.id = new.reply_to_id
        and m.conversation_id = new.conversation_id
    ) then
      raise exception 'That reply target is not in this chat.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists messages_validate_reply on public.messages;
create trigger messages_validate_reply
  before insert or update on public.messages
  for each row execute function public.validate_message_reply();

-- 2. Reactions ------------------------------------------------------------
create table if not exists public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji),
  constraint message_reactions_emoji check (char_length(emoji) between 1 and 16)
);

create index if not exists idx_message_reactions_message
  on public.message_reactions(message_id);

create index if not exists idx_message_reactions_conversation
  on public.message_reactions(conversation_id);

-- Keep the denormalised conversation id honest, including direct PostgREST
-- inserts (writes are RPC-only, but the trigger is a cheap backstop).
create or replace function public.set_reaction_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_conversation uuid;
begin
  select conversation_id into v_conversation
  from public.messages
  where id = new.message_id;

  if v_conversation is null then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;

  new.conversation_id := v_conversation;
  return new;
end;
$$;

drop trigger if exists message_reactions_set_conversation on public.message_reactions;
create trigger message_reactions_set_conversation
  before insert or update on public.message_reactions
  for each row execute function public.set_reaction_conversation();

-- DELETE realtime events need the conversation id in the old record.
alter table public.message_reactions replica identity full;

alter table public.message_reactions enable row level security;

drop policy if exists "message reactions member read" on public.message_reactions;
create policy "message reactions member read" on public.message_reactions
  for select to authenticated
  using (
    public.is_conversation_member(conversation_id, (select auth.uid()))
  );

revoke all on public.message_reactions from anon, authenticated;
grant select on public.message_reactions to authenticated;

-- 3. Read receipts --------------------------------------------------------
-- Members may read the read markers of everyone in the same conversation so
-- the UI can show "Seen by N". Writes still go through mark_conversation_read.
drop policy if exists "conversation reads own" on public.conversation_reads;
drop policy if exists "conversation reads member" on public.conversation_reads;
create policy "conversation reads member" on public.conversation_reads
  for select to authenticated
  using (
    public.is_conversation_member(conversation_id, (select auth.uid()))
  );

-- 4. RPCs ----------------------------------------------------------------
create or replace function public.edit_message(p_message uuid, p_body text)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_body text := btrim(coalesce(p_body, ''));
  v_edited timestamptz;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;

  select * into v_msg from public.messages where id = p_message for update;
  if not found then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;
  if v_msg.deleted_at is not null then
    raise exception 'This message was removed.' using errcode = 'P0001';
  end if;
  if v_msg.sender_id <> v_uid then
    raise exception 'You can only edit your own messages.' using errcode = 'P0001';
  end if;
  if char_length(v_body) > 4000 then
    raise exception 'Messages are limited to 4,000 characters.' using errcode = 'P0001';
  end if;
  if char_length(v_body) = 0 and v_msg.attachment_path is null then
    raise exception 'Write something before saving.' using errcode = 'P0001';
  end if;

  update public.messages
  set body = v_body,
      edited_at = now()
  where id = p_message
  returning edited_at into v_edited;

  return v_edited;
end;
$$;

revoke all on function public.edit_message(uuid, text) from public, anon;
grant execute on function public.edit_message(uuid, text) to authenticated;

create or replace function public.pin_message(p_message uuid, p_pinned boolean)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_leader boolean;
  v_pinned timestamptz;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;

  select * into v_msg from public.messages where id = p_message for update;
  if not found then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;
  if v_msg.deleted_at is not null then
    raise exception 'This message was removed.' using errcode = 'P0001';
  end if;

  select exists (
    select 1
    from public.conversations c
    join public.groups g on g.id = c.group_id
    where c.id = v_msg.conversation_id
      and g.leader_id = v_uid
  ) into v_leader;

  if not v_leader then
    raise exception 'Only the group leader can pin messages.' using errcode = 'P0001';
  end if;

  update public.messages
  set pinned_at = case when coalesce(p_pinned, false) then now() else null end,
      pinned_by = case when coalesce(p_pinned, false) then v_uid else null end
  where id = p_message
  returning pinned_at into v_pinned;

  return v_pinned;
end;
$$;

revoke all on function public.pin_message(uuid, boolean) from public, anon;
grant execute on function public.pin_message(uuid, boolean) to authenticated;

create or replace function public.toggle_message_reaction(p_message uuid, p_emoji text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_exists boolean;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  if p_emoji is null
     or char_length(p_emoji) < 1
     or char_length(p_emoji) > 16
     or p_emoji ~ '^\s*$' then
    raise exception 'That reaction is not valid.' using errcode = 'P0001';
  end if;

  select * into v_msg from public.messages where id = p_message;
  if not found or v_msg.deleted_at is not null then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;
  if not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;

  select exists (
    select 1
    from public.message_reactions
    where message_id = p_message
      and user_id = v_uid
      and emoji = p_emoji
  ) into v_exists;

  if v_exists then
    delete from public.message_reactions
    where message_id = p_message
      and user_id = v_uid
      and emoji = p_emoji;
    return false;
  end if;

  insert into public.message_reactions(message_id, conversation_id, user_id, emoji)
  values (p_message, v_msg.conversation_id, v_uid, p_emoji);
  return true;
end;
$$;

revoke all on function public.toggle_message_reaction(uuid, text) from public, anon;
grant execute on function public.toggle_message_reaction(uuid, text) to authenticated;

-- 5. Delete also clears pin state and reactions ---------------------------
create or replace function public.delete_message(p_message uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_leader boolean;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;

  select * into v_msg from public.messages where id = p_message for update;
  if not found then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;

  select exists (
    select 1
    from public.conversations c
    join public.groups g on g.id = c.group_id
    where c.id = v_msg.conversation_id and g.leader_id = v_uid
  ) into v_leader;

  if not v_leader and not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;
  if v_msg.sender_id <> v_uid and not v_leader then
    raise exception 'You cannot remove this message.' using errcode = 'P0001';
  end if;
  if v_msg.deleted_at is not null then
    return null;
  end if;

  update public.messages
  set deleted_at = now(),
      body = '',
      attachment_path = null,
      attachment_mime = null,
      attachment_bytes = null,
      attachment_width = null,
      attachment_height = null,
      pinned_at = null,
      pinned_by = null
  where id = p_message;

  delete from public.message_reactions where message_id = p_message;

  return v_msg.attachment_path;
end;
$$;

revoke all on function public.delete_message(uuid) from public, anon;
grant execute on function public.delete_message(uuid) to authenticated;

-- 6. Realtime -------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'message_reactions'
  ) then
    alter publication supabase_realtime add table public.message_reactions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'conversation_reads'
  ) then
    alter publication supabase_realtime add table public.conversation_reads;
  end if;
end;
$$;

-- =========================================================
-- 17) App directory v2 — richer listings, slugs, edit support
-- =========================================================

alter table public.apps add column if not exists slug text;
alter table public.apps add column if not exists pricing text;
alter table public.apps add column if not exists platforms text[];
alter table public.apps add column if not exists key_features text[];
alter table public.apps add column if not exists built_for text;
alter table public.apps add column if not exists alternatives text[];
alter table public.apps add column if not exists docs_url text;
alter table public.apps add column if not exists repo_stars integer;
alter table public.apps add column if not exists repo_language text;
alter table public.apps add column if not exists repo_pushed_at timestamptz;
alter table public.apps add column if not exists repo_synced_at timestamptz;
alter table public.apps add column if not exists updated_at timestamptz;

update public.apps set updated_at = created_at where updated_at is null;
alter table public.apps alter column updated_at set default now();
alter table public.apps alter column updated_at set not null;

alter table public.apps drop constraint if exists apps_pricing_check;
alter table public.apps add constraint apps_pricing_check
  check (pricing is null or pricing in ('free', 'freemium', 'paid', 'contact'));

alter table public.apps drop constraint if exists apps_slug_format_check;
alter table public.apps add constraint apps_slug_format_check
  check (slug is null or slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');

create or replace function public.slugify_app_title(p_title text)
returns text
language sql
immutable
as $$
  select coalesce(
    nullif(
      trim(both '-' from regexp_replace(
        lower(translate(
          coalesce(p_title, ''),
          'áàâäãåéèêëíìîïóòôöõúùûüñç',
          'aaaaaaeeeeiiiiooooouuuunc'
        )),
        '[^a-z0-9]+', '-', 'g'
      )),
      ''
    ),
    'app'
  );
$$;

do $$
declare
  r record;
  base text;
  candidate text;
  suffix integer;
begin
  for r in
    select id, title from public.apps
    where slug is null or slug = ''
    order by created_at asc, id asc
  loop
    base := left(public.slugify_app_title(r.title), 60);
    base := rtrim(base, '-');
    if base = '' then
      base := 'app';
    end if;
    candidate := base;
    suffix := 1;
    while exists (
      select 1 from public.apps
      where slug = candidate and id <> r.id
    ) loop
      suffix := suffix + 1;
      candidate := base || '-' || suffix::text;
    end loop;
    update public.apps set slug = candidate where id = r.id;
  end loop;
end $$;

update public.apps
set alternatives = array[alternative_to]
where alternatives is null
  and alternative_to is not null
  and trim(alternative_to) <> '';

create unique index if not exists uq_apps_slug
  on public.apps (slug) where slug is not null;
create index if not exists idx_apps_status_updated
  on public.apps (status, updated_at desc);
create index if not exists idx_apps_category
  on public.apps (category);

create or replace function public.touch_apps_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists apps_touch_updated_at on public.apps;
create trigger apps_touch_updated_at
  before update on public.apps
  for each row execute function public.touch_apps_updated_at();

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
      new.status := 'draft';
    else
      new.uploader_id := old.uploader_id;
      if new.status is distinct from old.status then
        if new.status = 'removed' then
          null;
        else
          new.status := old.status;
        end if;
      end if;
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
  end if;
  return new;
end;
$$;

drop trigger if exists protect_app_listing on public.apps;
create trigger protect_app_listing
  before insert or update on public.apps
  for each row execute function public.protect_app_listing();

-- Re-assert the publish notification with the canonical slug URL (section 13
-- created the original before the slug column existed).
create or replace function public.notify_app_published()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'published' or old.status = 'published' then return new; end if;

  perform public.push_notification(
    new.uploader_id, null, 'app_published', null, 'app', new.id,
    '/apps/' || coalesce(new.slug, new.id::text), 'Listing live',
    new.title || ' is now published.',
    'app:' || new.id || ':published'
  );
  return new;
end;
$$;

revoke all on function public.notify_app_published() from public, anon, authenticated;

notify pgrst, 'reload schema';


-- Message quick actions: atomic reaction setter + own-only deletion.
-- WhatsApp-inspired message quick actions.
-- Atomic one-reaction-per-user-per-message setter used by the shared quick
-- action UI. Reuses public.message_reactions and its existing unique key
-- (message_id, user_id, emoji); no duplicate reaction table is created.

create or replace function public.set_message_reaction(
  p_message uuid,
  p_emoji text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_had_same boolean;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  if p_emoji is null
     or char_length(p_emoji) < 1
     or char_length(p_emoji) > 16
     or p_emoji ~ '^\s*$' then
    raise exception 'That reaction is not valid.' using errcode = 'P0001';
  end if;

  select * into v_msg
  from public.messages
  where id = p_message
  for update;
  if not found or v_msg.deleted_at is not null then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;
  if not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;

  select exists (
    select 1
    from public.message_reactions
    where message_id = p_message
      and user_id = v_uid
      and emoji = p_emoji
  ) into v_had_same;

  -- One reaction per user per message: selecting the same emoji removes it;
  -- selecting a different emoji atomically replaces the previous one.
  delete from public.message_reactions
  where message_id = p_message
    and user_id = v_uid;

  if v_had_same then
    return false;
  end if;

  insert into public.message_reactions(message_id, conversation_id, user_id, emoji)
  values (p_message, v_msg.conversation_id, v_uid, p_emoji)
  on conflict (message_id, user_id, emoji) do update
    set created_at = now();

  return true;
end;
$$;

revoke all on function public.set_message_reaction(uuid, text) from public, anon;
grant execute on function public.set_message_reaction(uuid, text) to authenticated;

-- Realtime is already enabled for message_reactions in 20261129_chat_pass2.sql.

-- Message deletion is limited to the message author (soft-delete for everyone),
-- matching the quick-action menu rule: users cannot delete messages they do not own.
create or replace function public.delete_message(p_message uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;

  select * into v_msg from public.messages where id = p_message for update;
  if not found then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;

  if not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;
  if v_msg.sender_id <> v_uid then
    raise exception 'You cannot remove this message.' using errcode = 'P0001';
  end if;
  if v_msg.deleted_at is not null then
    return null;
  end if;

  update public.messages
  set deleted_at = now(),
      body = '',
      attachment_path = null,
      attachment_mime = null,
      attachment_bytes = null,
      attachment_width = null,
      attachment_height = null,
      pinned_at = null,
      pinned_by = null
  where id = p_message;

  delete from public.message_reactions where message_id = p_message;

  return v_msg.attachment_path;
end;
$$;

revoke all on function public.delete_message(uuid) from public, anon;
grant execute on function public.delete_message(uuid) to authenticated;

