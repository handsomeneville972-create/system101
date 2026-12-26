-- Personal bookmarks for Home posts and Ebooku books.
-- Idempotent; app saves/suggy saves already exist.

create table if not exists public.home_post_saves (
  post_id uuid not null references public.home_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists idx_home_post_saves_user
  on public.home_post_saves(user_id, created_at desc);

alter table public.home_post_saves enable row level security;
drop policy if exists "home post saves self read" on public.home_post_saves;
drop policy if exists "home post saves self insert" on public.home_post_saves;
drop policy if exists "home post saves self delete" on public.home_post_saves;
create policy "home post saves self read" on public.home_post_saves
  for select to authenticated using (user_id = auth.uid());
create policy "home post saves self insert" on public.home_post_saves
  for insert to authenticated with check (user_id = auth.uid());
create policy "home post saves self delete" on public.home_post_saves
  for delete to authenticated using (user_id = auth.uid());
revoke all on public.home_post_saves from anon, authenticated;
grant select, insert, delete on public.home_post_saves to authenticated;

create table if not exists public.ebook_saves (
  ebook_id uuid not null references public.ebooks(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ebook_id, user_id)
);
create index if not exists idx_ebook_saves_user
  on public.ebook_saves(user_id, created_at desc);

alter table public.ebook_saves enable row level security;
drop policy if exists "ebook saves self read" on public.ebook_saves;
drop policy if exists "ebook saves self insert" on public.ebook_saves;
drop policy if exists "ebook saves self delete" on public.ebook_saves;
create policy "ebook saves self read" on public.ebook_saves
  for select to authenticated using (user_id = auth.uid());
create policy "ebook saves self insert" on public.ebook_saves
  for insert to authenticated with check (user_id = auth.uid());
create policy "ebook saves self delete" on public.ebook_saves
  for delete to authenticated using (user_id = auth.uid());
revoke all on public.ebook_saves from anon, authenticated;
grant select, insert, delete on public.ebook_saves to authenticated;

notify pgrst, 'reload schema';
