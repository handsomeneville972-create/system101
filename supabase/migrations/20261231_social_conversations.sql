-- Social graph & conversation upgrade:
--   * directional follows (profile preview follow/following + counts)
--   * real reposts for home posts
--   * nested replies (parent_reply_id) and reply likes
-- Idempotent.

-- 1) Follows -----------------------------------------------------------------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_not_self check (follower_id <> following_id)
);

create index if not exists idx_follows_following
  on public.follows(following_id);

alter table public.follows enable row level security;

drop policy if exists "follows read" on public.follows;
create policy "follows read" on public.follows
  for select to authenticated using (true);

drop policy if exists "follows self insert" on public.follows;
create policy "follows self insert" on public.follows
  for insert to authenticated
  with check (
    (select auth.uid()) = follower_id
    and follower_id <> following_id
    and exists (select 1 from public.profiles p where p.id = following_id)
  );

drop policy if exists "follows self delete" on public.follows;
create policy "follows self delete" on public.follows
  for delete to authenticated
  using ((select auth.uid()) = follower_id);

revoke all on public.follows from anon, authenticated;
grant select, insert, delete on public.follows to authenticated;
grant all on public.follows to service_role;

-- 2) Reposts -----------------------------------------------------------------
create table if not exists public.home_post_reposts (
  post_id uuid not null references public.home_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists idx_home_post_reposts_user
  on public.home_post_reposts(user_id, created_at desc);

alter table public.home_post_reposts enable row level security;

drop policy if exists "home_post_reposts read" on public.home_post_reposts;
create policy "home_post_reposts read" on public.home_post_reposts
  for select to authenticated using (true);

drop policy if exists "home_post_reposts self insert" on public.home_post_reposts;
create policy "home_post_reposts self insert" on public.home_post_reposts
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.home_posts p where p.id = post_id)
  );

drop policy if exists "home_post_reposts self delete" on public.home_post_reposts;
create policy "home_post_reposts self delete" on public.home_post_reposts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.home_post_reposts from anon, authenticated;
grant select, insert, delete on public.home_post_reposts to authenticated;
grant all on public.home_post_reposts to service_role;

-- 3) Nested replies ----------------------------------------------------------
alter table public.home_post_replies
  add column if not exists parent_reply_id uuid
  references public.home_post_replies(id) on delete cascade;

create index if not exists idx_home_post_replies_thread
  on public.home_post_replies(post_id, parent_reply_id, created_at, id);

drop policy if exists "home_post_replies self insert" on public.home_post_replies;
create policy "home_post_replies self insert" on public.home_post_replies
  for insert to authenticated
  with check (
    (select auth.uid()) = author_id
    and exists (
      select 1 from public.home_posts p
      where p.id = home_post_replies.post_id
    )
    and (
      home_post_replies.parent_reply_id is null
      or exists (
        select 1 from public.home_post_replies pr
        where pr.id = home_post_replies.parent_reply_id
          and pr.post_id = home_post_replies.post_id
      )
    )
  );

-- 4) Reply likes -------------------------------------------------------------
create table if not exists public.home_post_reply_likes (
  reply_id uuid not null references public.home_post_replies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reply_id, user_id)
);

create index if not exists idx_home_post_reply_likes_user
  on public.home_post_reply_likes(user_id);

alter table public.home_post_reply_likes enable row level security;

drop policy if exists "home_post_reply_likes read" on public.home_post_reply_likes;
create policy "home_post_reply_likes read" on public.home_post_reply_likes
  for select to authenticated using (true);

drop policy if exists "home_post_reply_likes self insert" on public.home_post_reply_likes;
create policy "home_post_reply_likes self insert" on public.home_post_reply_likes
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.home_post_replies r where r.id = reply_id)
  );

drop policy if exists "home_post_reply_likes self delete" on public.home_post_reply_likes;
create policy "home_post_reply_likes self delete" on public.home_post_reply_likes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.home_post_reply_likes from anon, authenticated;
grant select, insert, delete on public.home_post_reply_likes to authenticated;
grant all on public.home_post_reply_likes to service_role;

notify pgrst, 'reload schema';
