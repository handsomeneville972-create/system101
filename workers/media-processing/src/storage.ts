/**
 * Supabase Storage helpers for the media worker.
 *
 * Runs server-side only with the service-role key. Never exposes credentials
 * to the browser. Downloads originals from staging, uploads processed variants
 * to the canonical media buckets.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let client: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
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

/** Download an object's bytes from a bucket. */
export async function downloadBytes(bucket: string, path: string): Promise<Buffer> {
  const sb = supabaseAdmin();
  const { data, error } = await sb.storage.from(bucket).download(path);
  if (error || !data) throw new Error(`Storage download failed for ${bucket}/${path}: ${error?.message ?? "no data"}`);
  const arrayBuffer = await data.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/** Upload a buffer to a bucket with the given content type and cache control. */
export async function uploadBuffer(input: {
  bucket: string;
  path: string;
  data: Buffer;
  contentType: string;
  cacheControl?: string;
}): Promise<void> {
  const sb = supabaseAdmin();
  const { error } = await sb.storage.from(input.bucket).upload(input.path, input.data, {
    contentType: input.contentType,
    cacheControl: input.cacheControl ?? "public, max-age=31536000, immutable",
    upsert: false,
  });
  if (error) throw new Error(`Storage upload failed for ${input.bucket}/${input.path}: ${error.message}`);
}

/** Remove a list of objects (best-effort cleanup). */
export async function removeObjects(bucket: string, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const sb = supabaseAdmin();
  await sb.storage.from(bucket).remove(paths).catch(() => {
    // Best-effort cleanup; a leftover object must not fail a completed job.
  });
}

/** List objects in a folder (used to confirm an upload landed). */
export async function listFolder(bucket: string, folder: string, search?: string): Promise<Array<{ name: string; metadata?: Record<string, unknown> }>> {
  const sb = supabaseAdmin();
  const { data, error } = await sb.storage.from(bucket).list(folder, { search, limit: 50 });
  if (error) throw new Error(`Storage list failed for ${bucket}/${folder}: ${error.message}`);
  return (data ?? []).map((entry) => ({
    name: entry.name,
    metadata: entry.metadata as Record<string, unknown> | undefined,
  }));
}
