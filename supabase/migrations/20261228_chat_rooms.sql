-- =========================================================
-- Chat Rooms: shared Discord-style text + voice rooms for
-- 1:1 Messages conversations and Group Chat groups.
-- Idempotent. Run after 20261228_message_quick_actions.sql.
-- =========================================================

-- 1) Core tables -----------------------------------------------------------

create table if not exists public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  parent_type text not null check (parent_type in ('conversation','group')),
  parent_id uuid not null,
  section text not null check (section in ('text','voice')),
  emoji text not null check (char_length(emoji) between 1 and 16),
  name text not null check (char_length(name) between 1 and 24),
  purpose text check (purpose is null or char_length(purpose) <= 120),
  position integer not null default 0,
  created_by uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active','paused','deleted')),
  is_main boolean not null default false,
  visibility text not null default 'public' check (visibility in ('public','private')),
  allowed_member_ids uuid[] not null default '{}'::uuid[],
  paused_by uuid references public.profiles(id) on delete set null,
  paused_at timestamptz,
  deleted_by uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chat_rooms_main_public check (not is_main or visibility = 'public')
);

create unique index if not exists uq_chat_rooms_main
  on public.chat_rooms(parent_type, parent_id) where is_main;
create unique index if not exists uq_chat_rooms_active_name
  on public.chat_rooms(parent_type, parent_id, lower(emoji), lower(name))
  where status <> 'deleted';
create index if not exists idx_chat_rooms_parent
  on public.chat_rooms(parent_type, parent_id, section, position, created_at);
create index if not exists idx_chat_rooms_parent_id
  on public.chat_rooms(parent_id);

create table if not exists public.chat_room_state (
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  unread_count integer not null default 0 check (unread_count >= 0),
  last_read_at timestamptz,
  notification_level text not null default 'all'
    check (notification_level in ('all','mentions','nothing','mute')),
  hidden boolean not null default false,
  new_badge boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists idx_chat_room_state_user
  on public.chat_room_state(user_id, hidden);

create table if not exists public.chat_room_parent_state (
  parent_type text not null check (parent_type in ('conversation','group')),
  parent_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_room_id uuid references public.chat_rooms(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (parent_type, parent_id, user_id)
);

create table if not exists public.chat_room_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  name text not null check (char_length(name) between 1 and 24),
  section text not null check (section in ('text','voice')),
  purpose text check (purpose is null or char_length(purpose) <= 120),
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  decline_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_room_id uuid references public.chat_rooms(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_chat_room_requests_group
  on public.chat_room_requests(group_id, status, created_at desc);
create unique index if not exists uq_chat_room_requests_pending
  on public.chat_room_requests(group_id, requester_id, lower(emoji), lower(name))
  where status = 'pending';

create table if not exists public.chat_room_voice_presence (
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  mic_on boolean not null default true,
  camera_on boolean not null default false,
  screen_sharing boolean not null default false,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists idx_chat_room_voice_presence_room
  on public.chat_room_voice_presence(room_id);

-- 2) Helpers ---------------------------------------------------------------

create or replace function public.chat_room_limit()
returns integer language sql immutable as $$ select 30 $$;

create or replace function public.chat_room_is_admin(
  p_parent_type text,
  p_parent_id uuid,
  p_user uuid
) returns boolean language sql stable security definer set search_path = public as $$
  select case
    when p_user is null then false
    when p_parent_type = 'conversation' then public.is_conversation_member(p_parent_id, p_user)
    when p_parent_type = 'group' then exists (
      select 1
      from public.group_members gm
      where gm.group_id = p_parent_id
        and gm.user_id = p_user
        and gm.role in ('leader','admin')
    )
    else false
  end;
$$;

create or replace function public.chat_room_can_view(
  r public.chat_rooms,
  p_user uuid
) returns boolean language sql stable security definer set search_path = public as $$
  select case
    when p_user is null or r.id is null then false
    when r.parent_type = 'conversation' then
      public.is_conversation_member(r.parent_id, p_user)
      and (
        r.status <> 'deleted'
        or r.created_by = p_user
        or true
      )
    when r.parent_type = 'group' then
      exists (
        select 1 from public.group_members gm
        where gm.group_id = r.parent_id and gm.user_id = p_user
      )
      and (
        (r.status = 'deleted' and (
          r.created_by = p_user or public.chat_room_is_admin('group', r.parent_id, p_user)
        ))
        or (
          r.status <> 'deleted'
          and (
            r.visibility = 'public'
            or r.created_by = p_user
            or p_user = any(r.allowed_member_ids)
            or public.chat_room_is_admin('group', r.parent_id, p_user)
          )
        )
      )
    else false
  end;
$$;

create or replace function public.chat_room_conversation_id(
  p_parent_type text,
  p_parent_id uuid
) returns uuid language sql stable security definer set search_path = public as $$
  select case
    when p_parent_type = 'conversation' then (
      select c.id from public.conversations c where c.id = p_parent_id limit 1
    )
    when p_parent_type = 'group' then (
      select c.id from public.conversations c where c.group_id = p_parent_id limit 1
    )
    else null
  end;
$$;

create or replace function public.chat_room_visible_id(p_room uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chat_rooms r
    where r.id = p_room
      and r.status <> 'deleted'
      and public.chat_room_can_view(r, p_user)
  );
$$;

revoke all on function public.chat_room_limit() from public, anon;
revoke all on function public.chat_room_is_admin(text, uuid, uuid) from public, anon;
revoke all on function public.chat_room_can_view(public.chat_rooms, uuid) from public, anon;
revoke all on function public.chat_room_conversation_id(text, uuid) from public, anon;
revoke all on function public.chat_room_visible_id(uuid, uuid) from public, anon;
grant execute on function public.chat_room_limit() to authenticated, service_role;
grant execute on function public.chat_room_is_admin(text, uuid, uuid) to authenticated, service_role;
grant execute on function public.chat_room_can_view(public.chat_rooms, uuid) to authenticated, service_role;
grant execute on function public.chat_room_conversation_id(text, uuid) to authenticated, service_role;
grant execute on function public.chat_room_visible_id(uuid, uuid) to authenticated, service_role;

-- 3) Messages room_id + backfill Main -------------------------------------

alter table public.messages
  add column if not exists room_id uuid references public.chat_rooms(id) on delete set null;
create index if not exists idx_messages_room_cursor
  on public.messages(room_id, created_at desc, id desc);

create or replace function public.ensure_main_chat_room(p_conversation uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_conv public.conversations;
  v_creator uuid;
  v_room uuid;
begin
  select * into v_conv from public.conversations where id = p_conversation;
  if not found then return null; end if;

  if v_conv.kind = 'direct' then
    v_creator := coalesce(v_conv.direct_a, v_conv.direct_b);
  else
    select coalesce(g.leader_id, (
      select gm.user_id from public.group_members gm
      where gm.group_id = v_conv.group_id
      order by gm.joined_at nulls last, gm.user_id
      limit 1
    ))
    into v_creator
    from public.groups g where g.id = v_conv.group_id;
  end if;
  if v_creator is null then return null; end if;

  select id into v_room
  from public.chat_rooms
  where parent_type = case when v_conv.kind = 'direct' then 'conversation' else 'group' end
    and parent_id = case when v_conv.kind = 'direct' then v_conv.id else v_conv.group_id end
    and is_main;

  if v_room is null then
    insert into public.chat_rooms (
      parent_type, parent_id, section, emoji, name, position,
      created_by, is_main, status, visibility
    ) values (
      case when v_conv.kind = 'direct' then 'conversation' else 'group' end,
      case when v_conv.kind = 'direct' then v_conv.id else v_conv.group_id end,
      'text', '💬', 'Main', 0, v_creator, true, 'active', 'public'
    )
    on conflict do nothing
    returning id into v_room;

    if v_room is null then
      select id into v_room from public.chat_rooms
      where parent_type = case when v_conv.kind = 'direct' then 'conversation' else 'group' end
        and parent_id = case when v_conv.kind = 'direct' then v_conv.id else v_conv.group_id end
        and is_main;
    end if;
  end if;

  update public.messages
  set room_id = v_room
  where conversation_id = p_conversation and room_id is null;

  return v_room;
end;
$$;

revoke all on function public.ensure_main_chat_room(uuid) from public, anon;
grant execute on function public.ensure_main_chat_room(uuid) to authenticated, service_role;

create or replace function public.create_group_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_conv uuid;
begin
  insert into public.conversations(kind, group_id)
  values ('group', new.id)
  on conflict do nothing;
  select id into v_conv from public.conversations where group_id = new.id limit 1;
  if v_conv is not null then
    perform public.ensure_main_chat_room(v_conv);
  end if;
  return new;
end;
$$;

create or replace function public.ensure_conversation_main_room()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.ensure_main_chat_room(new.id);
  return new;
end;
$$;

drop trigger if exists conversations_create_main_room on public.conversations;
create trigger conversations_create_main_room
  after insert on public.conversations
  for each row execute function public.ensure_conversation_main_room();

-- Backfill every existing conversation and move its messages into Main.
do $$
declare
  r record;
begin
  for r in select id from public.conversations loop
    perform public.ensure_main_chat_room(r.id);
  end loop;
end;
$$;

-- Main rooms can never be private or deleted. A paused Main stays readable.
create or replace function public.chat_room_guard_main()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_parent_exists boolean := false;
begin
  if tg_op = 'DELETE' then
    if old.is_main then
      if old.parent_type = 'conversation' then
        select exists (select 1 from public.conversations where id = old.parent_id) into v_parent_exists;
      else
        select exists (select 1 from public.groups where id = old.parent_id) into v_parent_exists;
      end if;
      -- Cascades after the parent conversation/group (or its owner) is removed
      -- must be able to clean up Main; a live parent still protects Main.
      if v_parent_exists then
        raise exception 'Main room cannot be deleted.' using errcode = 'P0001';
      end if;
    end if;
    return old;
  end if;
  if new.is_main then
    new.visibility := 'public';
    new.allowed_member_ids := '{}'::uuid[];
    if tg_op = 'UPDATE' then
      if old.is_main and new.status = 'deleted' then
        raise exception 'Main room cannot be deleted.' using errcode = 'P0001';
      end if;
      if old.is_main and (new.parent_type <> old.parent_type or new.parent_id <> old.parent_id) then
        raise exception 'Main room cannot move.' using errcode = 'P0001';
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists chat_rooms_guard_main on public.chat_rooms;
create trigger chat_rooms_guard_main
  before insert or update or delete on public.chat_rooms
  for each row execute function public.chat_room_guard_main();

-- Remove room rows when their parent conversation/group is deleted.
create or replace function public.chat_rooms_cleanup_parent()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'conversations' then
    delete from public.chat_rooms where parent_type = 'conversation' and parent_id = old.id;
    delete from public.chat_room_parent_state where parent_type = 'conversation' and parent_id = old.id;
  else
    delete from public.chat_rooms where parent_type = 'group' and parent_id = old.id;
    delete from public.chat_room_parent_state where parent_type = 'group' and parent_id = old.id;
  end if;
  return old;
end;
$$;

drop trigger if exists conversations_cleanup_chat_rooms on public.conversations;
create trigger conversations_cleanup_chat_rooms
  after delete on public.conversations
  for each row execute function public.chat_rooms_cleanup_parent();

drop trigger if exists groups_cleanup_chat_rooms on public.groups;
create trigger groups_cleanup_chat_rooms
  after delete on public.groups
  for each row execute function public.chat_rooms_cleanup_parent();

-- Assign new messages to Main when no room is supplied and validate room.
create or replace function public.messages_room_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r public.chat_rooms;
  v_conv uuid;
  v_uid uuid := auth.uid();
begin
  if new.room_id is null then
    select cr.id into new.room_id
    from public.chat_rooms cr
    join public.conversations c on (
      (cr.parent_type = 'conversation' and cr.parent_id = c.id)
      or (cr.parent_type = 'group' and cr.parent_id = c.group_id)
    )
    where c.id = new.conversation_id and cr.is_main
    limit 1;
  end if;

  if new.room_id is not null then
    select * into r from public.chat_rooms where id = new.room_id;
    if not found then
      raise exception 'Room not found.' using errcode = 'P0001';
    end if;
    v_conv := public.chat_room_conversation_id(r.parent_type, r.parent_id);
    if v_conv is distinct from new.conversation_id then
      raise exception 'That room belongs to another chat.' using errcode = 'P0001';
    end if;
    if r.status = 'deleted' then
      raise exception 'This room was deleted.' using errcode = 'P0001';
    end if;
    if new.kind <> 'system' and v_uid is not null then
      if r.status = 'paused' then
        raise exception 'This room is paused.' using errcode = 'P0001';
      end if;
      if not public.chat_room_can_view(r, v_uid) then
        raise exception 'That room is not available.' using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists messages_room_guard on public.messages;
create trigger messages_room_guard
  before insert on public.messages
  for each row execute function public.messages_room_guard();

-- Increment per-room unread counters for everyone who can see the room.
create or replace function public.messages_room_unread()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r public.chat_rooms;
  c public.conversations;
  uid uuid;
begin
  if new.room_id is null or new.kind = 'system' or new.deleted_at is not null then
    return new;
  end if;
  select * into r from public.chat_rooms where id = new.room_id;
  if not found then return new; end if;
  select * into c from public.conversations where id = new.conversation_id;
  if not found then return new; end if;

  if c.kind = 'direct' then
    foreach uid in array array[c.direct_a, c.direct_b] loop
      if uid is not null and uid <> new.sender_id and public.chat_room_can_view(r, uid) then
        insert into public.chat_room_state(room_id, user_id, unread_count)
        values (new.room_id, uid, 1)
        on conflict (room_id, user_id) do update
          set unread_count = case when public.chat_room_state.hidden then 0
                                  else public.chat_room_state.unread_count + 1 end,
              updated_at = now();
      end if;
    end loop;
  else
    for uid in select gm.user_id from public.group_members gm where gm.group_id = c.group_id loop
      if uid <> new.sender_id and public.chat_room_can_view(r, uid) then
        insert into public.chat_room_state(room_id, user_id, unread_count)
        values (new.room_id, uid, 1)
        on conflict (room_id, user_id) do update
          set unread_count = case when public.chat_room_state.hidden then 0
                                  else public.chat_room_state.unread_count + 1 end,
              updated_at = now();
      end if;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists messages_room_unread on public.messages;
create trigger messages_room_unread
  after insert on public.messages
  for each row execute function public.messages_room_unread();

-- 4) RLS + grants ----------------------------------------------------------

alter table public.chat_rooms enable row level security;
alter table public.chat_room_state enable row level security;
alter table public.chat_room_parent_state enable row level security;
alter table public.chat_room_requests enable row level security;
alter table public.chat_room_voice_presence enable row level security;

drop policy if exists "chat rooms visible" on public.chat_rooms;
create policy "chat rooms visible" on public.chat_rooms
  for select to authenticated
  using (public.chat_room_can_view(chat_rooms, (select auth.uid())));

drop policy if exists "chat room state own" on public.chat_room_state;
create policy "chat room state own" on public.chat_room_state
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "chat room parent state own" on public.chat_room_parent_state;
create policy "chat room parent state own" on public.chat_room_parent_state
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "chat room requests read" on public.chat_room_requests;
create policy "chat room requests read" on public.chat_room_requests
  for select to authenticated
  using (
    requester_id = (select auth.uid())
    or public.chat_room_is_admin('group', group_id, (select auth.uid()))
  );

drop policy if exists "chat room voice presence read" on public.chat_room_voice_presence;
create policy "chat room voice presence read" on public.chat_room_voice_presence
  for select to authenticated
  using (public.chat_room_visible_id(room_id, (select auth.uid())));

revoke all on public.chat_rooms from anon, authenticated;
revoke all on public.chat_room_state from anon, authenticated;
revoke all on public.chat_room_parent_state from anon, authenticated;
revoke all on public.chat_room_requests from anon, authenticated;
revoke all on public.chat_room_voice_presence from anon, authenticated;
grant select on public.chat_rooms to authenticated;
grant select on public.chat_room_state to authenticated;
grant select on public.chat_room_parent_state to authenticated;
grant select on public.chat_room_requests to authenticated;
grant select on public.chat_room_voice_presence to authenticated;
grant all on public.chat_rooms to service_role;
grant all on public.chat_room_state to service_role;
grant all on public.chat_room_parent_state to service_role;
grant all on public.chat_room_requests to service_role;
grant all on public.chat_room_voice_presence to service_role;

-- Messages are only readable when the room is visible to the viewer.
drop policy if exists "messages member read" on public.messages;
create policy "messages member read" on public.messages
  for select to authenticated
  using (
    public.is_conversation_member(conversation_id, (select auth.uid()))
    and (
      room_id is null
      or public.chat_room_visible_id(room_id, (select auth.uid()))
    )
  );

-- 5) Room-aware RPCs -------------------------------------------------------

create or replace function public.mark_chat_room_read(p_room uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_room public.chat_rooms;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  select * into v_room from public.chat_rooms where id = p_room;
  if not found or v_room.status = 'deleted' or not public.chat_room_can_view(v_room, v_uid) then
    raise exception 'Room not found.' using errcode = 'P0001';
  end if;

  insert into public.chat_room_state(room_id, user_id, unread_count, last_read_at, new_badge, updated_at)
  values (p_room, v_uid, 0, now(), false, now())
  on conflict (room_id, user_id) do update
    set unread_count = 0,
        last_read_at = greatest(coalesce(public.chat_room_state.last_read_at, 'epoch'::timestamptz), excluded.last_read_at),
        new_badge = false,
        updated_at = now();

  insert into public.chat_room_parent_state(parent_type, parent_id, user_id, last_room_id, updated_at)
  values (v_room.parent_type, v_room.parent_id, v_uid, p_room, now())
  on conflict (parent_type, parent_id, user_id) do update
    set last_room_id = excluded.last_room_id,
        updated_at = now();
end;
$$;

revoke all on function public.mark_chat_room_read(uuid) from public, anon;
grant execute on function public.mark_chat_room_read(uuid) to authenticated, service_role;

create or replace function public.unread_message_count()
returns int language sql stable security invoker set search_path = public as $$
  select coalesce(sum(s.unread_count), 0)::int
  from public.chat_room_state s
  join public.chat_rooms r on r.id = s.room_id
  where s.user_id = (select auth.uid())
    and s.hidden = false
    and r.status <> 'deleted'
    and public.chat_room_can_view(r, (select auth.uid()));
$$;

revoke all on function public.unread_message_count() from public, anon;
grant execute on function public.unread_message_count() to authenticated;

-- edit_message rejects paused rooms.
create or replace function public.edit_message(p_message uuid, p_body text)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_room public.chat_rooms;
  v_body text := btrim(coalesce(p_body, ''));
  v_edited timestamptz;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  select * into v_msg from public.messages where id = p_message for update;
  if not found then raise exception 'Message not found.' using errcode = 'P0001'; end if;
  if v_msg.deleted_at is not null then raise exception 'This message was removed.' using errcode = 'P0001'; end if;
  if v_msg.sender_id <> v_uid then raise exception 'You can only edit your own messages.' using errcode = 'P0001'; end if;
  if v_msg.room_id is not null then
    select * into v_room from public.chat_rooms where id = v_msg.room_id;
    if v_room.status = 'paused' then raise exception 'This room is paused.' using errcode = 'P0001'; end if;
    if not public.chat_room_can_view(v_room, v_uid) then raise exception 'Room not found.' using errcode = 'P0001'; end if;
  end if;
  if char_length(v_body) > 4000 then
    raise exception 'Messages are limited to 4,000 characters.' using errcode = 'P0001';
  end if;
  if char_length(v_body) = 0 and v_msg.attachment_path is null then
    raise exception 'Write something before saving.' using errcode = 'P0001';
  end if;
  update public.messages set body = v_body, edited_at = now()
  where id = p_message returning edited_at into v_edited;
  return v_edited;
end;
$$;

-- set_message_reaction rejects paused/invisible rooms.
create or replace function public.set_message_reaction(p_message uuid, p_emoji text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_room public.chat_rooms;
  v_had_same boolean;
begin
  if v_uid is null then raise exception 'Please sign in.' using errcode = 'P0001'; end if;
  if p_emoji is null or char_length(p_emoji) < 1 or char_length(p_emoji) > 16 or p_emoji ~ '^\s*$' then
    raise exception 'That reaction is not valid.' using errcode = 'P0001';
  end if;
  select * into v_msg from public.messages where id = p_message for update;
  if not found or v_msg.deleted_at is not null then raise exception 'Message not found.' using errcode = 'P0001'; end if;
  if not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;
  if v_msg.room_id is not null then
    select * into v_room from public.chat_rooms where id = v_msg.room_id;
    if v_room.status = 'paused' then raise exception 'This room is paused.' using errcode = 'P0001'; end if;
    if not public.chat_room_can_view(v_room, v_uid) then raise exception 'Message not found.' using errcode = 'P0001'; end if;
  end if;
  select exists (
    select 1 from public.message_reactions
    where message_id = p_message and user_id = v_uid and emoji = p_emoji
  ) into v_had_same;
  delete from public.message_reactions where message_id = p_message and user_id = v_uid;
  if v_had_same then return false; end if;
  insert into public.message_reactions(message_id, conversation_id, user_id, emoji)
  values (p_message, v_msg.conversation_id, v_uid, p_emoji)
  on conflict (message_id, user_id, emoji) do update set created_at = now();
  return true;
end;
$$;

-- toggle_message_reaction rejects paused/invisible rooms.
create or replace function public.toggle_message_reaction(p_message uuid, p_emoji text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_room public.chat_rooms;
  v_exists boolean;
begin
  if v_uid is null then raise exception 'Please sign in.' using errcode = 'P0001'; end if;
  if p_emoji is null or char_length(p_emoji) < 1 or char_length(p_emoji) > 16 or p_emoji ~ '^\s*$' then
    raise exception 'That reaction is not valid.' using errcode = 'P0001';
  end if;
  select * into v_msg from public.messages where id = p_message;
  if not found or v_msg.deleted_at is not null then raise exception 'Message not found.' using errcode = 'P0001'; end if;
  if not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;
  if v_msg.room_id is not null then
    select * into v_room from public.chat_rooms where id = v_msg.room_id;
    if v_room.status = 'paused' then raise exception 'This room is paused.' using errcode = 'P0001'; end if;
    if not public.chat_room_can_view(v_room, v_uid) then raise exception 'Message not found.' using errcode = 'P0001'; end if;
  end if;
  select exists (
    select 1 from public.message_reactions
    where message_id = p_message and user_id = v_uid and emoji = p_emoji
  ) into v_exists;
  if v_exists then
    delete from public.message_reactions where message_id = p_message and user_id = v_uid and emoji = p_emoji;
    return false;
  end if;
  insert into public.message_reactions(message_id, conversation_id, user_id, emoji)
  values (p_message, v_msg.conversation_id, v_uid, p_emoji);
  return true;
end;
$$;

revoke all on function public.edit_message(uuid, text) from public, anon;
grant execute on function public.edit_message(uuid, text) to authenticated;
revoke all on function public.set_message_reaction(uuid, text) from public, anon;
grant execute on function public.set_message_reaction(uuid, text) to authenticated;
revoke all on function public.toggle_message_reaction(uuid, text) from public, anon;
grant execute on function public.toggle_message_reaction(uuid, text) to authenticated;

-- 6) Unified inbox/list RPC with room preview + total unread ----------------

drop function if exists public.my_conversations();

create function public.my_conversations()
returns table(
  conversation_id uuid,
  kind text,
  group_slug text,
  group_name text,
  group_active boolean,
  peer_id uuid,
  peer_username text,
  peer_avatar_url text,
  last_body text,
  last_has_image boolean,
  last_sender text,
  last_at timestamptz,
  unread_count integer,
  last_room_id uuid,
  last_room_emoji text,
  last_room_name text,
  total_unread integer
)
language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  convo as (
    select c.id as conversation_id, c.kind, c.group_id, c.direct_a, c.direct_b,
           g.slug as group_slug, g.name as group_name, g.active as group_active,
           case when c.kind = 'direct' then
             case when c.direct_a = me.uid then c.direct_b else c.direct_a end
           end as peer_id
    from public.conversations c
    left join public.groups g on g.id = c.group_id
    cross join me
    where me.uid is not null
      and (
        (c.kind = 'group' and exists (
          select 1 from public.group_members gm
          where gm.group_id = c.group_id and gm.user_id = me.uid
        ))
        or (c.kind = 'direct' and (c.direct_a = me.uid or c.direct_b = me.uid))
      )
  ),
  visible_rooms as (
    select r.*, cv.conversation_id
    from public.chat_rooms r
    join convo cv on (
      (r.parent_type = 'conversation' and r.parent_id = cv.conversation_id)
      or (r.parent_type = 'group' and r.parent_id = cv.group_id)
    )
    cross join me
    where r.status <> 'deleted'
      and public.chat_room_can_view(r, me.uid)
      and not exists (
        select 1 from public.chat_room_state hs
        where hs.room_id = r.id and hs.user_id = me.uid and hs.hidden = true
      )
  ),
  latest as (
    select distinct on (vr.conversation_id)
      vr.conversation_id, m.id, m.body, m.attachment_path, m.created_at, m.sender_id,
      vr.id as room_id, vr.emoji, vr.name as room_name
    from visible_rooms vr
    join public.messages m on m.room_id = vr.id
    where m.deleted_at is null
    order by vr.conversation_id, m.created_at desc, m.id desc
  ),
  totals as (
    select vr.conversation_id,
           coalesce(sum(case when s.hidden then 0 else s.unread_count end), 0)::int as unread
    from visible_rooms vr
    left join public.chat_room_state s
      on s.room_id = vr.id and s.user_id = (select uid from me)
    group by vr.conversation_id
  )
  select
    cv.conversation_id,
    cv.kind,
    cv.group_slug,
    case when cv.kind = 'group' then cv.group_name
         else coalesce(peer.display_name, peer.username, 'Member') end as group_name,
    cv.group_active,
    cv.peer_id,
    peer.username,
    peer.avatar_url,
    lm.body,
    (lm.id is not null and lm.attachment_path is not null),
    coalesce(lp.display_name, lp.username, 'Member'),
    lm.created_at,
    coalesce(t.unread, 0),
    lm.room_id,
    lm.emoji,
    lm.room_name,
    coalesce(t.unread, 0)
  from convo cv
  left join lateral (
    select p.id, p.display_name, p.username, p.avatar_url
    from public.profiles p where p.id = cv.peer_id limit 1
  ) peer on true
  left join latest lm on lm.conversation_id = cv.conversation_id
  left join public.profiles lp on lp.id = lm.sender_id
  left join totals t on t.conversation_id = cv.conversation_id
  order by lm.created_at desc nulls last,
    case when cv.kind = 'group' then cv.group_name else coalesce(peer.display_name, peer.username, '') end asc;
$$;

revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

-- 7) Realtime --------------------------------------------------------------

alter table public.chat_rooms replica identity full;
alter table public.chat_room_state replica identity full;
alter table public.chat_room_requests replica identity full;
alter table public.chat_room_voice_presence replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_rooms') then
      alter publication supabase_realtime add table public.chat_rooms;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_room_state') then
      alter publication supabase_realtime add table public.chat_room_state;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_room_requests') then
      alter publication supabase_realtime add table public.chat_room_requests;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_room_voice_presence') then
      alter publication supabase_realtime add table public.chat_room_voice_presence;
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
