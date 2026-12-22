-- =========================================================
-- Group chat: typed messages, Suggy voting, group shelf & mutes.
-- Idempotent. Run after schema.sql + 20261221_suggy_showcase.sql.
-- =========================================================

-- 1) Typed chat messages --------------------------------------------------
alter table public.messages
  add column if not exists kind text not null default 'text';
alter table public.messages
  add column if not exists meta jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'messages_kind_check'
  ) then
    alter table public.messages
      add constraint messages_kind_check check (
        kind in ('text','image','gif','pdf','suggy','book','group_invite','system')
      );
  end if;
end;
$$;

drop index if exists public.idx_messages_conversation_cursor;
create index if not exists idx_messages_conversation_cursor
  on public.messages(conversation_id, created_at desc, id desc);

-- System and rich cards may have no body text. PDF attachments are allowed.
alter table public.messages drop constraint if exists messages_payload;
alter table public.messages
  add constraint messages_payload check (
    deleted_at is not null
    or char_length(btrim(body)) > 0
    or attachment_path is not null
    or kind in ('system','suggy','book','group_invite')
  );

alter table public.messages drop constraint if exists messages_attachment;
alter table public.messages
  add constraint messages_attachment check (
    attachment_path is null
    or (
      attachment_mime is not null
      and attachment_bytes is not null
      and (
        (
          attachment_mime in ('image/jpeg','image/png','image/webp','image/gif')
          and attachment_bytes between 1 and 5242880
        )
        or (
          attachment_mime = 'application/pdf'
          and attachment_bytes between 1 and 10485760
        )
      )
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat',
  'chat',
  false,
  10485760,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2) Suggy extensions -----------------------------------------------------
alter table public.suggies
  add column if not exists author_id uuid references public.profiles(id) on delete set null;
alter table public.suggies
  add column if not exists media text[] not null default '{}';
alter table public.suggies
  add column if not exists duration_hours int not null default 48;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'suggies_duration_check'
  ) then
    alter table public.suggies
      add constraint suggies_duration_check check (duration_hours in (24, 48, 72));
  end if;
end;
$$;

update public.suggies s
  set author_id = g.leader_id
  from public.groups g
  where g.id = s.group_id and s.author_id is null;

create index if not exists idx_suggies_group_status
  on public.suggies(group_id, status, created_at desc);

alter table public.suggy_votes
  add column if not exists reason text;

-- The author of a signal never votes on it, and late votes stop at the deadline.
create or replace function public.guard_suggy_vote()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  s public.suggies;
begin
  select * into s from public.suggies where id = new.suggy_id;
  if not found then
    raise exception 'Signal not found.' using errcode = 'P0001';
  end if;
  if s.author_id is not null and s.author_id = new.voter_id then
    raise exception 'You cannot vote on your own signal.' using errcode = 'P0001';
  end if;
  if s.decide_by is not null and now() > s.decide_by then
    raise exception 'Voting has ended for this signal.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists suggy_votes_guard on public.suggy_votes;
create trigger suggy_votes_guard
  before insert or update on public.suggy_votes
  for each row execute function public.guard_suggy_vote();

-- 3) Group shelf ----------------------------------------------------------
create table if not exists public.group_shelf (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  ebook_id uuid not null references public.ebooks(id) on delete cascade,
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (group_id, ebook_id)
);

create index if not exists idx_group_shelf_group
  on public.group_shelf(group_id, created_at desc);

alter table public.group_shelf enable row level security;

drop policy if exists "group shelf member read" on public.group_shelf;
drop policy if exists "group shelf member insert" on public.group_shelf;
drop policy if exists "group shelf member delete" on public.group_shelf;
create policy "group shelf member read" on public.group_shelf
  for select to authenticated
  using (public.is_group_member(group_id, (select auth.uid())));
create policy "group shelf member insert" on public.group_shelf
  for insert to authenticated
  with check (
    public.is_group_member(group_id, (select auth.uid()))
    and added_by = (select auth.uid())
  );
create policy "group shelf member delete" on public.group_shelf
  for delete to authenticated
  using (public.is_group_member(group_id, (select auth.uid())));

revoke all on public.group_shelf from anon, authenticated;
grant select, insert, delete on public.group_shelf to authenticated;

-- 4) Per-member mutes -----------------------------------------------------
create table if not exists public.group_mutes (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  muted_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table public.group_mutes enable row level security;

drop policy if exists "group mutes self read" on public.group_mutes;
drop policy if exists "group mutes self insert" on public.group_mutes;
drop policy if exists "group mutes self delete" on public.group_mutes;
create policy "group mutes self read" on public.group_mutes
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "group mutes self insert" on public.group_mutes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_group_member(group_id, (select auth.uid()))
  );
create policy "group mutes self delete" on public.group_mutes
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.group_mutes from anon, authenticated;
grant select, insert, delete on public.group_mutes to authenticated;

-- 5) Group signal RPCs ----------------------------------------------------
create or replace function public.group_conversation_id(p_group uuid)
returns uuid language sql security definer stable set search_path = public as $$
  select id from public.conversations where group_id = p_group limit 1;
$$;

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
    coalesce(p_media, '{}'::text[]),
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

create or replace function public.vote_group_suggy(
  p_suggy uuid,
  p_vote text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  s public.suggies;
  v_up int;
  v_down int;
  v_total int;
  v_rate int;
  v_conversation uuid;
  v_sender uuid;
begin
  if uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  select * into s from public.suggies where id = p_suggy for update;
  if not found then
    raise exception 'Signal not found.' using errcode = 'P0001';
  end if;
  if not public.is_group_member(s.group_id, uid) then
    raise exception 'Join the group to vote on this signal.' using errcode = 'P0001';
  end if;
  if s.status <> 'voting' then
    raise exception 'Voting is closed for this signal.' using errcode = 'P0001';
  end if;
  if s.decide_by is not null and now() > s.decide_by then
    raise exception 'Voting has ended for this signal.' using errcode = 'P0001';
  end if;
  if s.author_id is not null and s.author_id = uid then
    raise exception 'You cannot vote on your own signal.' using errcode = 'P0001';
  end if;
  if p_vote not in ('up','down','clear') then
    raise exception 'Unknown vote.' using errcode = 'P0001';
  end if;

  if p_vote = 'clear' then
    delete from public.suggy_votes where suggy_id = p_suggy and voter_id = uid;
  else
    insert into public.suggy_votes (suggy_id, voter_id, up)
    values (p_suggy, uid, p_vote = 'up')
    on conflict (suggy_id, voter_id)
    do update set up = excluded.up, reason = null, created_at = now();
  end if;

  select count(*) filter (where up), count(*) filter (where not up)
    into v_up, v_down
    from public.suggy_votes where suggy_id = p_suggy;
  v_total := v_up + v_down;
  v_rate := case when v_total > 0 then round((v_up::numeric / v_total) * 100) else 0 end;

  update public.suggies
    set votes_yes = v_up, votes_no = v_down
    where id = p_suggy;

  if v_total >= 1 and (v_up::numeric / v_total) >= 0.8 then
    update public.suggies
      set status = 'published', outcome_reason = null
      where id = p_suggy;
    v_conversation := public.group_conversation_id(s.group_id);
    if v_conversation is not null then
      v_sender := coalesce(s.author_id, (select leader_id from public.groups where id = s.group_id));
      if v_sender is not null then
        insert into public.messages (conversation_id, sender_id, body, kind, meta)
        values (
          v_conversation, v_sender,
          'Signal passed at ' || v_rate || '% and entered Suggy',
          'system',
          jsonb_build_object('signalId', p_suggy, 'event', 'signal_passed', 'rate', v_rate)
        );
      end if;
    end if;
    return jsonb_build_object(
      'status', 'published', 'upvotes', v_up, 'downvotes', v_down,
      'pass_rate', v_rate, 'passed', true
    );
  end if;

  return jsonb_build_object(
    'status', 'voting', 'upvotes', v_up, 'downvotes', v_down,
    'pass_rate', v_rate, 'passed', false
  );
end;
$$;

create or replace function public.settle_group_suggies(p_group uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.suggies;
  v_up int;
  v_down int;
  v_total int;
  v_rate int;
  v_expired int := 0;
  v_passed int := 0;
  v_conversation uuid;
  v_sender uuid;
begin
  for r in
    select * from public.suggies
    where group_id = p_group and status = 'voting'
      and decide_by is not null and decide_by <= now()
    for update
  loop
    select count(*) filter (where up), count(*) filter (where not up)
      into v_up, v_down
      from public.suggy_votes where suggy_id = r.id;
    v_total := v_up + v_down;
    v_rate := case when v_total > 0 then round((v_up::numeric / v_total) * 100) else 0 end;

    update public.suggies
      set votes_yes = v_up, votes_no = v_down
      where id = r.id;

    if v_total >= 1 and (v_up::numeric / v_total) >= 0.8 then
      update public.suggies
        set status = 'published', outcome_reason = null
        where id = r.id;
      v_passed := v_passed + 1;
      v_conversation := public.group_conversation_id(p_group);
      if v_conversation is not null then
        v_sender := coalesce(r.author_id, (select leader_id from public.groups where id = p_group));
        if v_sender is not null then
          insert into public.messages (conversation_id, sender_id, body, kind, meta)
          values (
            v_conversation, v_sender,
            'Signal passed at ' || v_rate || '% and entered Suggy',
            'system',
            jsonb_build_object('signalId', r.id, 'event', 'signal_passed', 'rate', v_rate)
          );
        end if;
      end if;
    else
      update public.suggies
        set status = 'rejected',
            outcome_reason = coalesce(outcome_reason, 'Not enough yes votes (80% required).')
        where id = r.id;
      -- A signal that runs out the clock leaves one quiet system line.
      v_conversation := public.group_conversation_id(p_group);
      if v_conversation is not null then
        v_sender := coalesce(r.author_id, (select leader_id from public.groups where id = p_group));
        if v_sender is not null then
          insert into public.messages (conversation_id, sender_id, body, kind, meta)
          values (
            v_conversation, v_sender,
            'Signal ended at ' || v_rate || '% without passing',
            'system',
            jsonb_build_object('signalId', r.id, 'event', 'signal_failed', 'rate', v_rate)
          );
        end if;
      end if;
    end if;
    v_expired := v_expired + 1;
  end loop;

  return jsonb_build_object('expired', v_expired, 'passed', v_passed);
end;
$$;

revoke all on function public.group_conversation_id(uuid) from public, anon;
revoke all on function public.create_group_suggy(uuid, text, text, text[], int, text[]) from public, anon;
revoke all on function public.vote_group_suggy(uuid, text) from public, anon;
revoke all on function public.settle_group_suggies(uuid) from public, anon;
grant execute on function public.group_conversation_id(uuid) to authenticated, service_role;
grant execute on function public.create_group_suggy(uuid, text, text, text[], int, text[]) to authenticated, service_role;
grant execute on function public.vote_group_suggy(uuid, text) to authenticated, service_role;
grant execute on function public.settle_group_suggies(uuid) to authenticated, service_role;

-- 6) Realtime publication -------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'suggies'
    ) then
      alter publication supabase_realtime add table public.suggies;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'group_shelf'
    ) then
      alter publication supabase_realtime add table public.group_shelf;
    end if;
  end if;
end;
$$;

notify pgrst, 'reload schema';
