-- Google OAuth profile capture.
--
-- New Google users get the name and picture Google shares. Email and provider
-- stay in auth.users / auth.identities so they are not exposed by the
-- public-read profiles policy.
--
-- Only app_metadata (server-controlled) may supply a remote avatar. User
-- metadata is client-controlled, so an email signup must not be able to inject
-- a tracking image into a public profile.
--
-- Safe to run more than once.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_seed text;
  v_username text;
  v_avatar text;
begin
  v_seed := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_seed := left(v_seed, 80);

  if coalesce(new.raw_app_meta_data->>'provider', '') = 'google'
     or jsonb_exists(
       coalesce(new.raw_app_meta_data->'providers', '[]'::jsonb),
       'google'
     ) then
    v_avatar := coalesce(
      nullif(btrim(new.raw_user_meta_data->>'avatar_url'), ''),
      nullif(btrim(new.raw_user_meta_data->>'picture'), '')
    );
    if v_avatar is not null
       and (v_avatar !~ '^https://[^[:space:]]+$' or length(v_avatar) > 2048) then
      v_avatar := null;
    end if;
  end if;

  v_username := public.suggest_username(v_seed, new.id);

  insert into public.profiles (id, display_name, username, avatar_url)
  values (
    new.id,
    coalesce(nullif(btrim(v_seed), ''), split_part(coalesce(new.email, ''), '@', 1)),
    v_username,
    v_avatar
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

notify pgrst, 'reload schema';
