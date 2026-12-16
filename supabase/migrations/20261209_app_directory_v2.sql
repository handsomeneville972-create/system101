-- =========================================================
-- App directory v2 — richer listings, slugs, edit support
-- Idempotent. Safe to run more than once.
-- =========================================================

alter table public.apps add column if not exists slug text;
alter table public.apps add column if not exists pricing text;
alter table public.apps add column if not exists platforms text[];
alter table public.apps add column if not exists key_features text[];
alter table public.apps add column if not exists built_for text;
alter table public.apps add column if not exists alternatives text[];
alter table public.apps add column if not exists docs_url text;
alter table public.apps add column if not exists repo_stars integer;
alter table public.apps add column if not exists repo_language text;
alter table public.apps add column if not exists repo_pushed_at timestamptz;
alter table public.apps add column if not exists repo_synced_at timestamptz;
alter table public.apps add column if not exists updated_at timestamptz;

update public.apps set updated_at = created_at where updated_at is null;
alter table public.apps alter column updated_at set default now();
alter table public.apps alter column updated_at set not null;

alter table public.apps drop constraint if exists apps_pricing_check;
alter table public.apps add constraint apps_pricing_check
  check (pricing is null or pricing in ('free', 'freemium', 'paid', 'contact'));

alter table public.apps drop constraint if exists apps_slug_format_check;
alter table public.apps add constraint apps_slug_format_check
  check (slug is null or slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');

-- Stable lowercase slugs derived from the listing title.
create or replace function public.slugify_app_title(p_title text)
returns text
language sql
immutable
as $$
  select coalesce(
    nullif(
      trim(both '-' from regexp_replace(
        lower(translate(
          coalesce(p_title, ''),
          'áàâäãåéèêëíìîïóòôöõúùûüñç',
          'aaaaaaeeeeiiiiooooouuuunc'
        )),
        '[^a-z0-9]+', '-', 'g'
      )),
      ''
    ),
    'app'
  );
$$;

do $$
declare
  r record;
  base text;
  candidate text;
  suffix integer;
begin
  for r in
    select id, title from public.apps
    where slug is null or slug = ''
    order by created_at asc, id asc
  loop
    base := left(public.slugify_app_title(r.title), 60);
    base := rtrim(base, '-');
    if base = '' then
      base := 'app';
    end if;
    candidate := base;
    suffix := 1;
    while exists (
      select 1 from public.apps
      where slug = candidate and id <> r.id
    ) loop
      suffix := suffix + 1;
      candidate := base || '-' || suffix::text;
    end loop;
    update public.apps set slug = candidate where id = r.id;
  end loop;
end $$;

-- Keep the legacy single "alternative to" value readable in the new array.
update public.apps
set alternatives = array[alternative_to]
where alternatives is null
  and alternative_to is not null
  and trim(alternative_to) <> '';

create unique index if not exists uq_apps_slug
  on public.apps (slug) where slug is not null;
create index if not exists idx_apps_status_updated
  on public.apps (status, updated_at desc);
create index if not exists idx_apps_category
  on public.apps (category);

-- updated_at is server-maintained; client updates cannot forge it.
create or replace function public.touch_apps_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists apps_touch_updated_at on public.apps;
create trigger apps_touch_updated_at
  before update on public.apps
  for each row execute function public.touch_apps_updated_at();

-- Slugs are immutable after creation, including for the service role.
create or replace function public.protect_app_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_path text;
begin
  if tg_op = 'INSERT' then
    if new.slug is null or new.slug = '' then
      new.slug := public.slugify_app_title(new.title);
    end if;
  else
    new.slug := old.slug;
  end if;

  if auth.role() is distinct from 'service_role' then
    if tg_op = 'INSERT' then
      new.uploader_id := auth.uid();
      new.status := 'draft';
    else
      new.uploader_id := old.uploader_id;
      if new.status is distinct from old.status then
        if new.status = 'removed' then
          null;
        else
          new.status := old.status;
        end if;
      end if;
    end if;

    if new.icon_path is not null and new.uploader_id is not null
       and not starts_with(new.icon_path, new.uploader_id::text || '/') then
      raise exception 'invalid icon path';
    end if;
    if new.screenshot_paths is not null then
      foreach v_path in array new.screenshot_paths loop
        if new.uploader_id is not null
           and not starts_with(v_path, new.uploader_id::text || '/') then
          raise exception 'invalid screenshot path';
        end if;
      end loop;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_app_listing on public.apps;
create trigger protect_app_listing
  before insert or update on public.apps
  for each row execute function public.protect_app_listing();

-- Publish notifications should point at the canonical slug URL.
create or replace function public.notify_app_published()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'published' or old.status = 'published' then return new; end if;

  perform public.push_notification(
    new.uploader_id, null, 'app_published', null, 'app', new.id,
    '/apps/' || coalesce(new.slug, new.id::text), 'Listing live',
    new.title || ' is now published.',
    'app:' || new.id || ':published'
  );
  return new;
end;
$$;

revoke all on function public.notify_app_published() from public, anon, authenticated;

notify pgrst, 'reload schema';
