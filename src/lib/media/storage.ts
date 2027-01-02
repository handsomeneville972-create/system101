/**
 * Centralized media storage paths and bucket selection.
 *
 * Paths are versioned and predictable so the CDN can cache them immutably and
 * the worker can overwrite only when a new media_version is produced.
 *
 * Layout (adapted to existing Supabase folder conventions):
 *   media/{owner_id}/{media_id}/original.{ext}
 *   media/{owner_id}/{media_id}/images/{width}.{format}
 *   media/{owner_id}/{media_id}/video/{height}p.mp4
 *   media/{owner_id}/{media_id}/video/master.m3u8
 *   media/{owner_id}/{media_id}/video/{height}p/{index}.ts
 *   media/{owner_id}/{media_id}/thumbnails/poster.{format}
 *   media/{owner_id}/{media_id}/thumbnails/{width}x{height}.{format}
 *
 * Temporary staging lives under:
 *   staging/{owner_id}/{media_id}/original.{ext}
 */

import { MEDIA_BUCKETS, type MediaBucket, type MediaKind } from "./types.ts";

const UUID_RE = /^[0-9a-fA-F-]{36}$/;
const SEGMENT_RE = /^[A-Za-z0-9._-]{1,200}$/;

/** Sanitize a single path segment (owner id, media id, file name). */
export function safeSegment(value: string): boolean {
  if (!value || value.length > 200) return false;
  if (value === "." || value === "..") return false;
  if (/[\\/]/.test(value)) return false;
  if (/\0/.test(value)) return false;
  return SEGMENT_RE.test(value);
}

/** Validate an owner id (uuid) segment. */
export function isOwnerId(value: string): boolean {
  return UUID_RE.test(value);
}

/** Validate a media id (uuid) segment. */
export function isMediaId(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * Validate a full object path has safe segments and a recognized extension.
 */
export function isValidObjectPath(path: string): boolean {
  if (!path || path.length > 1024) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return false;
  if (/[\u0000-\u001f\u007f]/.test(path)) return false;
  if (path.includes("\\")) return false;
  if (/%2f|%5c|%2e%2e|%00/i.test(path)) return false;
  const segments = path.split("/");
  if (segments.length < 2 || segments.length > 10) return false;
  return segments.every((segment) => safeSegment(segment));
}

/** Extension without leading dot, lowercased. */
export function extOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot <= 0) return "";
  return filename.slice(dot + 1).toLowerCase();
}

/**
 * Original (staging -> original) object path. Versioned by media id so the
 * original is preserved across reprocessing.
 */
export function originalPath(ownerId: string, mediaId: string, ext: string): string {
  return `media/${ownerId}/${mediaId}/original.${ext}`;
}

/** Staging upload path used before processing completes. */
export function stagingPath(ownerId: string, mediaId: string, ext: string): string {
  return `staging/${ownerId}/${mediaId}/original.${ext}`;
}

/** Optimized image variant path. */
export function imageVariantPath(
  ownerId: string,
  mediaId: string,
  width: number,
  format: string,
): string {
  return `media/${ownerId}/${mediaId}/images/${width}.${format}`;
}

/** Image thumbnail path. */
export function imageThumbnailPath(
  ownerId: string,
  mediaId: string,
  width: number,
  height: number,
  format: string,
): string {
  return `media/${ownerId}/${mediaId}/thumbnails/${width}x${height}.${format}`;
}

/** Video rendition path. */
export function videoRenditionPath(
  ownerId: string,
  mediaId: string,
  height: number,
): string {
  return `media/${ownerId}/${mediaId}/video/${height}p.mp4`;
}

/** HLS master playlist path. */
export function hlsMasterPath(ownerId: string, mediaId: string): string {
  return `media/${ownerId}/${mediaId}/video/master.m3u8`;
}

/** HLS variant playlist path. */
export function hlsVariantPath(ownerId: string, mediaId: string, height: number): string {
  return `media/${ownerId}/${mediaId}/video/${height}p.m3u8`;
}

/** HLS segment path. */
export function hlsSegmentPath(
  ownerId: string,
  mediaId: string,
  height: number,
  index: number,
): string {
  return `media/${ownerId}/${mediaId}/video/${height}p/segment-${String(index).padStart(5, "0")}.ts`;
}

/** Video poster path. */
export function videoPosterPath(ownerId: string, mediaId: string, format: string): string {
  return `media/${ownerId}/${mediaId}/thumbnails/poster.${format}`;
}

/**
 * Select the bucket for a media kind and lifecycle stage.
 *
 * Originals and private video/HLS go to private buckets served through signed
 * URLs or the authenticated delivery proxy. Optimized images and video
 * posters/thumbnails go to public buckets served through the media CDN.
 */
export function bucketFor(kind: MediaKind, stage: "original" | "image" | "video" | "thumbnail" | "hls"): MediaBucket {
  switch (stage) {
    case "original":
      return MEDIA_BUCKETS.original;
    case "image":
      return MEDIA_BUCKETS.images;
    case "thumbnail":
      return MEDIA_BUCKETS.thumbnails;
    case "video":
      return MEDIA_BUCKETS.video;
    case "hls":
      return MEDIA_BUCKETS.hls;
    default:
      return MEDIA_BUCKETS.original;
  }
}

/**
 * MIME type for a file extension. Falls back to octet-stream.
 */
export function mimeForExt(ext: string): string {
  const map: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    avif: "image/avif",
    heic: "image/heic",
    mp4: "video/mp4",
    m4v: "video/mp4",
    mov: "video/quicktime",
    m3u8: "application/vnd.apple.mpegurl",
    ts: "video/mp2t",
  };
  return map[ext] ?? "application/octet-stream";
}
