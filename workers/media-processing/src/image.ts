/**
 * Image processing with Sharp.
 *
 * Processes one image upload into optimized responsive variants:
 *   * Validates the real file signature (not client MIME).
 *   * Corrects EXIF orientation.
 *   * Converts to a consistent color space (sRGB).
 *   * Strips unnecessary metadata.
 *   * Resizes without upscaling.
 *   * Compresses with configurable quality.
 *   * Emits WebP and AVIF variants.
 *   * Preserves transparency.
 *   * Preserves animated images (WebP/GIF animation kept as-is).
 *   * Generates per-kind responsive widths (max dimensions, never upscale).
 *   * Skips variants larger than the source for small images.
 *
 * Output variants are uploaded to the public `media-images` bucket and the
 * media row is flipped to ready via the queue client.
 */

import sharp, { type Sharp } from "sharp";
import { downloadBytes, uploadBuffer, removeObjects } from "./storage";
import { finishJob, failJob, type QueuedJob } from "./queue";

/** Base backoff in seconds; fail_job applies 2^attempts * base capped at 24h. */
const BACKOFF_BASE_SECONDS = 30;

/** Animated image extensions we keep as-is rather than collapsing to a still. */
const ANIMATED_EXT = new Set(["gif", "webp"]);

/** Per-kind target variant widths (maximum dimensions, never upscale). */
const IMAGE_VARIANT_WIDTHS: Record<string, number[]> = {
  avatar: [128, 256],
  group_avatar: [128, 256],
  group_banner: [640, 1280, 1920],
  feed: [320, 720, 1080],
  feed_thumbnail: [320],
  chat: [320, 720, 1080],
  story: [720, 1080],
  attachment: [720, 1080],
} as const;

const MAX_IMAGE_DIMENSION = 16384;

const DEFAULT_IMAGE_CONFIG = {
  jpegQuality: 84,
  webpQuality: 82,
  avifQuality: 34,
  maxWidth: 1920,
  progressive: true,
} as const;

type ProcessContext = {
  workerId: string;
  job: QueuedJob;
  ownerId: string;
  mediaId: string;
  kind: string;
  bucket: string;
  stagingPath: string;
  mime: string;
  ext: string;
  size: number;
  config: typeof DEFAULT_IMAGE_CONFIG;
};

type ImageVariant = {
  width: number;
  height: number;
  format: string;
  data: Buffer;
  size: number;
  quality: number;
};

/** Image file signatures (magic bytes). */
const IMAGE_SIGNATURES: Record<string, { mime: string; ext: string; signature: number[] }[]> = {
  jpg: [{ mime: "image/jpeg", ext: "jpg", signature: [0xff, 0xd8, 0xff] }],
  png: [{ mime: "image/png", ext: "png", signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
  webp: [{ mime: "image/webp", ext: "webp", signature: [0x52, 0x49, 0x46, 0x46] }],
  gif: [{ mime: "image/gif", ext: "gif", signature: [0x47, 0x49, 0x46] }],
  avif: [{ mime: "image/avif", ext: "avif", signature: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66] }],
  heic: [
    { mime: "image/heic", ext: "heic", signature: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63] },
    { mime: "image/heic", ext: "heic", signature: [0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63] },
  ],
} as const;

function detectImage(bytes: Uint8Array): { mime: string; ext: string } | null {
  const match = Object.values(IMAGE_SIGNATURES).flat().find((entry) =>
    entry.signature.every((b, i) => bytes[i] === b),
  );
  return match ?? null;
}

function extOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot <= 0) return "";
  return filename.slice(dot + 1).toLowerCase();
}

function mimeForExt(ext: string): string {
  const map: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    avif: "image/avif",
    heic: "image/heic",
  };
  return map[ext] ?? "application/octet-stream";
}

function imageVariantPath(ownerId: string, mediaId: string, width: number, format: string): string {
  return `media/${ownerId}/${mediaId}/images/${width}.${format}`;
}

function imageThumbnailPath(ownerId: string, mediaId: string, width: number, height: number, format: string): string {
  return `media/${ownerId}/${mediaId}/thumbnails/${width}x${height}.${format}`;
}

function originalPath(ownerId: string, mediaId: string, ext: string): string {
  return `media/${ownerId}/${mediaId}/original.${ext}`;
}

export async function processImageJob(context: ProcessContext): Promise<void> {
  const { job, workerId, ownerId, mediaId, kind, bucket, stagingPath, mime, ext, size, config } = context;

  let original: Buffer;
  try {
    original = await downloadBytes(bucket, stagingPath);
  } catch (cause) {
    await scheduleRetry(job, `Could not download original: ${(cause as Error).message}`);
    return;
  }

  // 1) Real file-signature validation.
  const head = original.slice(0, 64);
  const detected = detectImage(head);
  const fileExt = ext.replace(/^\./, "");
  if (!detected || detected.ext !== fileExt) {
    await failPermanently(job, mediaId, "unsupported_format", "The image format could not be verified.");
    return;
  }

  // 2) Decompression-bomb guard.
  let sharpInstance: Sharp;
  try {
    sharpInstance = sharp(original, { failOnError: true, limitInputPixels: 268402689 });
    const metadata = await sharpInstance.metadata();
    if (metadata.width && metadata.width > MAX_IMAGE_DIMENSION) {
      await failPermanently(job, mediaId, "decompression_bomb", "Image is too large to process.");
      return;
    }
  } catch (cause) {
    await failPermanently(job, mediaId, "corrupt_image", "The image file is corrupt or unreadable.");
    return;
  }

  const isAnimated = ANIMATED_EXT.has(fileExt) && await isLikelyAnimated(original);

  try {
    const variants: ImageVariant[] = [];
    const optimizedPaths: Record<string, string> = {};
    const availableResolutions: string[] = [];
    let processedWidth: number | null = null;
    let processedHeight: number | null = null;
    let thumbnailPath: string | null = null;

    // Animated images: store the original animated file as-is; never collapse
    // to a still frame without an explicit product decision.
    if (isAnimated) {
      const animPath = imageVariantPath(ownerId, mediaId, 0, fileExt);
      await uploadBuffer({
        bucket: "media-images",
        path: animPath,
        data: original,
        contentType: mime,
        cacheControl: "public, max-age=31536000, immutable",
      });
      optimizedPaths.original = animPath;
      availableResolutions.push("animated");
      const meta = await sharp(original).metadata();
      processedWidth = meta.width ?? null;
      processedHeight = meta.height ?? null;
    } else {
      const targetWidths = IMAGE_VARIANT_WIDTHS[kind] ?? [720];
      const sourceMeta = await sharp(original).metadata();
      const sourceWidth = sourceMeta.width ?? 0;

      for (const width of targetWidths) {
        if (width > sourceWidth) continue; // never upscale
        for (const format of ["webp", "avif"] as const) {
          const variant = await renderVariant(sharpInstance, width, format, config);
          if (!variant) continue;
          const path = imageVariantPath(ownerId, mediaId, variant.width, variant.format);
          await uploadBuffer({
            bucket: "media-images",
            path,
            data: variant.data,
            contentType: mimeForExt(variant.format),
            cacheControl: "public, max-age=31536000, immutable",
          });
          optimizedPaths[`${variant.width}.${variant.format}`] = path;
          availableResolutions.push(`${variant.width}`);
          variants.push(variant);
        }
      }

      // Fallback: source smaller than all targets -> single variant at source size.
      if (variants.length === 0) {
        const width = Math.min(sourceWidth, 720);
        for (const format of ["webp", "avif"] as const) {
          const variant = await renderVariant(sharpInstance, width, format, config);
          if (!variant) continue;
          const path = imageVariantPath(ownerId, mediaId, variant.width, variant.format);
          await uploadBuffer({
            bucket: "media-images",
            path,
            data: variant.data,
            contentType: mimeForExt(variant.format),
            cacheControl: "public, max-age=31536000, immutable",
          });
          optimizedPaths[`${variant.width}.${variant.format}`] = path;
          availableResolutions.push(`${variant.width}`);
          variants.push(variant);
        }
      }

      processedWidth = sourceMeta.width ?? null;
      processedHeight = sourceMeta.height ?? null;

      // Thumbnail (smallest target width that fits).
      const fitting = targetWidths.filter((w) => w <= sourceWidth);
      const thumbWidth = fitting.length ? Math.min(...fitting) : sourceWidth;
      const thumb = await renderVariant(sharpInstance, thumbWidth, "webp", config);
      if (thumb) {
        thumbnailPath = imageThumbnailPath(ownerId, mediaId, thumb.width, thumb.height, "webp");
        await uploadBuffer({
          bucket: "media-images",
          path: thumbnailPath,
          data: thumb.data,
          contentType: "image/webp",
          cacheControl: "public, max-age=31536000, immutable",
        });
      }
    }

    optimizedPaths.original = optimizedPaths.original ?? originalPath(ownerId, mediaId, fileExt);

    await finishJob({
      jobId: job.job_id,
      mediaId,
      optimizedPaths,
      availableResolutions,
      processedWidth,
      processedHeight,
      thumbnailPath,
      result: { variantCount: variants.length, isAnimated, sourceBytes: size },
    });
  } catch (cause) {
    const message = (cause as Error).message;
    if (/corrupt|invalid|unsupported|too large/i.test(message)) {
      await failPermanently(job, mediaId, "processing_failed", message);
    } else {
      await scheduleRetry(job, message);
    }
  }
}

/** Render one resize+compress variant without upscaling. */
async function renderVariant(
  source: Sharp,
  width: number,
  format: "webp" | "avif",
  config: typeof DEFAULT_IMAGE_CONFIG,
): Promise<ImageVariant | null> {
  try {
    const pipeline = source
      .clone()
      .rotate() // auto EXIF orientation
      .resize({ width, fit: "inside", withoutEnlargement: true })
      .toColourspace("srgb");

    let output: Buffer;
    if (format === "webp") {
      output = await pipeline.webp({ quality: config.webpQuality, effort: 4, lossless: false }).toBuffer();
    } else {
      output = await pipeline.avif({ quality: config.avifQuality, effort: 4, lossless: false }).toBuffer();
    }

    const meta = await sharp(output).metadata();
    return {
      width: meta.width ?? width,
      height: meta.height ?? 0,
      format,
      data: output,
      size: output.length,
      quality: format === "webp" ? config.webpQuality : config.avifQuality,
    };
  } catch {
    return null;
  }
}

/** Best-effort animation detection (Sharp reports pages > 1 for multi-frame). */
async function isLikelyAnimated(buffer: Buffer): Promise<boolean> {
  try {
    const meta = await sharp(buffer).metadata();
    return Boolean(meta.pages && meta.pages > 1);
  } catch {
    return false;
  }
}

async function failPermanently(
  job: QueuedJob,
  mediaId: string,
  code: string,
  message: string,
): Promise<void> {
  await failJob({ jobId: job.job_id, error: `${code}: ${message}`, retryInSeconds: 0 });
}

async function scheduleRetry(job: QueuedJob, message: string): Promise<void> {
  await failJob({ jobId: job.job_id, error: message, retryInSeconds: BACKOFF_BASE_SECONDS });
}
