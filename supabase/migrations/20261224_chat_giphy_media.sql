-- GIPHY GIF/sticker messages store the public GIPHY media URL in attachment_path
-- (nothing is uploaded to the chat bucket). The original insert policy only
-- accepted Storage paths shaped `{conversation_id}/{sender_id}/...`, so allow the
-- known GIPHY hosts for kind = 'gif' while keeping the Storage rule unchanged.
drop policy if exists "messages member insert" on public.messages;
create policy "messages member insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and deleted_at is null
    and public.is_conversation_member(conversation_id, (select auth.uid()))
    and (
      attachment_path is null
      or (
        split_part(attachment_path, '/', 1) = conversation_id::text
        and split_part(attachment_path, '/', 2) = (select auth.uid())::text
        and split_part(attachment_path, '/', 3) <> ''
      )
      or (
        kind = 'gif'
        and attachment_mime in ('image/gif', 'image/webp')
        and attachment_path ~* '^https://(media[0-4]?|i)\.giphy\.com/'
      )
    )
  );
