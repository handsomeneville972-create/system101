-- =========================================================
-- Voice/video calling: LiveKit rooms + call history messages.
-- Self-hosted LiveKit, Supabase Auth/Postgres/Realtime as backend.
-- Idempotent. Apply after 20261227_governance_accounts.sql.
-- =========================================================

-- 1) Call history uses the existing messages timeline -----------------------
do $$
declare
  v_constraint record;
begin
  for v_constraint in
    select conname from pg_constraint
    where conrelid = 'public.messages'::regclass
      and contype = 'c'
      and conname = 'messages_kind_check'
  loop
    execute format('alter table public.messages drop constraint %I', v_constraint.conname);
  end loop;
end $$;

alter table public.messages
  add constraint messages_kind_check check (
    kind in ('text','image','gif','pdf','suggy','book','group_invite','system','call')
  );

alter table public.messages drop constraint if exists messages_payload;
alter table public.messages
  add constraint messages_payload check (
    deleted_at is not null
    or char_length(btrim(body)) > 0
    or attachment_path is not null
    or kind in ('system','suggy','book','group_invite','call')
  );

-- Authenticated clients may not forge call history rows; the server inserts
-- them with the service role after finalizing a call.
drop policy if exists "messages member insert" on public.messages;
create policy "messages member insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and deleted_at is null
    and kind <> 'call'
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

-- 2) Calls and participants -------------------------------------------------
create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  initiator_id uuid references public.profiles(id) on delete set null,
  call_type text not null check (call_type in ('voice', 'video')),
  scope text not null check (scope in ('direct', 'group')),
  status text not null default 'ringing'
    check (status in ('ringing', 'active', 'ended', 'declined', 'cancelled', 'missed', 'failed')),
  livekit_room text not null unique,
  started_at timestamptz not null default now(),
  accepted_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  ended_by uuid references public.profiles(id) on delete set null,
  peak_participants integer not null default 0 check (peak_participants >= 0),
  history_message_id uuid references public.messages(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_calls_conversation_created
  on public.calls(conversation_id, created_at desc);
create index if not exists idx_calls_active
  on public.calls(status, conversation_id)
  where status in ('ringing', 'active');

create table if not exists public.call_participants (
  call_id uuid not null references public.calls(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  inviter_id uuid references public.profiles(id) on delete set null,
  status text not null default 'invited'
    check (status in ('invited', 'joined', 'left', 'declined', 'missed', 'removed')),
  is_moderator boolean not null default false,
  invited_at timestamptz not null default now(),
  responded_at timestamptz,
  joined_at timestamptz,
  left_at timestamptz,
  primary key (call_id, user_id)
);

create index if not exists idx_call_participants_user
  on public.call_participants(user_id, status);
create index if not exists idx_call_participants_call_status
  on public.call_participants(call_id, status);

create table if not exists public.call_webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  event_type text not null,
  room_name text,
  participant_identity text,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now()
);

create index if not exists idx_call_webhook_events_room
  on public.call_webhook_events(room_name, received_at desc);

-- 3) RLS: members read call state; only server routes/actions write ---------
alter table public.calls enable row level security;
drop policy if exists "calls conversation read" on public.calls;
create policy "calls conversation read" on public.calls
  for select to authenticated
  using (public.is_conversation_member(conversation_id, (select auth.uid())));
revoke all on public.calls from anon, authenticated;
grant select on public.calls to authenticated;

alter table public.call_participants enable row level security;
drop policy if exists "call participants conversation read" on public.call_participants;
create policy "call participants conversation read" on public.call_participants
  for select to authenticated
  using (
    exists (
      select 1 from public.calls c
      where c.id = call_id
        and public.is_conversation_member(c.conversation_id, (select auth.uid()))
    )
  );
revoke all on public.call_participants from anon, authenticated;
grant select on public.call_participants to authenticated;

alter table public.call_webhook_events enable row level security;
revoke all on public.call_webhook_events from public, anon, authenticated;

-- 4) Realtime for incoming calls / participant updates ---------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'calls'
  ) then
    alter publication supabase_realtime add table public.calls;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'call_participants'
  ) then
    alter publication supabase_realtime add table public.call_participants;
  end if;
end $$;

-- 5) Usage metrics for capacity/cost monitoring -----------------------------
create or replace function public.call_usage_metrics()
returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object(
    'total_calls', (select count(*) from public.calls),
    'active_calls', (
      select count(*) from public.calls where status in ('ringing', 'active')
    ),
    'active_participants', (
      select count(*) from public.call_participants cp
      join public.calls c on c.id = cp.call_id
      where cp.status = 'joined' and c.status in ('ringing', 'active')
    ),
    'total_participant_minutes', coalesce((
      select round(sum(greatest(0, extract(epoch from (coalesce(left_at, now()) - coalesce(joined_at, invited_at))) / 60.0))::numeric, 2)
      from public.call_participants
      where joined_at is not null
    ), 0),
    'total_call_minutes', coalesce((
      select round((sum(duration_seconds) / 60.0)::numeric, 2)
      from public.calls where ended_at is not null
    ), 0),
    'average_call_seconds', coalesce((
      select round(avg(duration_seconds)::numeric, 0)
      from public.calls where ended_at is not null
    ), 0)
  );
$$;
revoke all on function public.call_usage_metrics() from public, anon, authenticated;
grant execute on function public.call_usage_metrics() to service_role;

notify pgrst, 'reload schema';
