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
