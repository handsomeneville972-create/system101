-- Group governance + account succession.
-- Idempotent. Apply after 20261227_bookmarks.sql.

-- 1) Roles, settings and decision audit columns ---------------------------
update public.group_members set role = 'admin' where role = 'co-leader';

do $$
declare
  v_constraint text;
begin
  select conname into v_constraint
  from pg_constraint
  where conrelid = 'public.group_members'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%role%';
  if v_constraint is not null then
    execute format('alter table public.group_members drop constraint %I', v_constraint);
  end if;
  alter table public.group_members
    add constraint group_members_role_check
    check (role in ('leader', 'admin', 'member'));
end $$;

alter table public.groups
  add column if not exists members_can_add_members boolean not null default false;

alter table public.join_requests
  add column if not exists decided_by uuid references public.profiles(id) on delete set null;

grant update (members_can_add_members) on public.groups to authenticated;

-- 2) Helpers ---------------------------------------------------------------
create or replace function public.is_group_admin(gid uuid, uid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.groups g where g.id = gid and g.leader_id = uid
  ) or exists (
    select 1 from public.group_members m
    where m.group_id = gid and m.user_id = uid and m.role in ('leader', 'admin')
  );
$$;
grant execute on function public.is_group_admin(uuid, uuid) to authenticated;

-- Join requests are no longer decided by member voting.
create or replace function public.settle_join_request(p_request uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.join_requests;
begin
  select * into r from public.join_requests where id = p_request;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  return jsonb_build_object('status', r.status);
end;
$$;

create or replace function public.settle_due_join_requests(p_group uuid)
returns int language plpgsql security definer set search_path = public as $$
begin
  return 0;
end;
$$;

-- Request voting is retired; keep historical rows but close direct access.
drop policy if exists "votes read" on public.request_votes;
drop policy if exists "votes member insert" on public.request_votes;
drop policy if exists "votes member update" on public.request_votes;
revoke all on public.request_votes from public, anon, authenticated;

revoke insert, update, delete on public.join_requests from anon, authenticated;
grant select on public.join_requests to authenticated;

-- 3) Join request decisions (founder + admins only) ------------------------
create or replace function public.decide_join_request(
  p_request uuid,
  p_approve boolean,
  p_reason text default null
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.join_requests;
  g public.groups;
  v_reason text;
  v_applicant text;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  select * into r from public.join_requests where id = p_request for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  select * into g from public.groups where id = r.group_id;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if not public.is_group_admin(r.group_id, uid) then
    return jsonb_build_object('status', 'forbidden');
  end if;
  if r.status <> 'pending' then
    return jsonb_build_object('status', 'already_handled', 'current', r.status);
  end if;

  select coalesce(nullif(btrim(display_name), ''), nullif(btrim(username), ''), 'Applicant')
    into v_applicant
    from public.profiles where id = r.user_id;

  if p_approve then
    insert into public.group_members(group_id, user_id, role)
      values (r.group_id, r.user_id, 'member')
      on conflict do nothing;
    update public.join_requests
      set status = 'approved', decided_at = now(), decided_by = uid,
          outcome_reason = null
      where id = p_request;
    return jsonb_build_object(
      'status', 'approved',
      'group_name', g.name,
      'group_slug', g.slug,
      'applicant_name', v_applicant,
      'applicant_id', r.user_id
    );
  end if;

  v_reason := nullif(btrim(coalesce(p_reason, '')), '');
  update public.join_requests
    set status = 'denied', decided_at = now(), decided_by = uid,
        outcome_reason = coalesce(v_reason, 'Declined by group leadership.')
    where id = p_request;
  return jsonb_build_object(
    'status', 'denied',
    'group_name', g.name,
    'group_slug', g.slug,
    'applicant_name', v_applicant,
    'applicant_id', r.user_id
  );
end;
$$;
revoke all on function public.decide_join_request(uuid, boolean, text) from public, anon;
grant execute on function public.decide_join_request(uuid, boolean, text) to authenticated;

create or replace function public.undo_join_decision(p_request uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.join_requests;
  g public.groups;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  select * into r from public.join_requests where id = p_request for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  select * into g from public.groups where id = r.group_id;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if not public.is_group_admin(r.group_id, uid) then
    return jsonb_build_object('status', 'forbidden');
  end if;
  if r.status = 'pending' then
    return jsonb_build_object('status', 'already_open');
  end if;
  if exists (
    select 1 from public.join_requests
    where group_id = r.group_id and user_id = r.user_id and status = 'pending'
      and id <> r.id
  ) then
    return jsonb_build_object('status', 'pending_exists');
  end if;

  if r.status = 'approved' then
    delete from public.group_members
      where group_id = r.group_id and user_id = r.user_id and role = 'member';
  end if;

  update public.join_requests
    set status = 'pending', decided_at = null, decided_by = null, outcome_reason = null
    where id = p_request;
  return jsonb_build_object('status', 'reopened');
end;
$$;
revoke all on function public.undo_join_decision(uuid) from public, anon;
grant execute on function public.undo_join_decision(uuid) to authenticated;

-- 4) Member role management (founder only) --------------------------------
create or replace function public.set_group_member_role(
  p_group uuid,
  p_user uuid,
  p_role text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.groups;
  v_old text;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  if p_role not in ('admin', 'member') then
    return jsonb_build_object('status', 'invalid_role');
  end if;

  select * into g from public.groups where id = p_group for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id <> uid then return jsonb_build_object('status', 'forbidden'); end if;
  if p_user = uid then return jsonb_build_object('status', 'leader_immutable'); end if;

  select role into v_old from public.group_members
    where group_id = p_group and user_id = p_user for update;
  if not found then return jsonb_build_object('status', 'not_member'); end if;
  if p_user = g.leader_id then return jsonb_build_object('status', 'leader_immutable'); end if;

  update public.group_members
    set role = p_role
    where group_id = p_group and user_id = p_user;

  if v_old is distinct from p_role then
    perform public.push_notification(
      p_user, uid, 'role_changed', p_group, 'group_member', p_user,
      '/groups/' || g.slug, 'Group role updated',
      case when p_role = 'admin'
        then 'You are now an admin of ' || g.name || '.'
        else 'You are now a member of ' || g.name || '.'
      end,
      'group:' || p_group || ':role:' || p_user || ':' || p_role || ':' || to_char(now(), 'YYYYMMDDHH24MISS')
    );
  end if;

  return jsonb_build_object('status', 'updated', 'role', p_role);
end;
$$;
revoke all on function public.set_group_member_role(uuid, uuid, text) from public, anon;
grant execute on function public.set_group_member_role(uuid, uuid, text) to authenticated;

-- 5) Adding members by username (founder/admin always, members when enabled)
create or replace function public.add_group_member_by_username(
  p_group uuid,
  p_username text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  g public.groups;
  p public.profiles;
  v_q text;
  v_is_admin boolean;
  v_active boolean := false;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  select * into g from public.groups where id = p_group for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  v_is_admin := public.is_group_admin(p_group, uid);
  if not v_is_admin then
    if not public.is_group_member(p_group, uid) then
      return jsonb_build_object('status', 'forbidden');
    end if;
    if not g.members_can_add_members then
      return jsonb_build_object('status', 'members_cannot_add');
    end if;
    if not g.active then
      return jsonb_build_object('status', 'group_not_active');
    end if;
  end if;

  v_q := lower(btrim(coalesce(p_username, '')));
  v_q := regexp_replace(v_q, '^@+', '');
  if v_q = '' then return jsonb_build_object('status', 'not_found'); end if;

  select * into p from public.profiles where lower(username) = v_q limit 1;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if p.id = uid then return jsonb_build_object('status', 'self'); end if;
  if p.interest is distinct from g.interest then
    return jsonb_build_object('status', 'wrong_interest', 'username', p.username);
  end if;
  if exists (
    select 1 from public.group_members where group_id = p_group and user_id = p.id
  ) then return jsonb_build_object('status', 'member', 'username', p.username); end if;

  insert into public.group_members(group_id, user_id, role)
    values (p_group, p.id, 'member')
    on conflict do nothing;

  if not g.active then
    v_active := public.activate_group_if_ready(g.id);
  else
    v_active := true;
  end if;

  return jsonb_build_object(
    'status', 'added',
    'username', p.username,
    'active', v_active
  );
end;
$$;
revoke all on function public.add_group_member_by_username(uuid, text) from public, anon;
grant execute on function public.add_group_member_by_username(uuid, text) to authenticated;

-- 6) Notifications ---------------------------------------------------------
create or replace function public.notify_join_request_settled()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
begin
  if new.status not in ('approved', 'denied') or old.status = new.status then
    return new;
  end if;

  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;

  perform public.push_notification(
    new.user_id, null,
    case when new.status = 'approved' then 'join_approved' else 'join_denied' end,
    new.group_id, 'join_request', new.id, '/groups/' || g.slug,
    case when new.status = 'approved' then 'You are in' else 'Request not approved' end,
    case when new.status = 'approved'
      then g.name || ' approved your request.'
      else g.name || ': ' || coalesce(new.outcome_reason, 'Declined by group leadership.')
    end,
    'join_request:' || new.id || ':' || new.status
  );
  return new;
end;
$$;

create or replace function public.notify_member_joined()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  v_name text;
  v_actor uuid := auth.uid();
begin
  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;

  select coalesce(nullif(btrim(display_name), ''), nullif(btrim(username), ''), 'Someone')
    into v_name
    from public.profiles where id = new.user_id;

  if g.leader_id is not null and g.leader_id <> new.user_id then
    perform public.push_notification(
      g.leader_id, v_actor, 'member_joined', new.group_id, 'group_member', new.user_id,
      '/groups/' || g.slug, 'New member',
      v_name || ' joined ' || g.name || '.',
      'group:' || new.group_id || ':member:' || new.user_id || ':joined:' || to_char(new.joined_at, 'YYYYMMDDHH24MISS')
    );
  end if;

  if v_actor is not null and v_actor <> new.user_id then
    perform public.push_notification(
      new.user_id, v_actor, 'member_added', new.group_id, 'group_member', new.user_id,
      '/groups/' || g.slug, 'Added to group',
      'You were added to ' || g.name || '.',
      'group:' || new.group_id || ':member:' || new.user_id || ':added:' || to_char(new.joined_at, 'YYYYMMDDHH24MISS')
    );
  end if;

  return new;
end;
$$;

-- 7) Founder succession by activity ---------------------------------------
create or replace function public.group_successor_by_activity(
  p_group uuid,
  p_exclude uuid
)
returns uuid language sql security definer stable set search_path = public as $$
  select m.user_id
  from public.group_members m
  where m.group_id = p_group
    and m.user_id <> p_exclude
  order by (
    (select count(*) from public.messages msg
      join public.conversations c on c.id = msg.conversation_id
      where c.group_id = p_group and msg.sender_id = m.user_id and msg.deleted_at is null)
    + (select count(*) from public.suggy_votes v
        join public.suggies s on s.id = v.suggy_id
        where s.group_id = p_group and v.voter_id = m.user_id)
    + (select count(*) from public.suggies s
        where s.group_id = p_group and s.author_id = m.user_id)
    + (select count(*) from public.group_shelf sh
        where sh.group_id = p_group and sh.added_by = m.user_id)
  ) desc, m.joined_at asc, m.user_id asc
  limit 1;
$$;
revoke all on function public.group_successor_by_activity(uuid, uuid) from public, anon, authenticated;
grant execute on function public.group_successor_by_activity(uuid, uuid) to service_role;

create or replace function public.handoff_group_for_deletion(
  p_group uuid,
  p_old_leader uuid
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  g public.groups;
  v_successor uuid;
  v_name text;
  r record;
begin
  select * into g from public.groups where id = p_group for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if g.leader_id is distinct from p_old_leader then
    return jsonb_build_object('status', 'not_leader');
  end if;

  v_successor := public.group_successor_by_activity(p_group, p_old_leader);
  if v_successor is null then
    delete from public.groups where id = p_group;
    return jsonb_build_object('status', 'group_deleted', 'group_name', g.name, 'group_slug', g.slug);
  end if;

  select coalesce(nullif(btrim(display_name), ''), nullif(btrim(username), ''), 'A member')
    into v_name
    from public.profiles where id = v_successor;

  update public.groups set leader_id = v_successor where id = p_group;
  update public.group_members set role = 'leader'
    where group_id = p_group and user_id = v_successor;
  update public.group_members set role = 'member'
    where group_id = p_group and user_id = p_old_leader;

  for r in
    select user_id from public.group_members
    where group_id = p_group and user_id not in (p_old_leader, v_successor)
  loop
    perform public.push_notification(
      r.user_id, p_old_leader, 'leader_assigned', p_group, 'group', p_group,
      '/groups/' || g.slug, 'New group leader',
      v_name || ' is the new leader of ' || g.name || ' after the founder deleted their account.',
      'group:' || p_group || ':leader-assigned:' || v_successor
    );
  end loop;

  return jsonb_build_object(
    'status', 'transferred',
    'group_name', g.name,
    'group_slug', g.slug,
    'successor_id', v_successor,
    'successor_name', v_name
  );
end;
$$;
revoke all on function public.handoff_group_for_deletion(uuid, uuid) from public, anon, authenticated;
grant execute on function public.handoff_group_for_deletion(uuid, uuid) to service_role;

-- Single-transaction handoff for every group led by the departing account.
create or replace function public.prepare_account_deletion(p_old_leader uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_ids uuid[];
  v_id uuid;
  v_result jsonb := '[]'::jsonb;
  v_item jsonb;
begin
  select coalesce(array_agg(id), '{}'::uuid[]) into v_ids
    from public.groups where leader_id = p_old_leader;

  foreach v_id in array v_ids loop
    v_item := public.handoff_group_for_deletion(v_id, p_old_leader);
    v_result := v_result || jsonb_build_array(v_item);
  end loop;

  return v_result;
end;
$$;
revoke all on function public.prepare_account_deletion(uuid) from public, anon, authenticated;
grant execute on function public.prepare_account_deletion(uuid) to service_role;

notify pgrst, 'reload schema';
