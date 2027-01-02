/**
 * Centralized media service.
 *
 * Orchestrates the lifecycle of a media upload:
 *   1. prepareUpload()  — reserve a media_id, create a DB media row (pending)
 *                          and a queue job; return signed upload credentials.
 *   2. Client uploads the file directly to Supabase Storage staging.
 *   3. completeUpload() — mark the original as received; the worker claims the
 *                          job, processes, writes variants, flips media to ready.
 *   4. claimJob() / completeJob() / failJob() — worker queue operations.
 *   5. mediaUrl() / mediaVariants() — delivery URL resolution (CDN or signed).
 *
 * All writes to media/media_jobs go through the service-role client so the
 * worker (which runs outside the browser auth context) can claim/complete jobs.
 * Client-facing reads go through the normal RLS client.
 */

import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { randomUUID } from "node:crypto";
import {
  bucketFor,
  extOf,
  isMediaId,
  isOwnerId,
  isValidObjectPath,
  mimeForExt,
  originalPath,
  stagingPath,
} from "./storage.ts";
import {
  type MediaRecord,
  type MediaJobRecord,
  type PreparedUpload,
  IMAGE_VARIANT_WIDTHS,
  MAX_BYTES_BY_KIND,
  type ImageProcessConfig,
  DEFAULT_IMAGE_CONFIG,
  MEDIA_BUCKETS,
  type MediaKind,
} from "./types.ts";

const UUID_RE = /^[0-9a-fA-F-]{36}$/;

/** Rate-limit key prefix used by the API layer; actual limiting lives there. */
export const MEDIA_RATE_LIMITS = {
  prepare: "media.prepare",
  finalize: "media.finalize",
} as const;

/**
 * Resolve a delivery URL for a media record.
 *
 * Public image variants and posters/thumbnails go through the Cloudflare media
 * host (media.system101.network) when configured, else Supabase public URLs.
 * Originals, private video and HLS use short-lived Supabase signed URLs so
 * authorization is enforced per-request and nothing leaks through shared caches.
 */
export async function mediaUrl(
  record: MediaRecord,
  variant?: string,
): Promise<string | null> {
  const ownerId = record.owner_id;
  const mediaId = record.media_id;

  if (record.media_type === "image") {
    const path = variant
      ? record.optimized_paths[variant] ?? null
      : record.optimized_paths.original ?? record.original_path;
    if (!path) return null;
    return resolveImageUrl(bucketFor(record.kind, "image"), path);
  }

  // Video: prefer processed rendition, fall back to the original signed URL.
  const videoBucket = bucketFor(record.kind, "video");
  if (record.processing_status === "ready") {
    const path = variant
      ? record.optimized_paths[variant] ?? null
      : record.optimized_paths.original ?? record.original_path;
    if (!path) return null;
    return signedUrl(videoBucket, path);
  }
  return signedUrl(videoBucket, record.original_path);
}

/** Resolve all optimized variants for an image record. */
export async function mediaVariants(
  record: MediaRecord,
): Promise<Record<string, string | null>> {
  const result: Record<string, string | null> = {};
  if (record.media_type !== "image") return result;
  await Promise.all(
    Object.entries(record.optimized_paths).map(async ([variant, path]) => {
      if (!path) { result[variant] = null; return; }
      result[variant] = await resolveImageUrl(bucketFor(record.kind, "image"), path);
    }),
  );
  return result;
}

/** Resolve a signed URL for private/original content (TTL 1 hour). */
export async function signedUrl(bucket: string, path: string): Promise<string | null> {
  const admin = supabaseAdmin();
  const { data } = await admin.storage.from(bucket).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/** Batch signed URLs for private media. */
export async function signedUrls(bucket: string, paths: string[]): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  const result: Record<string, string> = {};
  if (unique.length === 0) return result;
  const admin = supabaseAdmin();
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    const { data } = await admin.storage.from(bucket).createSignedUrls(chunk, 3600);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl) result[row.path] = row.signedUrl;
    }
  }
  return result;
}

/**
 * Public image URL via the media CDN host when configured; otherwise the
 * Supabase public object URL. Never signs private buckets.
 */
async function resolveImageUrl(bucket: string, path: string): Promise<string | null> {
  const mediaOrigin =
    typeof process !== "undefined" && process.env.NEXT_PUBLIC_MEDIA_ORIGIN
      ? process.env.NEXT_PUBLIC_MEDIA_ORIGIN
      : undefined;
  const disabled =
    typeof process !== "undefined" && process.env.NEXT_PUBLIC_MEDIA_DISABLED === "1";

  if (!disabled && mediaOrigin) {
    const origin = mediaOrigin.replace(/\/$/, "");
    return `${origin}/${bucket}/${encodePath(path)}`;
  }
  // Fall back to Supabase public object URL.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return null;
  return `${url}/storage/v1/object/public/${bucket}/${encodePath(path)}`;
}

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

/**
 * Prepare a new upload: insert a media row (status pending), insert a queue
 * job, and return a signed upload URL so the client can PUT the file directly
 * to Supabase staging without exposing service credentials.
 */
export async function prepareUpload(input: {
  ownerId: string;
  kind: MediaKind;
  mediaType: "image" | "video";
  mime: string;
  ext: string;
  size: number;
  config?: Partial<ImageProcessConfig>;
}): Promise<PreparedUpload> {
  const { ownerId, kind, mediaType, mime, ext, size, config } = input;

  if (!isOwnerId(ownerId)) throw new Error("Invalid owner id.");
  const maxBytes = MAX_BYTES_BY_KIND[kind as keyof typeof MAX_BYTES_BY_KIND];
  if (!Number.isFinite(maxBytes) || size > maxBytes) {
    throw new Error(`File exceeds the ${kind} size limit.`);
  }

  const mediaId = randomUUID();
  const uploadExt = ext.toLowerCase().replace(/^\./, "");
  const path = stagingPath(ownerId, mediaId, uploadExt);
  const bucket = bucketFor(kind, "original");

  const admin = supabaseAdmin();
  const mediaPayload: Record<string, unknown> = {
    id: mediaId,
    owner_id: ownerId,
    media_type: mediaType,
    kind,
    original_path: path,
    mime_type: mime,
    file_size: size,
    processing_status: "pending",
    optimized_paths: {},
    available_resolutions: [],
  };
  const { error: insertError } = await admin.from("media").insert(mediaPayload).select("media_id").single();
  if (insertError) throw new Error("Could not register media upload.");

  const jobPayload: Record<string, unknown> = {
    owner_id: ownerId,
    kind,
    media_type: mediaType,
    bucket,
    path,
    mime,
    size,
    config: config ?? DEFAULT_IMAGE_CONFIG,
  };
  const { data: jobRow, error: jobError } = await admin
    .from("media_jobs")
    .insert({
      media_id: mediaId,
      job_type: mediaType === "video" ? "video_process" : "image_optimize",
      status: "queued",
      payload: jobPayload,
    })
    .select("job_id")
    .single();
  if (jobError || !jobRow?.job_id) throw new Error("Could not create processing job.");

  const { data: signed, error: signError } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(path);
  if (signError || !signed?.token) {
    // Roll back media + job so nothing is left half-registered.
    await admin.from("media").delete().eq("media_id", mediaId);
    await admin.from("media_jobs").delete().eq("job_id", jobRow.job_id);
    throw new Error("Could not prepare upload credentials.");
  }

  return {
    media_id: mediaId,
    upload_path: path,
    upload_token: signed.token,
    bucket,
    job_id: jobRow.job_id as string,
  };
}

/**
 * Mark the original upload as received and flip media status to processing.
 * Called by the API after the client signals upload completion (or by the
 * worker when it detects the object already landed).
 */
export async function confirmOriginalReceived(mediaId: string): Promise<void> {
  if (!isMediaId(mediaId)) throw new Error("Invalid media id.");
  const admin = supabaseAdmin();
  const { error } = await admin
    .from("media")
    .update({ processing_status: "processing", updated_at: new Date().toISOString() })
    .eq("media_id", mediaId)
    .eq("processing_status", "pending");
  if (error) throw new Error("Could not confirm upload.");
}

/**
 * Worker claims the oldest due, unclaimed job. Uses SKIP LOCKED so multiple
 * workers never process the same job. Returns null when the queue is empty.
 */
export async function claimJob(workerId: string): Promise<MediaJobRecord | null> {
  if (!workerId) throw new Error("Worker id required.");
  const admin = supabaseAdmin();
  // Claim one row atomically: update ... returning ... skip locked.
  const { data, error } = await admin.rpc("claim_media_job", { p_worker_id: workerId });
  if (error || !data) return null;
  return data as unknown as MediaJobRecord;
}

/** Worker marks a job completed and the media row ready with variant paths. */
export async function completeJob(input: {
  jobId: string;
  mediaId: string;
  optimizedPaths: Record<string, string>;
  availableResolutions: string[];
  processedWidth?: number | null;
  processedHeight?: number | null;
  durationSeconds?: number | null;
  thumbnailPath?: string | null;
  posterPath?: string | null;
  result?: Record<string, unknown>;
}): Promise<void> {
  const admin = supabaseAdmin();
  const {
    jobId, mediaId, optimizedPaths, availableResolutions,
    processedWidth, processedHeight, durationSeconds,
    thumbnailPath, posterPath, result,
  } = input;

  const { error } = await admin.rpc("finish_media_job", {
    p_job_id: jobId,
    p_media_id: mediaId,
    p_optimized_paths: optimizedPaths,
    p_available_resolutions: availableResolutions,
    p_processed_width: processedWidth ?? null,
    p_processed_height: processedHeight ?? null,
    p_duration_seconds: durationSeconds ?? null,
    p_thumbnail_path: thumbnailPath ?? null,
    p_poster_path: posterPath ?? null,
    p_result: result ?? {},
  });
  if (error) throw new Error(`Job completion failed: ${error.message}`);
}

/** Worker records a failed job with backoff scheduling. */
export async function failJob(input: {
  jobId: string;
  error: string;
  retryInSeconds: number;
}): Promise<void> {
  const admin = supabaseAdmin();
  const { error } = await admin.rpc("fail_media_job", {
    p_job_id: input.jobId,
    p_error: input.error,
    p_retry_in_seconds: input.retryInSeconds,
  });
  if (error) throw new Error(`Job failure record failed: ${error.message}`);
}

/**
 * Get a media record by id (owner-read via RLS when called from the browser;
 * service-role bypasses RLS when called from the worker/admin).
 */
export async function getMedia(mediaId: string, useAdmin = false): Promise<MediaRecord | null> {
  if (!isMediaId(mediaId)) return null;
  const client = useAdmin ? supabaseAdmin() : await supabaseServer();
  const { data } = await client.from("media").select("*").eq("media_id", mediaId).maybeSingle();
  return (data as MediaRecord | null) ?? null;
}

/** List pending/processing jobs for a media record (owner read). */
export async function listMediaJobs(mediaId: string): Promise<MediaJobRecord[]> {
  if (!isMediaId(mediaId)) return [];
  const sb = await supabaseServer();
  const { data } = await sb
    .from("media_jobs")
    .select("*")
    .eq("media_id", mediaId)
    .order("created_at", { ascending: false });
  return (data as MediaJobRecord[]) ?? [];
}
