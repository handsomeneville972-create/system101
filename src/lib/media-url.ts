/**
 * Central URL resolver for public image assets. Public buckets are delivered
 * through the Cloudflare Worker at media.system101.network; anything that is
 * not an allowlisted public image path must fall back to a private signed URL.
 *
 * Keep this module free of server-only imports so it stays safe to use from
 * any runtime. Set NEXT_PUBLIC_MEDIA_DISABLED=1 to roll back to signed URLs.
 */

export const PUBLIC_MEDIA_BUCKETS = [
  "avatars",
  "post-media",
  "app-icons",
  "app-screenshots",
  "ebook-covers",
] as const;

export type PublicMediaBucket = (typeof PUBLIC_MEDIA_BUCKETS)[number];

export const DEFAULT_MEDIA_ORIGIN = "https://media.system101.network";

/**
 * Brand overlay stored once in the public `avatars` bucket and served through
 * the Cloudflare media Worker. UUID filename keeps it immutable at the edge.
 */
export const BANNER_SPIDER_WEB_PATH =
  "brand/spider-web-overlay-7c49e4f1-6f07-4091-bf53-6b7f4396f388.png";

const PUBLIC_BUCKET_SET = new Set<string>(PUBLIC_MEDIA_BUCKETS);
const SEGMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,179}$/;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif)$/i;
const VERSION_RE = /^[A-Za-z0-9._-]{1,64}$/;

export function isPublicMediaBucket(
  bucket: string
): bucket is PublicMediaBucket {
  return PUBLIC_BUCKET_SET.has(bucket);
}

/**
 * Storage object keys are `{owner}/{file}` (up to 8 segments). Only plain
 * image objects are routed to the public media host.
 */
export function isValidMediaObjectPath(path: string): boolean {
  if (!path || path.length > 1024) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return false;
  if (/[\u0000-\u001f\u007f]/.test(path)) return false;
  if (/%2f|%5c|%2e%2e|%00/i.test(path)) return false;
  if (path.includes("\\")) return false;
  const segments = path.split("/");
  if (segments.length < 2 || segments.length > 8) return false;
  for (const segment of segments) {
    if (!SEGMENT_RE.test(segment)) return false;
  }
  return IMAGE_EXT_RE.test(segments[segments.length - 1]);
}

function configuredMediaOrigin(): string | null {
  if (process.env.NEXT_PUBLIC_MEDIA_DISABLED === "1") return null;
  const raw = (
    process.env.NEXT_PUBLIC_MEDIA_ORIGIN ?? DEFAULT_MEDIA_ORIGIN
  ).trim();
  if (!raw || raw.toLowerCase() === "off") return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export type PublicMediaUrlOptions = {
  origin?: string | null;
  disabled?: boolean;
  version?: string | null;
};

/**
 * Build the canonical public URL for an allowlisted public image. Returns
 * null when the bucket is private, the path is unsafe/not an image, or media
 * delivery is disabled; callers then fall back to Supabase signed URLs.
 */
export function publicMediaUrl(
  bucket: string,
  path: string | null | undefined,
  options: PublicMediaUrlOptions = {}
): string | null {
  if (!path || !isPublicMediaBucket(bucket)) return null;
  if (!isValidMediaObjectPath(path)) return null;
  if (options.disabled) return null;
  const origin =
    options.origin !== undefined ? options.origin : configuredMediaOrigin();
  if (!origin) return null;
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const base = `${origin}/${bucket}/${encodedPath}`;
  if (options.version && VERSION_RE.test(options.version)) {
    return `${base}?v=${encodeURIComponent(options.version)}`;
  }
  return base;
}

/**
 * Brand spider-web overlay URL on the Cloudflare media CDN. It keeps using
 * the media host even when general image resolution is rolled back, unless
 * the origin/env is explicitly invalid.
 */
export function bannerSpiderWebUrl(): string | null {
  return (
    publicMediaUrl("avatars", BANNER_SPIDER_WEB_PATH) ??
    publicMediaUrl("avatars", BANNER_SPIDER_WEB_PATH, {
      origin: DEFAULT_MEDIA_ORIGIN,
    })
  );
}
