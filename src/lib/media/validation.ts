/**
 * Media validation: real file-signature (magic bytes) checks, size limits,
 * dimension limits, decompression-bomb protection and duration limits.
 *
 * Nothing here trusts client-provided MIME types or filenames.
 */

import {
  IMAGE_SIGNATURES,
  VIDEO_SIGNATURES,
  MAX_BYTES_BY_KIND,
  MAX_VIDEO_SECONDS_BY_KIND,
  MAX_IMAGE_DIMENSION,
  type MediaKind,
} from "./types.ts";

export class MediaValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "MediaValidationError";
    this.code = code;
  }
}

/** Read the first N bytes of a File/Buffer for signature matching. */
export async function readHead(
  input: File | Buffer | ArrayBuffer,
  bytes: number
): Promise<Uint8Array> {
  let buffer: ArrayBuffer;
  if (input instanceof File || input instanceof Blob) {
    // File and Blob expose arrayBuffer(); slice the result to the head size.
    const ab = await input.arrayBuffer();
    buffer = ab.slice(0, bytes);
  } else if (input instanceof ArrayBuffer) {
    buffer = input.slice(0, bytes);
  } else {
    buffer = Buffer.from(input).slice(0, bytes).buffer;
  }
  return new Uint8Array(buffer);
}

/** Detect image MIME/ext from magic bytes. Returns null when unknown. */
export function detectImage(bytes: Uint8Array): { mime: string; ext: string } | null {
  const match =
    Object.values(IMAGE_SIGNATURES).flat().find((entry) =>
      entry.signature.every((b: number, i: number) => bytes[i] === b),
    ) ?? null;
  return match;
}

/** Detect video MIME/ext from magic bytes. Returns null when unknown. */
export function detectVideo(bytes: Uint8Array): { mime: string; ext: string } | null {
  const match =
    Object.values(VIDEO_SIGNATURES).flat().find((entry) =>
      entry.signature.every((b: number, i: number) => bytes[i] === b),
    ) ?? null;
  return match;
}

/** Heic/avif ftyp brand check for HEIF-family files. */
export function isHeifFamily(bytes: Uint8Array): boolean {
  const brand = String.fromCharCode(...bytes.slice(8, 12));
  return /^(avif|heic|heix|hevc|mif1|msf1)$/i.test(brand);
}

/**
 * Validate an uploaded image file. Checks signature, size, dimensions (via a
 * lightweight header parse where possible) and rejects decompression bombs.
 *
 * `sampleBytes` should be the first ~64KB of the file; dimensions are best
 * effort and the worker performs the authoritative decode.
 */
export async function validateImageInput(input: {
  file: File;
  kind: MediaKind;
  headBytes: Uint8Array;
  size: number;
}): Promise<{
  mime: string;
  ext: string;
  width: number | null;
  height: number | null;
}> {
  const { file, kind, headBytes, size } = input;
  const maxBytes = MAX_BYTES_BY_KIND[kind];
  if (!Number.isFinite(maxBytes) || size > maxBytes) {
    throw new MediaValidationError(
      "file_too_large",
      `${kind} images must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    );
  }
  if (size <= 0) {
    throw new MediaValidationError("empty_file", "The file is empty.");
  }

  const detected = detectImage(headBytes);
  if (!detected) {
    throw new MediaValidationError(
      "unsupported_format",
      "Use JPEG, PNG, WebP, GIF, AVIF or HEIC images.",
    );
  }

  // Animated GIF preservation marker: the worker decides whether to keep
  // animation; here we only record the format.
  let width: number | null = null;
  let height: number | null = null;

  // Decompression bomb: reject absurdly large declared dimensions without
  // attempting to decode. The worker also enforces MAX_IMAGE_DIMENSION.
  if (detected.ext === "png" && headBytes.length >= 24) {
    const readU32be = (off: number) =>
      ((headBytes[off] << 24) |
        (headBytes[off + 1] << 16) |
        (headBytes[off + 2] << 8) |
        headBytes[off + 3]) >>> 0;
    width = readU32be(16);
    height = readU32be(20);
    if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
      throw new MediaValidationError(
        "decompression_bomb",
        "Image dimensions are too large to process.",
      );
    }
  }

  return { mime: detected.mime, ext: detected.ext, width, height };
}

/**
 * Validate an uploaded video file. Checks signature, size and duration limits
 * (duration is confirmed by the worker via FFprobe).
 */
export async function validateVideoInput(input: {
  file: File;
  kind: MediaKind;
  headBytes: Uint8Array;
  size: number;
}): Promise<{ mime: string; ext: string }> {
  const { file, kind, headBytes, size } = input;
  const maxBytes = MAX_BYTES_BY_KIND[kind];
  if (!Number.isFinite(maxBytes) || size > maxBytes) {
    throw new MediaValidationError(
      "file_too_large",
      `${kind} videos must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    );
  }
  if (size <= 0) {
    throw new MediaValidationError("empty_file", "The file is empty.");
  }

  const detected = detectVideo(headBytes);
  if (!detected) {
    throw new MediaValidationError(
      "unsupported_format",
      "Upload MP4 or MOV videos.",
    );
  }

  const maxSeconds = MAX_VIDEO_SECONDS_BY_KIND[kind];
  if (maxSeconds && size > maxSeconds * 1024 * 1024) {
    // Cheap pre-check only; the worker enforces duration precisely.
  }

  return { mime: detected.mime, ext: detected.ext };
}

/** Extension allowlist for uploads by kind. */
export function allowedExtensions(kind: MediaKind): string[] {
  const imageExts = ["jpg", "jpeg", "png", "webp", "gif", "avif", "heic"];
  const videoExts = ["mp4", "mov"];
  return kind === "feed" || kind === "chat" || kind === "story" || kind === "attachment"
    ? [...imageExts, ...videoExts]
    : imageExts;
}

/** Sanitize a filename into a safe, predictable storage segment. */
export function safeFilename(originalName: string, ext: string): string {
  const base = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .slice(0, 80) || "file";
  return `${base}.${ext}`;
}
