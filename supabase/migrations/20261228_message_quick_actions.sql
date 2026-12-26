-- WhatsApp-inspired message quick actions.
-- Atomic one-reaction-per-user-per-message setter used by the shared quick
-- action UI. Reuses public.message_reactions and its existing unique key
-- (message_id, user_id, emoji); no duplicate reaction table is created.

create or replace function public.set_message_reaction(
  p_message uuid,
  p_emoji text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
  v_had_same boolean;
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

  select * into v_msg
  from public.messages
  where id = p_message
  for update;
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
  ) into v_had_same;

  -- One reaction per user per message: selecting the same emoji removes it;
  -- selecting a different emoji atomically replaces the previous one.
  delete from public.message_reactions
  where message_id = p_message
    and user_id = v_uid;

  if v_had_same then
    return false;
  end if;

  insert into public.message_reactions(message_id, conversation_id, user_id, emoji)
  values (p_message, v_msg.conversation_id, v_uid, p_emoji)
  on conflict (message_id, user_id, emoji) do update
    set created_at = now();

  return true;
end;
$$;

revoke all on function public.set_message_reaction(uuid, text) from public, anon;
grant execute on function public.set_message_reaction(uuid, text) to authenticated;

-- Realtime is already enabled for message_reactions in 20261129_chat_pass2.sql.
