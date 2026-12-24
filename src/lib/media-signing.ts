import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { TAGS } from "@/lib/cache";
import { isExternalUrl } from "@/lib/post-media";
import { supabaseAdmin } from "@/lib/supabase-admin";

const SIGNED_URL_TTL_SECONDS = 3600;

type CacheableBucket = "avatars" | "post-media";

/**
 * Batch-sign Storage paths with a short cross-request cache that always
 * expires well before the signed URLs themselves (1 hour). Avatars and post
 * media are shared member content, so caching these URLs is safe.
 */
export async function cachedSignedUrls(
  bucket: CacheableBucket,
  paths: string[]
): Promise<Record<string, string>> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 2400 });
  cacheTag(bucket === "avatars" ? TAGS.avatars : TAGS.postMedia);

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

  const admin = supabaseAdmin();
  for (let index = 0; index < storagePaths.length; index += 100) {
    const chunk = storagePaths.slice(index, index + 100);
    const { data } = await admin.storage
      .from(bucket)
      .createSignedUrls(chunk, SIGNED_URL_TTL_SECONDS);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl) result[row.path] = row.signedUrl;
    }
  }
  return result;
}

/** Request-scoped helper for a single page using both post-media and chat. */
export const requestSignedChatPaths = cache(
  async (bucket: "chat", paths: string[]): Promise<Record<string, string>> => {
    const unique = Array.from(new Set(paths.filter(Boolean)));
    const result: Record<string, string> = {};
    if (unique.length === 0) return result;
    const admin = supabaseAdmin();
    for (let index = 0; index < unique.length; index += 100) {
      const chunk = unique.slice(index, index + 100);
      const { data } = await admin.storage
        .from(bucket)
        .createSignedUrls(chunk, SIGNED_URL_TTL_SECONDS);
      for (const row of data ?? []) {
        if (row.path && row.signedUrl) result[row.path] = row.signedUrl;
      }
    }
    return result;
  }
);
