-- 19) Network edges
-- "Network" on Find'em is a two-way link between two members. One row per
-- pair, stored in canonical order so the pair is unique. Writes only happen
-- through toggle_network, so neither side can edit the other's rows.

create table if not exists public.connections (
  a uuid not null references public.profiles(id) on delete cascade,
  b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b),
  constraint connections_pair_order check (a < b)
);

create index if not exists idx_connections_b on public.connections (b);

alter table public.connections enable row level security;

drop policy if exists "connections read own" on public.connections;
create policy "connections read own" on public.connections for select to authenticated
  using ((select auth.uid()) = a or (select auth.uid()) = b);

revoke insert, update, delete on public.connections from anon, authenticated;
grant select on public.connections to authenticated;

create or replace function public.toggle_network(p_peer uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_a uuid;
  v_b uuid;
begin
  if uid is null then return jsonb_build_object('status', 'auth_required'); end if;
  if p_peer is null then return jsonb_build_object('status', 'not_found'); end if;
  if p_peer = uid then return jsonb_build_object('status', 'self'); end if;
  if not exists (select 1 from public.profiles where id = p_peer) then
    return jsonb_build_object('status', 'not_found');
  end if;

  v_a := least(uid, p_peer);
  v_b := greatest(uid, p_peer);

  if exists (select 1 from public.connections where a = v_a and b = v_b) then
    delete from public.connections where a = v_a and b = v_b;
    return jsonb_build_object('status', 'removed');
  end if;

  insert into public.connections (a, b) values (v_a, v_b)
    on conflict (a, b) do nothing;
  return jsonb_build_object('status', 'networked');
end;
$$;

revoke all on function public.toggle_network(uuid) from public, anon;
grant execute on function public.toggle_network(uuid) to authenticated;

notify pgrst, 'reload schema';
