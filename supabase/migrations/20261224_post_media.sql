-- Multi-image posts + Suggy media and supporting performance indexes.
-- Idempotent: safe to run more than once.

-- 1) Home posts can carry up to four images and may be image-only.
alter table public.home_posts
  add column if not exists media text[] not null default '{}';

alter table public.home_posts
  drop constraint if exists home_posts_media_count;
alter table public.home_posts
  add constraint home_posts_media_count check (cardinality(media) <= 4);

alter table public.home_posts
  drop constraint if exists home_posts_body_check;
alter table public.home_posts
  add constraint home_posts_body_check check (
    char_length(body) <= 1200
    and (char_length(btrim(body)) >= 1 or cardinality(media) >= 1)
  );

-- 2) Suggy media already exists; cap it at four images.
alter table public.suggies
  drop constraint if exists suggies_media_count;
alter table public.suggies
  add constraint suggies_media_count check (cardinality(coalesce(media, '{}')) <= 4);

-- 3) Media paths must point at the author's own folder:
--    `{user_id}/{uuid}.{ext}` inside the private `post-media` bucket.
--    (Legacy Suggy rows may still contain triple-segment chat-bucket paths;
--    the triggers only fire when media is written.)
create or replace function public.validate_owned_media_paths()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_owner text;
  v_path text;
begin
  if new.media is null then
    return new;
  end if;
  if cardinality(new.media) > 4 then
    raise exception 'Add up to four images.' using errcode = '23514';
  end if;
  if tg_table_name = 'home_posts' then
    v_owner := new.author_id::text;
  else
    v_owner := coalesce(auth.uid(), new.author_id)::text;
  end if;
  if v_owner is null then
    if cardinality(new.media) > 0 then
      raise exception 'Sign in before adding images.' using errcode = '23514';
    end if;
    return new;
  end if;

  foreach v_path in array new.media loop
    if v_path is null
       or v_path !~ '^[0-9a-fA-F-]{36}/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|gif)$'
       or split_part(v_path, '/', 1) <> v_owner then
      raise exception 'Images must be uploaded to your own folder.' using errcode = '23514';
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists home_posts_validate_media on public.home_posts;
create trigger home_posts_validate_media
  before insert or update of media on public.home_posts
  for each row execute function public.validate_owned_media_paths();

drop trigger if exists suggies_validate_media on public.suggies;
create trigger suggies_validate_media
  before insert or update of media on public.suggies
  for each row execute function public.validate_owned_media_paths();

-- 4) Private storage bucket for Home post and Suggy images (5 MB each).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-media',
  'post-media',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "post media upload own" on storage.objects;
create policy "post media upload own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "post media delete own" on storage.objects;
create policy "post media delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'post-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 5) Group chat Create Suggy: accept up to four own-folder images.
create or replace function public.create_group_suggy(
  p_conversation uuid,
  p_title text,
  p_description text,
  p_hashtags text[],
  p_duration_hours int,
  p_media text[] default '{}'
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_group uuid;
  v_title text := btrim(coalesce(p_title, ''));
  v_body text := btrim(coalesce(p_description, ''));
  v_duration int := coalesce(p_duration_hours, 48);
  v_tags text[];
  v_media text[] := coalesce(p_media, '{}'::text[]);
  v_path text;
  v_signal uuid;
  v_system uuid;
  v_card uuid;
begin
  if uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  select group_id into v_group from public.conversations where id = p_conversation;
  if v_group is null then
    raise exception 'Chat not found.' using errcode = 'P0001';
  end if;
  if not public.is_group_member(v_group, uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;
  if char_length(v_title) < 1 then
    raise exception 'Add a title.' using errcode = 'P0001';
  end if;
  if char_length(v_body) < 1 then
    raise exception 'Add the details.' using errcode = 'P0001';
  end if;
  if char_length(v_body) > 4000 then
    raise exception 'That signal is too long.' using errcode = 'P0001';
  end if;
  if v_duration not in (24, 48, 72) then
    raise exception 'Pick a 24, 48 or 72 hour vote.' using errcode = 'P0001';
  end if;
  if cardinality(v_media) > 4 then
    raise exception 'Add up to four images.' using errcode = 'P0001';
  end if;
  foreach v_path in array v_media loop
    if v_path is null
       or v_path !~ '^[0-9a-fA-F-]{36}/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|gif)$'
       or split_part(v_path, '/', 1) <> uid::text then
      raise exception 'Images must be uploaded to your own folder.' using errcode = 'P0001';
    end if;
  end loop;

  select coalesce(array_agg(distinct lower(regexp_replace(tag, '^#+', ''))), '{}')
    into v_tags
    from unnest(coalesce(p_hashtags, '{}'::text[])) as tag
    where btrim(tag) <> '';

  insert into public.suggies (
    group_id, title, description, hashtags, status,
    author_id, media, duration_hours, decide_by
  ) values (
    v_group, v_title, v_body,
    case when array_length(v_tags, 1) > 0 then v_tags else null end,
    'voting', uid,
    v_media,
    v_duration,
    now() + (v_duration || ' hours')::interval
  ) returning id into v_signal;

  select display_name into v_title from public.profiles where id = uid;
  v_title := coalesce(v_title, 'A member');

  insert into public.messages (conversation_id, sender_id, body, kind, meta)
  values (
    p_conversation, uid, v_title || ' suggested a signal', 'system',
    jsonb_build_object('signalId', v_signal, 'event', 'suggy_created')
  ) returning id into v_system;

  insert into public.messages (conversation_id, sender_id, body, kind, meta, pinned_at, pinned_by)
  values (
    p_conversation, uid, '', 'suggy',
    jsonb_build_object('signalId', v_signal),
    now(), uid
  ) returning id into v_card;

  return jsonb_build_object(
    'signal_id', v_signal,
    'system_message_id', v_system,
    'card_message_id', v_card
  );
end;
$$;

grant execute on function public.create_group_suggy(uuid, text, text, text[], int, text[]) to authenticated, service_role;

-- 6) Performance indexes for hot reads.
create index if not exists idx_suggy_saves_user
  on public.suggy_saves(user_id, suggy_id);

create index if not exists idx_home_posts_created_id
  on public.home_posts(created_at desc, id desc);

create index if not exists idx_suggies_created_id
  on public.suggies(created_at desc, id desc);

-- Reload PostgREST schema cache so the new columns are visible immediately.
notify pgrst, 'reload schema';
