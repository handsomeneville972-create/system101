-- =========================================================
-- Direct messages: 1:1 conversations beside realtime group chat.
-- Idempotent. Run after schema.sql + 20261221_group_chat.sql.
--
-- Membership is derived from conversations.direct_a / direct_b, so the
-- existing messages, conversation_reads, message_reactions and chat bucket
-- policies keep working unchanged through is_conversation_member().
-- =========================================================

-- 1) Direct pair on conversations ------------------------------------------
alter table public.conversations
  add column if not exists direct_a uuid references public.profiles(id) on delete cascade;
alter table public.conversations
  add column if not exists direct_b uuid references public.profiles(id) on delete cascade;

alter table public.conversations drop constraint if exists conversations_target;
alter table public.conversations
  add constraint conversations_target check (
    (
      kind = 'group'
      and group_id is not null
      and direct_a is null
      and direct_b is null
    )
    or (
      kind = 'direct'
      and group_id is null
      and direct_a is not null
      and direct_b is not null
      and direct_a < direct_b
    )
  );

create unique index if not exists uq_conversations_direct_pair
  on public.conversations(direct_a, direct_b)
  where kind = 'direct';

-- 2) Membership helper now covers both conversation kinds -------------------
create or replace function public.is_conversation_member(cid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversations c
    where c.id = cid
      and uid is not null
      and (
        (
          c.kind = 'group'
          and exists (
            select 1
            from public.group_members m
            where m.group_id = c.group_id
              and m.user_id = uid
          )
        )
        or (
          c.kind = 'direct'
          and (c.direct_a = uid or c.direct_b = uid)
        )
      )
  );
$$;

revoke all on function public.is_conversation_member(uuid, uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;

-- 3) Start (or reopen) a 1:1 conversation ----------------------------------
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

-- 4) Unified inbox RPC (groups + direct) -----------------------------------
-- The return type grows, so the old signature must be dropped first.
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
  unread_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select auth.uid() as uid
  ),
  inbox as (
    select
      c.id as conversation_id,
      'group'::text as kind,
      g.slug as group_slug,
      g.name as group_name,
      g.active as group_active,
      null::uuid as peer_id,
      null::text as peer_username,
      null::text as peer_avatar_url,
      lm.body as last_body,
      (lm.id is not null and lm.attachment_path is not null) as last_has_image,
      coalesce(lp.display_name, lp.username, 'Member') as last_sender,
      lm.created_at as last_at,
      coalesce((
        select count(*)::int
        from public.messages um
        where um.conversation_id = c.id
          and um.sender_id <> me.uid
          and um.deleted_at is null
          and um.created_at > coalesce(r.last_read_at, 'epoch'::timestamptz)
      ), 0) as unread_count
    from me
    join public.conversations c
      on c.kind = 'group'
    join public.groups g on g.id = c.group_id
    join public.group_members gm on gm.group_id = g.id and gm.user_id = me.uid
    left join public.conversation_reads r
      on r.conversation_id = c.id and r.user_id = me.uid
    left join lateral (
      select m.id, m.body, m.attachment_path, m.created_at, m.sender_id
      from public.messages m
      where m.conversation_id = c.id and m.deleted_at is null
      order by m.created_at desc, m.id desc
      limit 1
    ) lm on true
    left join public.profiles lp on lp.id = lm.sender_id

    union all

    select
      c.id as conversation_id,
      'direct'::text as kind,
      null::text as group_slug,
      coalesce(peer.display_name, peer.username, 'Member') as group_name,
      true as group_active,
      peer.id as peer_id,
      peer.username as peer_username,
      peer.avatar_url as peer_avatar_url,
      lm.body as last_body,
      (lm.id is not null and lm.attachment_path is not null) as last_has_image,
      coalesce(lp.display_name, lp.username, 'Member') as last_sender,
      lm.created_at as last_at,
      coalesce((
        select count(*)::int
        from public.messages um
        where um.conversation_id = c.id
          and um.sender_id <> me.uid
          and um.deleted_at is null
          and um.created_at > coalesce(r.last_read_at, 'epoch'::timestamptz)
      ), 0) as unread_count
    from me
    join public.conversations c
      on c.kind = 'direct'
      and (c.direct_a = me.uid or c.direct_b = me.uid)
    join lateral (
      select p.id, p.display_name, p.username, p.avatar_url
      from public.profiles p
      where p.id = case when c.direct_a = me.uid then c.direct_b else c.direct_a end
      limit 1
    ) peer on true
    left join public.conversation_reads r
      on r.conversation_id = c.id and r.user_id = me.uid
    left join lateral (
      select m.id, m.body, m.attachment_path, m.created_at, m.sender_id
      from public.messages m
      where m.conversation_id = c.id and m.deleted_at is null
      order by m.created_at desc, m.id desc
      limit 1
    ) lm on true
    left join public.profiles lp on lp.id = lm.sender_id
  )
  select
    inbox.conversation_id,
    inbox.kind,
    inbox.group_slug,
    inbox.group_name,
    inbox.group_active,
    inbox.peer_id,
    inbox.peer_username,
    inbox.peer_avatar_url,
    inbox.last_body,
    inbox.last_has_image,
    inbox.last_sender,
    inbox.last_at,
    inbox.unread_count
  from inbox
  where (select uid from me) is not null
  order by inbox.last_at desc nulls last, inbox.group_name asc;
$$;

revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

-- 5) Pins: leader in groups, either participant in direct chats -----------
create or replace function public.pin_message(p_message uuid, p_pinned boolean)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_kind text;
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

  select c.kind into v_kind
  from public.conversations c
  where c.id = v_msg.conversation_id;

  if v_kind = 'group' then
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
  else
    if not public.is_conversation_member(v_msg.conversation_id, v_uid) then
      raise exception 'You are not a member of this chat.' using errcode = 'P0001';
    end if;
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

notify pgrst, 'reload schema';
