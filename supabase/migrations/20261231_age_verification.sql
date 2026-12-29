-- Age gate for new accounts (minimum age 13).
-- Existing profiles keep age_gate_required = false so existing members are not locked out.
-- New profiles default to requiring a date-of-birth check during onboarding.

alter table public.profiles
  add column if not exists age_gate_required boolean not null default false;
alter table public.profiles
  add column if not exists age_verified_at timestamptz;

create or replace function public.profiles_mark_age_gate()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.age_gate_required := true;
  return new;
end;
$$;

drop trigger if exists profiles_mark_age_gate on public.profiles;
create trigger profiles_mark_age_gate
  before insert on public.profiles
  for each row execute function public.profiles_mark_age_gate();

revoke all on function public.profiles_mark_age_gate() from public, anon, authenticated;
notify pgrst, 'reload schema';

create or replace function public.protect_profile_age_privileges()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.age_gate_required is distinct from old.age_gate_required
      or new.age_verified_at is distinct from old.age_verified_at) then
    if coalesce(auth.role(), 'service_role') <> 'service_role' then
      raise exception 'Only the service can update age verification.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_age on public.profiles;
create trigger profiles_protect_age
  before update of age_gate_required, age_verified_at on public.profiles
  for each row execute function public.protect_profile_age_privileges();

revoke all on function public.protect_profile_age_privileges() from public, anon, authenticated;
notify pgrst, 'reload schema';
