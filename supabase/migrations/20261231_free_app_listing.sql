-- App listings are free: non-service inserts go live under review immediately.
-- Keep owner/tamper protections for verification, approval and paid fields.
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
      new.status := 'live_under_review';
      new.verified := false;
      new.paid_at := null;
      new.approved_at := null;
      new.removed_at := null;
      new.github_cache := null;
      new.repo_stars := null;
      new.repo_forks := null;
      new.repo_open_issues := null;
      new.repo_license := null;
      new.repo_language := null;
      new.repo_pushed_at := null;
      new.repo_last_commit_at := null;
      new.repo_synced_at := null;
    else
      new.uploader_id := old.uploader_id;
      if old.status = 'unpaid' and new.status = 'live_under_review' then
        new.status := 'live_under_review';
      else
        new.status := old.status;
      end if;
      new.verified := old.verified;
      new.paid_at := old.paid_at;
      new.approved_at := old.approved_at;
      new.removed_at := old.removed_at;
      new.github_cache := old.github_cache;
      new.repo_stars := old.repo_stars;
      new.repo_forks := old.repo_forks;
      new.repo_open_issues := old.repo_open_issues;
      new.repo_license := old.repo_license;
      new.repo_language := old.repo_language;
      new.repo_pushed_at := old.repo_pushed_at;
      new.repo_last_commit_at := old.repo_last_commit_at;
      new.repo_synced_at := old.repo_synced_at;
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
    if new.screenshot_paths is not null
       and (cardinality(new.screenshot_paths) < 1 or cardinality(new.screenshot_paths) > 3) then
      raise exception 'screenshots must be between 1 and 3';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_app_listing on public.apps;
create trigger protect_app_listing
  before insert or update on public.apps
  for each row execute function public.protect_app_listing();

notify pgrst, 'reload schema';
