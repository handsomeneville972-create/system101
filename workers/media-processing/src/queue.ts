/**
 * PostgreSQL-backed media job queue client for the worker.
 *
 * Uses the service-role client so the worker can claim/complete/fail jobs
 * without user auth context. service_role bypasses RLS, which is intended:
 * the worker is a trusted background process.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
      throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the media worker.");
    }
    client = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export type QueuedJob = {
  job_id: string;
  media_id: string;
  job_type: string;
  status: string;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  worker_id: string | null;
  scheduled_at: string;
  payload: Record<string, unknown>;
};

/** Claim the oldest due, unclaimed job. Returns null when the queue is empty. */
export async function claimJob(workerId: string): Promise<QueuedJob | null> {
  const { data, error } = await db().rpc("claim_media_job", { p_worker_id: workerId });
  if (error) throw new Error(`claim_media_job: ${error.message}`);
  if (!data) return null;
  return data as unknown as QueuedJob;
}

export type FinishInput = {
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
};

/** Mark a job completed and flip the media row to ready. */
export async function finishJob(input: FinishInput): Promise<void> {
  const { error } = await db().rpc("finish_media_job", {
    p_job_id: input.jobId,
    p_media_id: input.mediaId,
    p_optimized_paths: input.optimizedPaths,
    p_available_resolutions: input.availableResolutions,
    p_processed_width: input.processedWidth ?? null,
    p_processed_height: input.processedHeight ?? null,
    p_duration_seconds: input.durationSeconds ?? null,
    p_thumbnail_path: input.thumbnailPath ?? null,
    p_poster_path: input.posterPath ?? null,
    p_result: input.result ?? {},
  });
  if (error) throw new Error(`finish_media_job: ${error.message}`);
}

export type FailInput = {
  jobId: string;
  error: string;
  retryInSeconds: number;
};

/** Record a failure with exponential backoff, or mark permanently failed. */
export async function failJob(input: FailInput): Promise<void> {
  const { error } = await db().rpc("fail_media_job", {
    p_job_id: input.jobId,
    p_error: input.error,
    p_retry_in_seconds: input.retryInSeconds,
  });
  if (error) throw new Error(`fail_media_job: ${error.message}`);
}
