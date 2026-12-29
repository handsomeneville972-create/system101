
alter table public.app_ad_campaigns
  add column if not exists video_url text;

alter table public.app_ad_campaigns drop constraint if exists app_ad_campaigns_video_url_check;
alter table public.app_ad_campaigns
  add constraint app_ad_campaigns_video_url_check
  check (video_url is null or (char_length(video_url) <= 1000 and video_url ~* '^https://'));

alter table public.app_ad_campaigns drop constraint if exists app_ad_campaigns_placements_check;
alter table public.app_ad_campaigns
  add constraint app_ad_campaigns_placements_check
  check (cardinality(placements) between 1 and 2 and placements <@ array['in-list', 'home-video']::text[]);

alter table public.app_ad_campaigns drop constraint if exists app_ad_campaigns_home_video_url_check;
alter table public.app_ad_campaigns
  add constraint app_ad_campaigns_home_video_url_check
  check (not ('home-video' = any(placements)) or video_url is not null);

notify pgrst, 'reload schema';
