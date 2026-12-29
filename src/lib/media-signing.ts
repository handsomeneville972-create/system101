import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { TAGS } from "@/lib/cache";
import { publicMediaUrl } from "@/lib/media-url";
import { isExternalUrl } from "@/lib/post-media";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const SIGNED_URL_TTL_SECONDS = 3600;

/** Reject URLs, traversal and control characters before asking Supabase to sign. */
function isSafeFallbackPath(path: string): boolean {
  if (!path || path.length > 1024) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return false;
  if (/[\u0000-\u001f\u007f]/.test(path)) return false;
  if (path.startsWith("/") || path.includes("\\")) return false;
  const segments = path.split("/");
  return segments.every(
    (segment) => segment !== "" && segment !== "." && segment !== ".."
  );
}

/**
 * Resolve Storage paths to public media-host URLs where safe, and fall back
 * to Supabase signed URLs for private buckets or legacy/unrecognised paths.
 * External URLs and unsafe paths are ignored so callers keep their own
 * pass-through handling for external avatars/chat media.
 */
export async function resolveStorageUrls(
  bucket: string,
  paths: string[]
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(paths.filter(Boolean)));
  const result: Record<string, string> = {};
  if (unique.length === 0) return result;

  const fallback: string[] = [];
  for (const path of unique) {
    const publicUrl = publicMediaUrl(bucket, path);
    if (publicUrl) result[path] = publicUrl;
    else if (isSafeFallbackPath(path)) fallback.push(path);
  }
  if (fallback.length === 0) return result;

  const admin = supabaseAdmin();
  for (let index = 0; index < fallback.length; index += 100) {
    const chunk = fallback.slice(index, index + 100);
    const { data } = await admin.storage
      .from(bucket)
      .createSignedUrls(chunk, SIGNED_URL_TTL_SECONDS);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl) result[row.path] = row.signedUrl;
    }
  }
  return result;
}

/** Resolve a single Storage object path. */
export async function resolveStorageUrl(
  bucket: string,
  path: string | null | undefined
): Promise<string | null> {
  if (!path) return null;
  const publicUrl = publicMediaUrl(bucket, path);
  if (publicUrl) return publicUrl;
  const urls = await resolveStorageUrls(bucket, [path]);
  return urls[path] ?? null;
}

type CacheableBucket = "avatars" | "post-media" | "videos";

/**
 * Batch-resolve Storage paths with a short cross-request cache that always
 * expires well before any fallback signed URLs themselves (1 hour).
 */
export async function cachedSignedUrls(
  bucket: CacheableBucket,
  paths: string[]
): Promise<Record<string, string>> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 2400 });
  cacheTag(
    bucket === "avatars"
      ? TAGS.avatars
      : bucket === "videos"
        ? TAGS.postMedia
        : TAGS.postMedia,
  );

  const unique = Array.from(new Set(paths.filter(Boolean)));
  const result: Record<string, string> = {};
  if (unique.length === 0) return result;

  const storagePaths: string[] = [];
  for (const path of unique) {
    if (bucket === "avatars" ? isExternalAvatarUrl(path) : isExternalUrl(path)) {
      result[path] = path;
    } else {
      storagePaths.push(path);
    }
  }
  if (storagePaths.length === 0) return result;

  const resolved = await resolveStorageUrls(bucket, storagePaths);
  return { ...result, ...resolved };
}

/** Request-scoped helper for private chat media. */
export const requestSignedChatPaths = cache(
  async (bucket: "chat", paths: string[]): Promise<Record<string, string>> =>
    resolveStorageUrls(bucket, paths)
);
