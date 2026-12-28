-- Messaging experience upgrade: persisted conversation organization,
-- server-enforced blocks, and configurable edit windows.
-- Idempotent. Run after 20261228_chat_rooms.sql + 20261227_calls.sql.

-- 1) Per-user conversation preferences (pin, favorite, archive, mute, unread)
create table if not exists public.conversation_preferences (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  pinned boolean not null default false,
  favorite boolean not null default false,
  archived boolean not null default false,
  muted boolean not null default false,
  marked_unread boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists idx_conversation_preferences_user
  on public.conversation_preferences(user_id, archived, pinned, favorite);

alter table public.conversation_preferences enable row level security;

drop policy if exists "conversation preferences self read" on public.conversation_preferences;
create policy "conversation preferences self read" on public.conversation_preferences
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and public.is_conversation_member(conversation_id, (select auth.uid()))
  );

drop policy if exists "conversation preferences self insert" on public.conversation_preferences;
create policy "conversation preferences self insert" on public.conversation_preferences
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_conversation_member(conversation_id, (select auth.uid()))
  );

drop policy if exists "conversation preferences self update" on public.conversation_preferences;
create policy "conversation preferences self update" on public.conversation_preferences
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and public.is_conversation_member(conversation_id, (select auth.uid()))
  )
  with check (
    user_id = (select auth.uid())
    and public.is_conversation_member(conversation_id, (select auth.uid()))
  );

revoke all on public.conversation_preferences from anon, authenticated;
grant select, insert, update on public.conversation_preferences to authenticated;
grant all on public.conversation_preferences to service_role;

-- 2) User blocks (direct-message enforcement + inbox state)
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_not_self check (blocker_id <> blocked_id)
);

create index if not exists idx_user_blocks_blocked on public.user_blocks(blocked_id);

alter table public.user_blocks enable row level security;

drop policy if exists "user blocks self read" on public.user_blocks;
create policy "user blocks self read" on public.user_blocks
  for select to authenticated using (blocker_id = (select auth.uid()));

drop policy if exists "user blocks self insert" on public.user_blocks;
create policy "user blocks self insert" on public.user_blocks
  for insert to authenticated with check (blocker_id = (select auth.uid()));

drop policy if exists "user blocks self delete" on public.user_blocks;
create policy "user blocks self delete" on public.user_blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));

revoke all on public.user_blocks from anon, authenticated;
grant select, insert, delete on public.user_blocks to authenticated;
grant all on public.user_blocks to service_role;

create or replace function public.enforce_direct_message_block()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_a uuid;
  v_b uuid;
  v_peer uuid;
begin
  select direct_a, direct_b into v_a, v_b
  from public.conversations
  where id = new.conversation_id and kind = 'direct';
  if v_a is null or v_b is null then
    return new;
  end if;
  v_peer := case when v_a = new.sender_id then v_b else v_a end;
  if exists (
    select 1 from public.user_blocks
    where (blocker_id = new.sender_id and blocked_id = v_peer)
       or (blocker_id = v_peer and blocked_id = new.sender_id)
  ) then
    raise exception 'You cannot message this member.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_block_guard on public.messages;
create trigger messages_block_guard
  before insert on public.messages
  for each row execute function public.enforce_direct_message_block();

revoke all on function public.enforce_direct_message_block() from public, anon, authenticated;
grant execute on function public.enforce_direct_message_block() to service_role;

-- Blocked pairs cannot reopen/create a direct conversation from either side.
create or replace function public.get_or_create_direct_conversation(p_peer uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_conversation uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  if p_peer is null or p_peer = v_uid then
    raise exception 'Choose another member.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_peer) then
    raise exception 'Member not found.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.user_blocks
    where (blocker_id = v_uid and blocked_id = p_peer)
       or (blocker_id = p_peer and blocked_id = v_uid)
  ) then
    raise exception 'You cannot message this member.' using errcode = 'P0001';
  end if;

  v_a := least(v_uid, p_peer);
  v_b := greatest(v_uid, p_peer);

  select id into v_conversation
  from public.conversations
  where kind = 'direct' and direct_a = v_a and direct_b = v_b;

  if v_conversation is not null then
    return v_conversation;
  end if;

  begin
    insert into public.conversations(kind, group_id, direct_a, direct_b)
    values ('direct', null, v_a, v_b)
    returning id into v_conversation;
  exception when unique_violation then
    select id into v_conversation
    from public.conversations
    where kind = 'direct' and direct_a = v_a and direct_b = v_b;
    if v_conversation is null then
      raise;
    end if;
  end;

  return v_conversation;
end;
$$;

revoke all on function public.get_or_create_direct_conversation(uuid) from public, anon;
grant execute on function public.get_or_create_direct_conversation(uuid) to authenticated, service_role;

-- 3) Configurable edit window (default 15 minutes; server-enforced)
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
  -- Backstop for direct PostgREST RPC calls; the app enforces
  -- CHAT_EDIT_WINDOW_MINUTES (default 15, capped at 15) before calling this.
  if v_msg.created_at < now() - interval '15 minutes' then
    raise exception 'Messages can only be edited within 15 minutes.' using errcode = 'P0001';
  end if;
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

revoke all on function public.edit_message(uuid, text) from public, anon;
grant execute on function public.edit_message(uuid, text) to authenticated;

-- 4) Reaction block enforcement (direct conversations)
create or replace function public.enforce_direct_reaction_block()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_a uuid;
  v_b uuid;
  v_peer uuid;
begin
  select c.direct_a, c.direct_b into v_a, v_b
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  where m.id = new.message_id and c.kind = 'direct';
  if v_a is null or v_b is null then
    return new;
  end if;
  v_peer := case when v_a = new.user_id then v_b else v_a end;
  if exists (
    select 1 from public.user_blocks
    where (blocker_id = new.user_id and blocked_id = v_peer)
       or (blocker_id = v_peer and blocked_id = new.user_id)
  ) then
    raise exception 'You cannot message this member.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists message_reactions_block_guard on public.message_reactions;
create trigger message_reactions_block_guard
  before insert on public.message_reactions
  for each row execute function public.enforce_direct_reaction_block();

revoke all on function public.enforce_direct_reaction_block() from public, anon, authenticated;
grant execute on function public.enforce_direct_reaction_block() to service_role;

notify pgrst, 'reload schema';
