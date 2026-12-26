-- Message deletion is limited to the message author (soft-delete for everyone),
-- matching the quick-action menu rule: users cannot delete messages they do not own.
create or replace function public.delete_message(p_message uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_msg public.messages;
begin
  if v_uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;

  select * into v_msg from public.messages where id = p_message for update;
  if not found then
    raise exception 'Message not found.' using errcode = 'P0001';
  end if;

  if not public.is_conversation_member(v_msg.conversation_id, v_uid) then
    raise exception 'You are not a member of this chat.' using errcode = 'P0001';
  end if;
  if v_msg.sender_id <> v_uid then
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
