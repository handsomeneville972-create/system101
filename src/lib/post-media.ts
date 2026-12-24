/**
 * Shared rules for Home post and Suggy images. Kept free of server imports so
 * client uploaders and server actions use the same limits and path checks.
 */

export const POST_MEDIA_BUCKET = "post-media" as const;
export const POST_MEDIA_MAX_IMAGES = 4;
export const POST_MEDIA_MAX_BYTES = 10 * 1024 * 1024;

export const POST_MEDIA_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type PostMediaMime = (typeof POST_MEDIA_MIME_TYPES)[number];

const EXTENSION_BY_MIME: Record<PostMediaMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function isPostMediaMime(value: string): value is PostMediaMime {
  return (POST_MEDIA_MIME_TYPES as readonly string[]).includes(value);
}

export function postMediaExtension(mime: string): string | null {
  return isPostMediaMime(mime) ? EXTENSION_BY_MIME[mime] : null;
}

const MIME_BY_EXTENSION: Record<string, PostMediaMime> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

/**
 * Resolve a usable MIME type. Some Android/WebView file pickers return an
 * empty or generic type for camera/gallery images, so fall back to the
 * filename extension before rejecting the file.
 */
export function normalizePostMediaMime(file: {
  type?: string;
  name?: string;
}): PostMediaMime | null {
  const raw = (file.type || "").toLowerCase().split(";")[0].trim();
  if (isPostMediaMime(raw)) return raw;
  const ext = (file.name || "").toLowerCase().split(".").pop() ?? "";
  return MIME_BY_EXTENSION[ext] ?? null;
}

export function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

/** New post/suggy media paths are `{userId}/{uuid}.{ext}` (two segments). */
export function isOwnPostMediaPath(path: string, userId: string): boolean {
  if (typeof path !== "string" || !userId) return false;
  if (
    path.length > 220 ||
    path.includes("..") ||
    path.includes("\\") ||
    !/^[0-9a-fA-F-]{36}\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|gif)$/.test(path)
  ) {
    return false;
  }
  return path.startsWith(`${userId}/`);
}

export function validatePostMediaPaths(
  paths: unknown,
  userId: string
):
  | { ok: true; paths: string[] }
  | { ok: false; error: string } {
  if (paths === undefined || paths === null) return { ok: true, paths: [] };
  if (!Array.isArray(paths)) return { ok: false, error: "Those images are not valid." };
  if (paths.length > POST_MEDIA_MAX_IMAGES) {
    return { ok: false, error: `Add up to ${POST_MEDIA_MAX_IMAGES} images.` };
  }
  const clean: string[] = [];
  for (const item of paths) {
    if (typeof item !== "string" || !isOwnPostMediaPath(item, userId)) {
      return { ok: false, error: "Those images could not be verified. Upload them again." };
    }
    if (!clean.includes(item)) clean.push(item);
  }
  return { ok: true, paths: clean };
}

/**
 * Which private bucket holds a Suggy media entry.
 * - `https://...` external URLs are returned as-is by callers.
 * - `{userId}/{file}` (two segments) -> new post-media bucket.
 * - `{conversationId}/{userId}/{file}` (three segments) -> legacy chat bucket
 *   used by signals created inside group chat before post-media existed.
 */
export function mediaBucketForPath(path: string): "post-media" | "chat" {
  return path.split("/").filter(Boolean).length >= 3 ? "chat" : "post-media";
}

export function clientMediaError(file: File, index: number): string | null {
  const mime = normalizePostMediaMime(file);
  const isHeic = /\.(heic|heif)$/i.test(file.name) || /image\/hei[cf]/i.test(file.type || "");
  if (!mime) {
    return isHeic
      ? `Image ${index + 1}: HEIC photos cannot be read here. In your camera settings choose “Most Compatible” or export as JPEG.`
      : `Image ${index + 1}: use JPEG, PNG, WebP or GIF.`;
  }
  if (file.size <= 0) return `Image ${index + 1} is empty.`;
  // Files larger than the stored limit are resized in the browser first;
  // only reject genuinely enormous inputs.
  if (file.size > 60 * 1024 * 1024 && mime !== "image/gif") {
    return `Image ${index + 1} is too large to process. Choose one under 60 MB.`;
  }
  if (mime === "image/gif" && file.size > POST_MEDIA_MAX_BYTES) {
    return `Image ${index + 1}: GIFs must be ${Math.round(POST_MEDIA_MAX_BYTES / (1024 * 1024))} MB or smaller.`;
  }
  return null;
}
