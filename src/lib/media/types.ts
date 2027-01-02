/**
 * Shared types for the centralized media optimization engine.
 *
 * These types describe the contract between the Next.js app (upload
 * orchestration + delivery), the database (media registry + job queue) and the
 * independent media worker (Sharp + FFmpeg processing).
 */

export type MediaKind =
  | "avatar"
  | "group_avatar"
  | "group_banner"
  | "feed"
  | "feed_thumbnail"
  | "chat"
  | "story"
  | "attachment";

export type MediaType = "image" | "video";

export type ProcessingStatus = "pending" | "processing" | "ready" | "failed";

export type JobType = "image_optimize" | "video_process" | "thumbnail" | "reprocess";

export type JobStatus = "queued" | "processing" | "completed" | "failed";

export interface MediaRecord {
  media_id: string;
  owner_id: string;
  media_type: MediaType;
  kind: MediaKind;
  original_path: string;
  optimized_paths: Record<string, string>;
  mime_type: string;
  file_size: number;
  original_width: number | null;
  original_height: number | null;
  processed_width: number | null;
  processed_height: number | null;
  duration_seconds: number | null;
  available_resolutions: string[];
  thumbnail_path: string | null;
  poster_path: string | null;
  processing_status: ProcessingStatus;
  processing_error: string | null;
  media_version: number;
  created_at: string;
  updated_at: string;
}

export interface MediaJobRecord {
  job_id: string;
  media_id: string;
  job_type: JobType;
  status: JobStatus;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  worker_id: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  scheduled_at: string;
  payload: Record<string, unknown>;
  result: Record<string, unknown>;
}

/**
 * Result of registering a new upload before the client sends bytes.
 */
export interface PreparedUpload {
  media_id: string;
  upload_path: string;
  upload_token: string;
  bucket: string;
  job_id: string;
}

/**
 * Image variant descriptor produced by the worker.
 */
export interface ImageVariant {
  width: number;
  height: number;
  format: "webp" | "avif" | "jpeg" | "png";
  path: string;
  size: number;
  quality: number;
}

/**
 * Video rendition descriptor produced by the worker.
 */
export interface VideoRendition {
  height: number; // 360, 480, 720, 1080
  path: string;
  size: number;
  bitrate_kbps: number;
}

/**
 * HLS descriptor produced by the worker.
 */
export interface HlsOutput {
  master_playlist_path: string;
  variant_playlists: Record<string, string>; // resolution -> playlist path
  segments: string[];
}

/**
 * Configuration for image processing. All quality values are 1-100.
 */
export interface ImageProcessConfig {
  jpegQuality: number;
  webpQuality: number;
  avifQuality: number;
  maxWidth: number;
  progressive: boolean;
}

/**
 * Default processing quality. Conservative: good visual fidelity, real
 * compression wins. Individual callers can override per kind.
 */
export const DEFAULT_IMAGE_CONFIG: ImageProcessConfig = {
  jpegQuality: 84,
  webpQuality: 82,
  avifQuality: 34,
  maxWidth: 1920,
  progressive: true,
};

/**
 * Per-kind target variant widths (maximum dimensions). The worker never
 * upscales, so small sources only get the variants that fit.
 */
export const IMAGE_VARIANT_WIDTHS: Record<MediaKind, number[]> = {
  avatar: [128, 256],
  group_avatar: [128, 256],
  group_banner: [640, 1280, 1920],
  feed: [320, 720, 1080],
  feed_thumbnail: [320],
  chat: [320, 720, 1080],
  story: [720, 1080],
  attachment: [720, 1080],
};

/**
 * Video rendition heights never exceeding the source. 360/480/720/1080.
 */
export const VIDEO_RENDITION_HEIGHTS = [360, 480, 720, 1080];

/**
 * Storage bucket names reused from the existing Supabase layout. New buckets
 * are only added where the existing set cannot express the required
 * public/private separation.
 */
export const MEDIA_BUCKETS = {
  /** Original, unmodified uploads (private). */
  original: "media-originals",
  /** Optimized image variants (public). */
  images: "media-images",
  /** Video MP4 renditions (private, signed delivery). */
  video: "media-videos",
  /** Video thumbnails / posters (public). */
  thumbnails: "media-thumbnails",
  /** HLS playlists + segments (private, signed delivery). */
  hls: "media-hls",
} as const;

export type MediaBucket = (typeof MEDIA_BUCKETS)[keyof typeof MEDIA_BUCKETS];

/**
 * Maximum bytes per upload by media kind. The worker re-validates; the client
 * enforces a cheaper pre-check so users get fast feedback.
 */
export const MAX_BYTES_BY_KIND: Record<MediaKind, number> = {
  avatar: 2 * 1024 * 1024, // 2 MB
  group_avatar: 5 * 1024 * 1024, // 5 MB
  group_banner: 8 * 1024 * 1024, // 8 MB
  feed: 12 * 1024 * 1024, // 12 MB
  feed_thumbnail: 12 * 1024 * 1024,
  chat: 10 * 1024 * 1024, // 10 MB
  story: 8 * 1024 * 1024, // 8 MB
  attachment: 20 * 1024 * 1024, // 20 MB
} as const;

/**
 * Maximum video duration in seconds by kind. Plan entitlements may tighten
 * this further at the API layer.
 */
export const MAX_VIDEO_SECONDS_BY_KIND: Record<MediaKind, number> = {
  feed: 300, // 5 minutes
  chat: 120, // 2 minutes
  story: 60, // 1 minute
  attachment: 600, // 10 minutes
  avatar: 0,
  group_avatar: 0,
  group_banner: 0,
  feed_thumbnail: 0,
} as const;

/**
 * Maximum pixel dimension for any image side (decompression-bomb backstop).
 */
export const MAX_IMAGE_DIMENSION = 8192;

/**
 * Image file signatures (magic bytes). Used for real file-type validation
 * instead of trusting client-provided MIME types.
 */
export const IMAGE_SIGNATURES: Record<
  string,
  { mime: string; ext: string; signature: number[] }[]
> = {
  jpg: [
    { mime: "image/jpeg", ext: "jpg", signature: [0xff, 0xd8, 0xff] },
  ],
  png: [
    { mime: "image/png", ext: "png", signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  ],
  webp: [
    { mime: "image/webp", ext: "webp", signature: [0x52, 0x49, 0x46, 0x46] }, // RIFF....WEBP
  ],
  gif: [
    { mime: "image/gif", ext: "gif", signature: [0x47, 0x49, 0x46] }, // GIF
  ],
  avif: [
    { mime: "image/avif", ext: "avif", signature: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66] },
  ],
  heic: [
    { mime: "image/heic", ext: "heic", signature: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63] },
    { mime: "image/heic", ext: "heic", signature: [0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63] },
  ],
} as const;

/**
 * Video file signatures.
 */
export const VIDEO_SIGNATURES: Record<
  string,
  { mime: string; ext: string; signature: number[] }[]
> = {
  mp4: [
    { mime: "video/mp4", ext: "mp4", signature: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70] },
    { mime: "video/mp4", ext: "mp4", signature: [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70] },
  ],
  mov: [
    { mime: "video/quicktime", ext: "mov", signature: [0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20] },
  ],
} as const;
