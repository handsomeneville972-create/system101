-- Home feed: posts, likes and replies for the signed-in home screen.
-- Idempotent. Replaces the export's local `home_posts` records collection.

create table if not exists public.home_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200),
  hashtags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_home_posts_created
  on public.home_posts(created_at desc);
create index if not exists idx_home_posts_author
  on public.home_posts(author_id, created_at desc);

create table if not exists public.home_post_likes (
  post_id uuid not null references public.home_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create index if not exists idx_home_post_likes_user
  on public.home_post_likes(user_id);

create table if not exists public.home_post_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.home_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_home_post_replies_post
  on public.home_post_replies(post_id, created_at);

alter table public.home_posts enable row level security;
alter table public.home_post_likes enable row level security;
alter table public.home_post_replies enable row level security;

-- Signed-in members read the shared feed; only the author writes a post.
drop policy if exists "home_posts read" on public.home_posts;
drop policy if exists "home_posts self insert" on public.home_posts;
drop policy if exists "home_posts self delete" on public.home_posts;
create policy "home_posts read" on public.home_posts for select to authenticated
  using (true);
create policy "home_posts self insert" on public.home_posts for insert to authenticated
  with check ((select auth.uid()) = author_id);
create policy "home_posts self delete" on public.home_posts for delete to authenticated
  using ((select auth.uid()) = author_id);

drop policy if exists "home_post_likes read" on public.home_post_likes;
drop policy if exists "home_post_likes self insert" on public.home_post_likes;
drop policy if exists "home_post_likes self delete" on public.home_post_likes;
create policy "home_post_likes read" on public.home_post_likes for select to authenticated
  using (true);
create policy "home_post_likes self insert" on public.home_post_likes for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "home_post_likes self delete" on public.home_post_likes for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "home_post_replies read" on public.home_post_replies;
drop policy if exists "home_post_replies self insert" on public.home_post_replies;
drop policy if exists "home_post_replies self delete" on public.home_post_replies;
create policy "home_post_replies read" on public.home_post_replies for select to authenticated
  using (true);
create policy "home_post_replies self insert" on public.home_post_replies for insert to authenticated
  with check (
    (select auth.uid()) = author_id
    and exists (select 1 from public.home_posts p where p.id = post_id)
  );
create policy "home_post_replies self delete" on public.home_post_replies for delete to authenticated
  using ((select auth.uid()) = author_id);

grant select on public.home_posts to authenticated;
grant insert, delete on public.home_posts to authenticated;
grant select, insert, delete on public.home_post_likes to authenticated;
grant select, insert, delete on public.home_post_replies to authenticated;
