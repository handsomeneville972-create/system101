-- Social extensions for subscriptions and the final limitations fixes:
-- verification, reply images, post videos, edit history, scheduled posts,
-- bookmark folders, Shelf collections and Guild paid/private fields.
-- Idempotent. Run after 20261231_subscriptions.sql.

-- 1) Profiles: identity verification, profile theme ------------------------
alter table public.profiles
  add column if not exists verified boolean not null default false;
alter table public.profiles
  add column if not exists verified_at timestamptz;
alter table public.profiles
  add column if not exists profile_theme text not null default 'default';

create or replace function public.protect_profile_privileges()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.verified is distinct from old.verified then
    if coalesce(auth.role(), 'service_role') <> 'service_role' then
      raise exception 'Only administrators can change verification.' using errcode = 'P0001';
    end if;
    if new.verified and new.verified_at is null then
      new.verified_at := now();
    elsif not new.verified then
      new.verified_at := null;
    end if;
  end if;
  if new.profile_theme is distinct from old.profile_theme
     and new.profile_theme <> 'default'
     and auth.uid() is not null
     and coalesce(auth.role(), 'service_role') <> 'service_role'
     and not public.user_has_entitlement(auth.uid(), 'profile_themes') then
    raise exception 'Profile themes require Pro.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_privileges on public.profiles;
create trigger profiles_protect_privileges
  before update of verified, profile_theme on public.profiles
  for each row execute function public.protect_profile_privileges();

-- 2) Reply images ----------------------------------------------------------
alter table public.home_post_replies
  add column if not exists media text[] not null default '{}';
alter table public.home_post_replies
  drop constraint if exists home_post_replies_media_count;
alter table public.home_post_replies
  add constraint home_post_replies_media_count check (cardinality(media) <= 4);

drop trigger if exists home_post_replies_validate_media on public.home_post_replies;
create trigger home_post_replies_validate_media
  before insert or update of media on public.home_post_replies
  for each row execute function public.validate_owned_media_paths();

-- 3) Video assets and plan-enforcing post guards ---------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 2147483648, array['video/mp4'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "videos delete own" on storage.objects;
create policy "videos delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'videos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create table if not exists public.video_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  path text not null unique,
  mime text not null default 'video/mp4',
  bytes bigint,
  duration_seconds double precision,
  width integer,
  height integer,
  status text not null default 'pending' check (status in ('pending', 'ready', 'rejected')),
  created_at timestamptz not null default now(),
  ready_at timestamptz
);

alter table public.video_assets enable row level security;

drop policy if exists "video assets self read" on public.video_assets;
create policy "video assets self read" on public.video_assets
  for select to authenticated using (owner_id = (select auth.uid()));

revoke all on public.video_assets from anon, authenticated;
grant select on public.video_assets to authenticated;
grant all on public.video_assets to service_role;

alter table public.home_posts
  add column if not exists video_asset_id uuid references public.video_assets(id) on delete set null;

alter table public.home_posts
  drop constraint if exists home_posts_body_check;
alter table public.home_posts
  add constraint home_posts_body_check check (
    char_length(body) <= 20000
    and (
      char_length(btrim(body)) >= 1
      or cardinality(media) >= 1
      or video_asset_id is not null
    )
  );

create or replace function public.assert_home_post_plan_limits(
  p_author uuid,
  p_body text,
  p_video_asset uuid
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_asset public.video_assets;
  v_max_seconds numeric;
  v_max_mb numeric;
begin
  if char_length(coalesce(p_body, '')) > 1200
     and not public.user_has_entitlement(p_author, 'long_form_posts') then
    raise exception 'Long-form posts require Plus.' using errcode = 'P0001';
  end if;
  if p_video_asset is not null then
    select * into v_asset from public.video_assets where id = p_video_asset;
    if not found or v_asset.owner_id <> p_author or v_asset.status <> 'ready' then
      raise exception 'That video is not ready.' using errcode = 'P0001';
    end if;
    select coalesce((value #>> '{}')::numeric, 120) into v_max_seconds
      from public.plan_entitlements
      where plan_id = public.effective_plan_id(p_author) and key = 'video_max_seconds'
      limit 1;
    select coalesce((value #>> '{}')::numeric, 100) into v_max_mb
      from public.plan_entitlements
      where plan_id = public.effective_plan_id(p_author) and key = 'video_max_mb'
      limit 1;
    if coalesce(v_asset.duration_seconds, 0) > coalesce(v_max_seconds, 120) then
      raise exception 'This video is longer than your plan allows.' using errcode = 'P0001';
    end if;
    if coalesce(v_asset.bytes, 0) > coalesce(v_max_mb, 100) * 1048576 then
      raise exception 'This video is larger than your plan allows.' using errcode = 'P0001';
    end if;
  end if;
end;
$$;

create or replace function public.home_posts_enforce_limits()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.assert_home_post_plan_limits(new.author_id, new.body, new.video_asset_id);
  return new;
end;
$$;

drop trigger if exists home_posts_enforce_limits on public.home_posts;
create trigger home_posts_enforce_limits
  before insert or update of body, video_asset_id on public.home_posts
  for each row execute function public.home_posts_enforce_limits();

-- 4) Post edit history and edit RPC ----------------------------------------
create table if not exists public.home_post_edits (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.home_posts(id) on delete cascade,
  editor_id uuid references public.profiles(id) on delete set null,
  previous_body text not null default '',
  new_body text not null default '',
  edited_at timestamptz not null default now()
);

create index if not exists idx_home_post_edits_post
  on public.home_post_edits(post_id, edited_at desc);

alter table public.home_post_edits enable row level security;
drop policy if exists "home post edits read" on public.home_post_edits;
create policy "home post edits read" on public.home_post_edits
  for select to authenticated using (true);
revoke all on public.home_post_edits from anon, authenticated;
grant select on public.home_post_edits to authenticated;
grant all on public.home_post_edits to service_role;

create or replace function public.record_home_post_edit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.body is distinct from old.body then
    insert into public.home_post_edits (post_id, editor_id, previous_body, new_body)
    values (new.id, coalesce(auth.uid(), old.author_id), old.body, new.body);
  end if;
  return new;
end;
$$;

drop trigger if exists home_posts_record_edit on public.home_posts;
create trigger home_posts_record_edit
  after update of body on public.home_posts
  for each row execute function public.record_home_post_edit();

create or replace function public.edit_home_post(
  p_post uuid,
  p_body text,
  p_hashtags text[] default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_post public.home_posts;
  v_body text := btrim(coalesce(p_body, ''));
  v_tags text[];
  v_now timestamptz := now();
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  select * into v_post from public.home_posts where id = p_post for update;
  if not found then
    raise exception 'Post not found.' using errcode = 'P0001';
  end if;
  if v_post.author_id <> v_uid then
    raise exception 'You can only edit your own posts.' using errcode = 'P0001';
  end if;
  if not public.user_has_entitlement(v_uid, 'edit_history') then
    raise exception 'Editing posts requires Pro.' using errcode = 'P0001';
  end if;
  if char_length(v_body) = 0 and cardinality(v_post.media) = 0 and v_post.video_asset_id is null then
    raise exception 'Write something before saving.' using errcode = 'P0001';
  end if;
  if char_length(v_body) > 1200 and not public.user_has_entitlement(v_uid, 'long_form_posts') then
    raise exception 'Long-form posts require Plus.' using errcode = 'P0001';
  end if;
  if char_length(v_body) > 20000 then
    raise exception 'Posts are limited to 20,000 characters.' using errcode = 'P0001';
  end if;

  select coalesce(array_agg(distinct lower(regexp_replace(tag, '^#+', ''))), '{}')
    into v_tags
    from unnest(coalesce(p_hashtags, public.extract_hashtags(v_body), '{}'::text[])) as tag
    where btrim(tag) <> '';

  update public.home_posts
  set body = v_body,
      hashtags = v_tags
  where id = p_post;

  return jsonb_build_object('edited_at', v_now);
end;
$$;

create or replace function public.extract_hashtags(p_body text)
returns text[] language sql immutable as $$
  select coalesce(array_agg(distinct lower(replace(match[1], '#', ''))), '{}')
  from regexp_matches(coalesce(p_body, ''), '(#[A-Za-z0-9_-]+)', 'g') as match
  limit 8;
$$;

revoke all on function public.edit_home_post(uuid, text, text[]) from public, anon;
grant execute on function public.edit_home_post(uuid, text, text[]) to authenticated, service_role;
revoke all on function public.assert_home_post_plan_limits(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.assert_home_post_plan_limits(uuid, text, uuid) to service_role;

-- 5) Scheduled posts --------------------------------------------------------
create table if not exists public.scheduled_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  hashtags text[] not null default '{}',
  media text[] not null default '{}',
  video_asset_id uuid references public.video_assets(id) on delete set null,
  scheduled_for timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'published', 'canceled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint scheduled_posts_body_check check (
    char_length(body) <= 20000
    and (char_length(btrim(body)) >= 1 or cardinality(media) >= 1 or video_asset_id is not null)
  ),
  constraint scheduled_posts_media_count check (cardinality(media) <= 4)
);

create index if not exists idx_scheduled_posts_due
  on public.scheduled_posts(status, scheduled_for);
create index if not exists idx_scheduled_posts_author
  on public.scheduled_posts(author_id, created_at desc);

alter table public.scheduled_posts enable row level security;

create or replace function public.scheduled_posts_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'scheduled' and tg_op = 'INSERT' then
    if auth.uid() is not null and not public.user_has_entitlement(new.author_id, 'scheduled_posts') then
      raise exception 'Scheduled posts require Pro.' using errcode = 'P0001';
    end if;
    if new.scheduled_for <= now() then
      raise exception 'Choose a future time.' using errcode = 'P0001';
    end if;
  end if;
  perform public.assert_home_post_plan_limits(new.author_id, new.body, new.video_asset_id);
  return new;
end;
$$;

drop trigger if exists scheduled_posts_guard on public.scheduled_posts;
create trigger scheduled_posts_guard
  before insert or update on public.scheduled_posts
  for each row execute function public.scheduled_posts_guard();

drop trigger if exists scheduled_posts_validate_media on public.scheduled_posts;
create trigger scheduled_posts_validate_media
  before insert or update of media on public.scheduled_posts
  for each row execute function public.validate_owned_media_paths();

drop policy if exists "scheduled posts self read" on public.scheduled_posts;
create policy "scheduled posts self read" on public.scheduled_posts
  for select to authenticated using (author_id = (select auth.uid()));
drop policy if exists "scheduled posts self insert" on public.scheduled_posts;
create policy "scheduled posts self insert" on public.scheduled_posts
  for insert to authenticated with check (
    author_id = (select auth.uid())
    and public.user_has_entitlement((select auth.uid()), 'scheduled_posts')
  );
drop policy if exists "scheduled posts self update" on public.scheduled_posts;
create policy "scheduled posts self update" on public.scheduled_posts
  for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));
drop policy if exists "scheduled posts self delete" on public.scheduled_posts;
create policy "scheduled posts self delete" on public.scheduled_posts
  for delete to authenticated using (author_id = (select auth.uid()));

revoke all on public.scheduled_posts from anon, authenticated;
grant select, insert, update, delete on public.scheduled_posts to authenticated;
grant all on public.scheduled_posts to service_role;

-- 6) Bookmark folders and Shelf collections --------------------------------
create table if not exists public.bookmark_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_bookmark_folders_user on public.bookmark_folders(user_id, created_at desc);
alter table public.bookmark_folders enable row level security;
drop policy if exists "bookmark folders self all" on public.bookmark_folders;
create policy "bookmark folders self all" on public.bookmark_folders
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.bookmark_folders from anon, authenticated;
grant select, insert, update, delete on public.bookmark_folders to authenticated;
grant all on public.bookmark_folders to service_role;

alter table public.home_post_saves add column if not exists folder_id uuid references public.bookmark_folders(id) on delete set null;
alter table public.ebook_saves add column if not exists folder_id uuid references public.bookmark_folders(id) on delete set null;
alter table public.app_saves add column if not exists folder_id uuid references public.bookmark_folders(id) on delete set null;

create table if not exists public.ebook_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ebook_collections_user on public.ebook_collections(user_id, created_at desc);
alter table public.ebook_collections enable row level security;
drop policy if exists "ebook collections self all" on public.ebook_collections;
create policy "ebook collections self all" on public.ebook_collections
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.ebook_collections from anon, authenticated;
grant select, insert, update, delete on public.ebook_collections to authenticated;
grant all on public.ebook_collections to service_role;

create table if not exists public.ebook_collection_items (
  collection_id uuid not null references public.ebook_collections(id) on delete cascade,
  ebook_id uuid not null references public.ebooks(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, ebook_id)
);
alter table public.ebook_collection_items enable row level security;
drop policy if exists "ebook collection items read" on public.ebook_collection_items;
create policy "ebook collection items read" on public.ebook_collection_items
  for select to authenticated using (
    exists (select 1 from public.ebook_collections c where c.id = collection_id and c.user_id = (select auth.uid()))
  );
drop policy if exists "ebook collection items write" on public.ebook_collection_items;
create policy "ebook collection items write" on public.ebook_collection_items
  for all to authenticated
  using (
    exists (select 1 from public.ebook_collections c where c.id = collection_id and c.user_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.ebook_collections c where c.id = collection_id and c.user_id = (select auth.uid()))
    and public.user_has_entitlement((select auth.uid()), 'shelf_collections')
  );
revoke all on public.ebook_collection_items from anon, authenticated;
grant select, insert, update, delete on public.ebook_collection_items to authenticated;
grant all on public.ebook_collection_items to service_role;

-- 7) Guild private/paid groundwork -----------------------------------------
alter table public.groups
  add column if not exists is_private boolean not null default false;
alter table public.groups
  add column if not exists price_cents integer not null default 0 check (price_cents >= 0);

-- 8) Chat Rooms pinned/archived state --------------------------------------
alter table public.chat_room_state
  add column if not exists pinned boolean not null default false;
alter table public.chat_room_state
  add column if not exists archived boolean not null default false;

notify pgrst, 'reload schema';

-- 9) Entitlement-gated folder/collection writes -------------------------

drop policy if exists "bookmark folders self all" on public.bookmark_folders;
drop policy if exists "bookmark folders self read" on public.bookmark_folders;
create policy "bookmark folders self read" on public.bookmark_folders
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "bookmark folders self insert" on public.bookmark_folders;
create policy "bookmark folders self insert" on public.bookmark_folders
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and public.user_has_entitlement((select auth.uid()), 'bookmark_folders')
  );
drop policy if exists "bookmark folders self update" on public.bookmark_folders;
create policy "bookmark folders self update" on public.bookmark_folders
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and public.user_has_entitlement((select auth.uid()), 'bookmark_folders')
  );
drop policy if exists "bookmark folders self delete" on public.bookmark_folders;
create policy "bookmark folders self delete" on public.bookmark_folders
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "ebook collections self all" on public.ebook_collections;
drop policy if exists "ebook collections self read" on public.ebook_collections;
create policy "ebook collections self read" on public.ebook_collections
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "ebook collections self insert" on public.ebook_collections;
create policy "ebook collections self insert" on public.ebook_collections
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and public.user_has_entitlement((select auth.uid()), 'shelf_collections')
  );
drop policy if exists "ebook collections self update" on public.ebook_collections;
create policy "ebook collections self update" on public.ebook_collections
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and public.user_has_entitlement((select auth.uid()), 'shelf_collections')
  );
drop policy if exists "ebook collections self delete" on public.ebook_collections;
create policy "ebook collections self delete" on public.ebook_collections
  for delete to authenticated using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';

create or replace function public.guard_saved_item_folder()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if new.folder_id is not null and (tg_op = 'INSERT' or new.folder_id is distinct from old.folder_id) then
    if auth.uid() is not null and not public.user_has_entitlement(auth.uid(), 'bookmark_folders') then
      raise exception 'Bookmark folders require Pro.' using errcode = 'P0001';
    end if;
    select user_id into v_owner from public.bookmark_folders where id = new.folder_id;
    if v_owner is null or v_owner <> new.user_id then
      raise exception 'Folder not found.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists home_post_saves_folder_guard on public.home_post_saves;
create trigger home_post_saves_folder_guard before insert or update of folder_id on public.home_post_saves
  for each row execute function public.guard_saved_item_folder();
drop trigger if exists ebook_saves_folder_guard on public.ebook_saves;
create trigger ebook_saves_folder_guard before insert or update of folder_id on public.ebook_saves
  for each row execute function public.guard_saved_item_folder();
drop trigger if exists app_saves_folder_guard on public.app_saves;
create trigger app_saves_folder_guard before insert or update of folder_id on public.app_saves
  for each row execute function public.guard_saved_item_folder();
notify pgrst, 'reload schema';
