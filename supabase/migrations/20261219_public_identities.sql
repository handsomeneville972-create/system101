-- 18) Public URL identities
-- Canonical profiles live at /@username. A username change keeps the old name
-- as an alias so shared links keep resolving, and no other member can take it.
-- Internal ids stay unchanged; this only maps names to ids.

create table if not exists public.username_aliases (
  username text primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_username_aliases_profile
  on public.username_aliases (profile_id);

alter table public.username_aliases enable row level security;
revoke all on public.username_aliases from public, anon, authenticated;

-- Reserved words now cover the public URL namespace as well.
create or replace function public.username_reserved(p_username text)
returns boolean language sql immutable as $$
  select lower(coalesce(p_username, '')) = any (array[
    'about','account','admin','api','apps','articles','at','auth','blog',
    'companies','company','contact','dashboard','decourse','desystem',
    'download','ebooku','findem','groups','help','home','inbox','join',
    'listing','listings','login','logout','messages','moderator',
    'notifications','official','onboarding','post','posts','privacy',
    'product','products','profile','register','root','settings','share',
    'signin','signup','staff','suggy','support','system','terms','u'
  ]);
$$;
revoke all on function public.username_reserved(text) from public, anon, authenticated;

-- Public, alias-aware lookup: name -> profile id.
create or replace function public.resolve_username(p_username text)
returns uuid language plpgsql stable security definer set search_path = public as $$
declare
  v text;
  v_id uuid;
begin
  v := lower(btrim(coalesce(p_username, '')));
  v := regexp_replace(v, '^@+', '');
  if v = '' then return null; end if;

  select id into v_id from public.profiles where username = v;
  if v_id is not null then return v_id; end if;

  select profile_id into v_id from public.username_aliases where username = v;
  return v_id;
end;
$$;
revoke all on function public.resolve_username(text) from public;
grant execute on function public.resolve_username(text) to anon, authenticated;

-- Username change: claim the new name, keep the old one as an alias.
create or replace function public.set_username(p_username text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v text;
  v_current text;
  v_changed timestamptz;
  v_next timestamptz;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;

  v := lower(btrim(coalesce(p_username, '')));
  v := regexp_replace(v, '^@+', '');
  if v !~ '^[a-z0-9]([a-z0-9_]{1,18}[a-z0-9])$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if public.username_reserved(v) then
    return jsonb_build_object('status', 'reserved');
  end if;

  select username, username_changed_at into v_current, v_changed
    from public.profiles where id = uid for update;
  if not found then return jsonb_build_object('status', 'no_profile'); end if;

  if v_current = v then
    return jsonb_build_object(
      'status', 'unchanged',
      'username', v,
      'next_change_at',
        case when v_changed is null then null else v_changed + interval '7 days' end
    );
  end if;

  if v_changed is not null and now() < v_changed + interval '7 days' then
    return jsonb_build_object(
      'status', 'cooldown',
      'username', v_current,
      'next_change_at', v_changed + interval '7 days'
    );
  end if;

  -- An alias owned by another member still redirects to them. Refuse the name.
  if exists (
    select 1 from public.username_aliases
    where username = v and profile_id <> uid
  ) then
    return jsonb_build_object('status', 'taken');
  end if;

  -- Re-claiming one of your own old names clears that alias row.
  delete from public.username_aliases where username = v and profile_id = uid;

  begin
    insert into public.username_aliases (username, profile_id)
      values (v_current, uid)
      on conflict (username) do update set profile_id = excluded.profile_id;

    update public.profiles
      set username = v, username_changed_at = now()
      where id = uid;
  exception when unique_violation then
    return jsonb_build_object('status', 'taken');
  end;

  v_next := now() + interval '7 days';
  return jsonb_build_object('status', 'ok', 'username', v, 'next_change_at', v_next);
end;
$$;
revoke all on function public.set_username(text) from public, anon;
grant execute on function public.set_username(text) to authenticated;

-- Availability check follows the same rules as the rename.
create or replace function public.username_status(p_username text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v text;
  v_current text;
  v_changed timestamptz;
begin
  v := lower(btrim(coalesce(p_username, '')));
  v := regexp_replace(v, '^@+', '');
  if v !~ '^[a-z0-9]([a-z0-9_]{1,18}[a-z0-9])$' then
    return jsonb_build_object('status', 'invalid');
  end if;
  if public.username_reserved(v) then
    return jsonb_build_object('status', 'reserved');
  end if;

  if uid is not null then
    select username, username_changed_at into v_current, v_changed
      from public.profiles where id = uid;
    if v_current = v then
      return jsonb_build_object(
        'status', 'ok', 'self', true, 'username', v,
        'next_change_at',
          case when v_changed is null then null else v_changed + interval '7 days' end
      );
    end if;
  end if;

  if exists (select 1 from public.profiles where lower(username) = v) then
    return jsonb_build_object('status', 'taken');
  end if;
  if exists (
    select 1 from public.username_aliases
    where username = v and (uid is null or profile_id <> uid)
  ) then
    return jsonb_build_object('status', 'taken');
  end if;

  return jsonb_build_object('status', 'ok', 'username', v);
end;
$$;
revoke all on function public.username_status(text) from public, anon;
grant execute on function public.username_status(text) to authenticated;
