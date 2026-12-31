-- Post videos are visible to every signed-in member when they belong to a
-- published home feed post. The `videos` bucket stays private and playback
-- still uses short-lived server-signed URLs.
-- Idempotent.

create index if not exists idx_home_posts_video_asset
  on public.home_posts(video_asset_id)
  where video_asset_id is not null;

drop policy if exists "video assets self read" on public.video_assets;
drop policy if exists "video assets ready read" on public.video_assets;
create policy "video assets ready read" on public.video_assets
  for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (
      status = 'ready'
      and exists (
        select 1
        from public.home_posts p
        where p.video_asset_id = video_assets.id
      )
    )
  );

notify pgrst, 'reload schema';
