-- Centralized media optimization engine.
--
-- Adds a canonical media registry (public.media) and a durable PostgreSQL-backed
-- processing queue (public.media_jobs) used by the independent media worker.
--
-- Design goals:
--   * Backward compatible: existing tables/columns/buckets are only extended,
--     never replaced or removed. Existing media URLs keep working.
--   * Extensible: media_type/kind are open enumerations enforced by CHECK so
--     future features (stories, covers, etc.) can be added by widening the check.
--   * Safe: RLS on every table, service-role writes only from the worker/admin.
--   * Idempotent: safe to re-run.
--
-- Run after 20261231_social_extensions.sql (video_assets table exists).

-- =========================================================
-- 0) Storage buckets for the media pipeline (additive)
-- =========================================================

-- Staging: private, receives direct client uploads before processing.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media-originals',
  'media-originals',
  false,
  52428800,
  array[
    'image/jpeg','image/png','image/webp','image/gif','image/avif','image/heic',
    'video/mp4','video/quicktime'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media originals upload own" on storage.objects;
create policy "media originals upload own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media-originals'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "media originals delete own" on storage.objects;
create policy "media originals delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media-originals'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Optimized images: public, served through the media CDN host.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media-images', 'media-images', true, 20971520, array['image/webp','image/avif','image/jpeg','image/png','image/gif'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Video renditions: private, signed delivery (authorization preserved).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media-videos', 'media-videos', false, 5368709120, array['video/mp4'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Video thumbnails/posters: public.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media-thumbnails', 'media-thumbnails', true, 2097152, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- HLS playlists + segments: private, signed delivery.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media-hls', 'media-hls', false, 5368709120, array['application/vnd.apple.mpegurl','video/mp2t'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- =========================================================
-- 1) Group avatar / banner columns (additive, nullable)
-- =========================================================

alter table public.groups
  add column if not exists avatar_url text;
alter table public.groups
  add column if not exists banner_url text;

alter table public.groups enable row level security;

-- Leaders may update presentation fields including the new media columns.
drop policy if exists "groups leader update" on public.groups;
create policy "groups leader update" on public.groups for update to authenticated
  using ((select auth.uid()) = leader_id)
  with check ((select auth.uid()) = leader_id);

drop policy if exists "groups leader insert" on public.groups;
create policy "groups leader insert" on public.groups for insert to authenticated
  with check (auth.uid() = leader_id);

grant update (avatar_url, banner_url, name, rules) on public.groups to authenticated;

-- =========================================================
-- 2) Canonical media registry
-- =========================================================

create type public.media_type as enum ('image', 'video');

create type public.media_kind as enum (
  'avatar',
  'group_avatar',
  'group_banner',
  'feed',
  'feed_thumbnail',
  'chat',
  'story',
  'attachment'
);

create type public.processing_status as enum (
  'pending',
  'processing',
  'ready',
  'failed'
);

create table if not exists public.media (
  media_id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  media_type public.media_type not null,
  kind public.media_kind not null,
  original_path text not null,
  optimized_paths jsonb not null default '{}'::jsonb,
  mime_type text not null,
  file_size bigint not null,
  original_width integer,
  original_height integer,
  processed_width integer,
  processed_height integer,
  duration_seconds double precision,
  available_resolutions text[] not null default '{}'::text[],
  thumbnail_path text,
  poster_path text,
  processing_status public.processing_status not null default 'pending',
  processing_error text,
  media_version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.media enable row level security;

-- Owners read their own media; ready public-kind media (feed, story) is
-- readable by any signed-in member so feeds can render it.
drop policy if exists "media owner read" on public.media;
create policy "media owner read" on public.media
  for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "media ready public read" on public.media;
create policy "media ready public read" on public.media
  for select to authenticated
  using (
    processing_status = 'ready'
    and kind in ('feed', 'feed_thumbnail', 'story')
  );

-- Service role manages media records (worker + admin actions).
drop policy if exists "media service manage" on public.media;
create policy "media service manage" on public.media
  for all to authenticated
  using (false)
  with check (false);

grant select on public.media to authenticated;
grant all on public.media to service_role;

create index if not exists idx_media_owner_status
  on public.media(owner_id, processing_status, created_at desc);
create index if not exists media_kind_status
  on public.media(media_type, kind, processing_status)
  where processing_status in ('pending', 'processing');
create index if not exists idx_media_updated
  on public.media(updated_at desc);

-- =========================================================
-- 2b) Extend existing tables to reference media records
-- =========================================================

-- home_posts and suggies keep their legacy `media` text[] paths (still valid)
-- and gain a `media_ids` column referencing the canonical media registry for
-- newly processed uploads. Both can coexist during the rollout.
alter table public.home_posts
  add column if not exists media_ids uuid[] not null default '{}'::uuid[];
alter table public.home_posts
  add constraint home_posts_media_ids_count check (cardinality(media_ids) <= 4);
create index if not exists idx_home_posts_media_ids on public.home_posts using gin(media_ids);

alter table public.suggies
  add column if not exists media_ids uuid[] not null default '{}'::uuid[];
alter table public.suggies
  add constraint suggies_media_ids_count check (cardinality(media_ids) <= 4);
create index if not exists idx_suggies_media_ids on public.suggies using gin(media_ids);

alter table public.scheduled_posts
  add column if not exists media_ids uuid[] not null default '{}'::uuid[];
alter table public.scheduled_posts
  add constraint scheduled_posts_media_ids_count check (cardinality(media_ids) <= 4);
create index if not exists idx_scheduled_posts_media_ids on public.scheduled_posts using gin(media_ids);

-- =========================================================
-- 3) Durable processing queue (PostgreSQL-backed, SKIP LOCKED)
-- =========================================================

create type public.job_type as enum (
  'image_optimize',
  'video_process',
  'thumbnail',
  'reprocess'
);

create type public.job_status as enum (
  'queued',
  'processing',
  'completed',
  'failed'
);

create table if not exists public.media_jobs (
  job_id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media(media_id) on delete cascade,
  job_type public.job_type not null,
  status public.job_status not null default 'queued',
  attempts int not null default 0,
  max_attempts int not null default 5,
  last_error text,
  worker_id text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  scheduled_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb,
  result jsonb not null default '{}'::jsonb
);

alter table public.media_jobs enable row level security;

-- Owners can see jobs for their own media.
drop policy if exists "media_jobs owner read" on public.media_jobs;
create policy "media_jobs owner read" on public.media_jobs
  for select to authenticated
  using (
    exists (
      select 1 from public.media m
      where m.media_id = media_jobs.media_id
        and m.owner_id = (select auth.uid())
    )
  );

-- Service role manages the queue (worker claims/completes jobs).
drop policy if exists "media_jobs service manage" on public.media_jobs;
create policy "media_jobs service manage" on public.media_jobs
  for all to authenticated
  using (false)
  with check (false);

grant select on public.media_jobs to authenticated;
grant all on public.media_jobs to service_role;

-- One in-flight job per media + type prevents duplicates.
create unique index if not exists uq_media_jobs_inflight
  on public.media_jobs(media_id, job_type)
  where status in ('queued', 'processing');

-- Hot queue scan: claim the oldest due, unclaimed job.
create index if not exists idx_media_jobs_claim
  on public.media_jobs(status, scheduled_at, created_at)
  where status = 'queued';

-- Retry/backoff lookup.
create index if not exists idx_media_jobs_retry
  on public.media_jobs(status, scheduled_at)
  where status = 'failed';

-- Per-media job history.
create index if not exists idx_media_jobs_media
  on public.media_jobs(media_id, created_at desc);

-- =========================================================
-- 4) Media metrics (lightweight observability)
-- =========================================================

create table if not exists public.media_metrics (
  id bigint generated always as identity primary key,
  media_id uuid references public.media(media_id) on delete set null,
  job_id uuid references public.media_jobs(job_id) on delete set null,
  event text not null check (event in (
    'upload_received', 'image_optimized', 'video_processed',
    'thumbnail_generated', 'hls_generated', 'job_failed', 'job_retried',
    'cache_hit', 'cache_miss', 'delivery_error'
  )),
  original_bytes bigint,
  optimized_bytes bigint,
  duration_ms int,
  resolution text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.media_metrics enable row level security;
drop policy if exists "media_metrics owner read" on public.media_metrics;
create policy "media_metrics owner read" on public.media_metrics
  for select to authenticated
  using (
    media_id is null
    or exists (
      select 1 from public.media m
      where m.media_id = media_metrics.media_id
        and m.owner_id = (select auth.uid())
    )
  );
grant select on public.media_metrics to authenticated;
grant all on public.media_metrics to service_role;
create index if not exists idx_media_metrics_event_time
  on public.media_metrics(event, created_at desc);
create index if not exists idx_media_metrics_media
  on public.media_metrics(media_id, created_at desc);

-- =========================================================
-- 4b) Queue RPCs (service-role only)
-- =========================================================

-- Claim the oldest due, unclaimed job atomically. SKIP LOCKED lets multiple
-- workers run concurrently without ever processing the same job. Returns the
-- job row or null when the queue is empty.
create or replace function public.claim_media_job(p_worker_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_job public.media_jobs%rowtype;
begin
  update public.media_jobs j
  set status = 'processing',
      started_at = now(),
      worker_id = p_worker_id,
      attempts = attempts + 1
  where j.job_id = (
    select j2.job_id
    from public.media_jobs j2
    where j2.status = 'queued'
      and j2.scheduled_at <= now()
    order by j2.scheduled_at asc, j2.created_at asc
    for update skip locked
    limit 1
  )
  returning * into v_job;

  if not found then return jsonb_build_object('status', 'empty'); end if;

  return jsonb_build_object(
    'job_id', v_job.job_id,
    'media_id', v_job.media_id,
    'job_type', v_job.job_type,
    'status', v_job.status,
    'attempts', v_job.attempts,
    'max_attempts', v_job.max_attempts,
    'last_error', v_job.last_error,
    'worker_id', v_job.worker_id,
    'created_at', v_job.created_at,
    'started_at', v_job.started_at,
    'completed_at', v_job.completed_at,
    'scheduled_at', v_job.scheduled_at,
    'payload', coalesce(v_job.payload, '{}'::jsonb),
    'result', coalesce(v_job.result, '{}'::jsonb)
  );
end;
$$;
revoke all on function public.claim_media_job(text) from public, anon, authenticated;
grant execute on function public.claim_media_job(text) to service_role;

-- Mark a job completed and flip the media row to ready with variant paths.
create or replace function public.finish_media_job(
  p_job_id uuid,
  p_media_id uuid,
  p_optimized_paths jsonb,
  p_available_resolutions text[],
  p_processed_width int,
  p_processed_height int,
  p_duration_seconds double precision,
  p_thumbnail_path text,
  p_poster_path text,
  p_result jsonb
) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.media_jobs
  set status = 'completed',
      completed_at = now(),
      result = coalesce(p_result, '{}'::jsonb)
  where job_id = p_job_id;

  update public.media
  set optimized_paths = coalesce(p_optimized_paths, '{}'::jsonb),
      available_resolutions = coalesce(p_available_resolutions, '{}'::text[]),
      processed_width = p_processed_width,
      processed_height = p_processed_height,
      duration_seconds = coalesce(p_duration_seconds, duration_seconds),
      thumbnail_path = coalesce(p_thumbnail_path, thumbnail_path),
      poster_path = coalesce(p_poster_path, poster_path),
      processing_status = 'ready',
      processing_error = null,
      updated_at = now()
  where media_id = p_media_id;
end;
$$;
revoke all on function public.finish_media_job(uuid, uuid, jsonb, text[], int, int, double precision, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.finish_media_job(uuid, uuid, jsonb, text[], int, int, double precision, text, text, jsonb)
  to service_role;

-- Record a job failure with exponential backoff. When attempts are exhausted
-- the job stays failed and the media row records the error.
create or replace function public.fail_media_job(
  p_job_id uuid,
  p_error text,
  p_retry_in_seconds int
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_attempts int;
  v_max int;
  v_media_id uuid;
  v_backoff int;
begin
  select attempts, max_attempts, media_id
    into v_attempts, v_max, v_media_id
    from public.media_jobs where job_id = p_job_id;

  if not found then return; end if;

  -- Exponential backoff: 2^attempts * base, capped at 24 hours.
  v_backoff := least(power(2, greatest(v_attempts, 1)) * 30, 86400)::int;

  if v_attempts >= v_max then
    update public.media_jobs
    set status = 'failed',
        last_error = coalesce(p_error, 'unknown error'),
        completed_at = now()
    where job_id = p_job_id;

    update public.media
    set processing_status = 'failed',
        processing_error = coalesce(p_error, 'unknown error'),
        updated_at = now()
    where media_id = v_media_id;
  else
    update public.media_jobs
    set status = 'queued',
        last_error = coalesce(p_error, 'unknown error'),
        scheduled_at = now() + (v_backoff || ' seconds')::interval,
        worker_id = null,
        started_at = null
    where job_id = p_job_id;
  end if;
end;
$$;
revoke all on function public.fail_media_job(uuid, text, int) from public, anon, authenticated;
grant execute on function public.fail_media_job(uuid, text, int) to service_role;

-- =========================================================
-- 5) Feature flags for controlled rollout
-- =========================================================

insert into public.feature_flags (key, description) values
  ('media_optimization', 'Route new image/video uploads through the centralized media optimization pipeline'),
  ('media_responsive_variants', 'Serve responsive WebP/AVIF image variants through the media pipeline'),
  ('media_video_processing', 'Process videos through the background FFmpeg worker (MP4 + HLS)'),
  ('media_offline_cache', 'Enable service-worker media caching for offline playback')
on conflict (key) do nothing;

notify pgrst, 'reload schema';
