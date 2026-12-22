-- Suggy showcase: author, media, list rows, views, replies and saves.
-- Run in the Supabase SQL editor. It is idempotent.

alter table public.suggies
  add column if not exists author_id uuid references public.profiles(id) on delete set null;
alter table public.suggies
  add column if not exists media text[] not null default '{}';
alter table public.suggies
  add column if not exists list_items jsonb not null default '[]'::jsonb;
alter table public.suggies
  add column if not exists view_count int not null default 0;

-- Old signals were posted by the group leader, so that is the honest author.
update public.suggies s
  set author_id = g.leader_id
  from public.groups g
  where g.id = s.group_id and s.author_id is null;

create table if not exists public.suggy_comments (
  id uuid primary key default gen_random_uuid(),
  suggy_id uuid not null references public.suggies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_suggy_comments_suggy
  on public.suggy_comments(suggy_id, created_at);

create table if not exists public.suggy_saves (
  suggy_id uuid not null references public.suggies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (suggy_id, user_id)
);

alter table public.suggy_comments enable row level security;
alter table public.suggy_saves enable row level security;

drop policy if exists "suggy_comments read" on public.suggy_comments;
drop policy if exists "suggy_comments self insert" on public.suggy_comments;
drop policy if exists "suggy_comments self delete" on public.suggy_comments;
create policy "suggy_comments read" on public.suggy_comments for select
  using (true);
create policy "suggy_comments self insert" on public.suggy_comments for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.suggies s
      where s.id = suggy_id and s.status = 'published'
    )
  );
create policy "suggy_comments self delete" on public.suggy_comments for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "suggy_saves self read" on public.suggy_saves;
drop policy if exists "suggy_saves self insert" on public.suggy_saves;
drop policy if exists "suggy_saves self delete" on public.suggy_saves;
create policy "suggy_saves self read" on public.suggy_saves for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "suggy_saves self insert" on public.suggy_saves for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "suggy_saves self delete" on public.suggy_saves for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.suggy_comments to anon, authenticated;
grant insert, delete on public.suggy_comments to authenticated;
grant select, insert, delete on public.suggy_saves to authenticated;

-- One real view per detail open. The client calls this once per signal.
create or replace function public.increment_suggy_view(p_suggy uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.suggies
    set view_count = view_count + 1
    where id = p_suggy and status = 'published';
end;
$$;

grant execute on function public.increment_suggy_view(uuid) to authenticated;

-- Members, not only the leader, may start a signal for a vote.
drop policy if exists "suggies leader insert" on public.suggies;
drop policy if exists "suggies member insert" on public.suggies;
create policy "suggies member insert" on public.suggies for insert to authenticated
  with check (
    public.is_group_member(group_id, (select auth.uid()))
    and status = 'voting'
    and votes_yes = 0
    and votes_no = 0
  );
