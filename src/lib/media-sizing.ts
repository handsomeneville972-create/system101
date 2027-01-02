/**
 * Centralized, intelligent media sizing for post media (images and videos).
 *
 * Given the intrinsic dimensions of a piece of media and the space available
 * in its container, this module computes the largest display dimensions that
 * fit both the width and height limits without distorting or enlarging the
 * source. The same math is used on desktop, tablet and mobile; only the
 * constraint values change between breakpoints.
 *
 * Conceptual formula (Phase 3):
 *
 *   scale = Math.min(availableWidth / intrinsicWidth, maxHeight / intrinsicHeight, 1)
 *   displayWidth  = intrinsicWidth * scale
 *   displayHeight = intrinsicHeight * scale
 */

export type MediaOrientation = "portrait" | "square" | "landscape";

/**
 * Constraint presets by breakpoint. Kept here so every post surface (Home,
 * Explore, profile, post detail) shares one source of truth. Individual
 * callers can override per-context values without duplicating sizing logic.
 */
export const MEDIA_CONSTRAINTS = {
  /** Desktop: balanced, compact portrait media. */
  desktop: {
    maxHeight: "min(62svh, 560px)",
    maxHeightPx: 560,
    borderRadius: "16px",
  } as const,
  /** Mobile: large, comfortable portrait media. */
  mobile: {
    maxHeight: "min(78svh, 680px)",
    maxHeightPx: 680,
    borderRadius: "14px",
  } as const,
} as const;

/**
 * Classify intrinsic dimensions into portrait, square or landscape.
 * Uses the actual width/height ratio rather than assuming anything from the
 * upload format or filename, so unusual tall formats are handled correctly.
 */
export function classifyOrientation(width: number, height: number): MediaOrientation {
  if (!width || !height || !Number.isFinite(width) || !Number.isFinite(height)) {
    return "landscape";
  }
  const ratio = width / height;
  if (ratio < 0.95) return "portrait";
  if (ratio > 1.05) return "landscape";
  return "square";
}

/**
 * Result of `sizeMedia`.
 */
export interface SizedMedia {
  /** CSS aspect-ratio string, e.g. "9/16". Reserves layout space before load. */
  aspectRatio: string;
  /** Computed display width in px. */
  width: number;
  /** Computed display height in px. */
  height: number;
  /** Computed orientation. */
  orientation: MediaOrientation;
  /** Scale factor applied to the intrinsic dimensions (<= 1 unless enlarging). */
  scale: number;
}

/**
 * Compute the largest display dimensions that satisfy both the width and
 * height constraints without distorting the source.
 *
 * @param intrinsicWidth  Natural width of the media (px).
 * @param intrinsicHeight Natural height of the media (px).
 * @param availableWidth  Width of the post content column (px).
 * @param maxHeight       Maximum allowed height (px). CSS-friendly value is
 *                        preferred; a raw px fallback is used when needed.
 * @param maxWidth        Optional explicit max width (defaults to availableWidth).
 * @param enlarge         Allow scaling up beyond intrinsic size (default false).
 */
export function sizeMedia({
  intrinsicWidth,
  intrinsicHeight,
  availableWidth,
  maxHeight,
  maxWidth,
  enlarge = false,
}: {
  intrinsicWidth: number;
  intrinsicHeight: number;
  availableWidth: number;
  maxHeight: number;
  maxWidth?: number;
  enlarge?: boolean;
}): SizedMedia {
  const widthLimit = Math.max(1, Math.min(availableWidth, maxWidth ?? availableWidth));
  const heightLimit = Math.max(1, maxHeight);

  const scaleByWidth = widthLimit / Math.max(1, intrinsicWidth);
  const scaleByHeight = heightLimit / Math.max(1, intrinsicHeight);
  const scaleCap = enlarge ? 1 : 1;

  // Never enlarge the source beyond its intrinsic size by default.
  const scale = Math.min(scaleByWidth, scaleByHeight, scaleCap);

  const width = Math.max(1, Math.round(intrinsicWidth * scale));
  const height = Math.max(1, Math.round(intrinsicHeight * scale));

  return {
    aspectRatio: `${Math.max(1, Math.round(intrinsicWidth))}/${Math.max(1, Math.round(intrinsicHeight))}`,
    width,
    height,
    orientation: classifyOrientation(width, height),
    scale,
  };
}

/**
 * Convenience: size media using the desktop constraint preset.
 */
export function sizeMediaForDesktop({
  intrinsicWidth,
  intrinsicHeight,
  availableWidth,
}: {
  intrinsicWidth: number;
  intrinsicHeight: number;
  availableWidth: number;
}): SizedMedia {
  return sizeMedia({
    intrinsicWidth,
    intrinsicHeight,
    availableWidth,
    maxHeight: MEDIA_CONSTRAINTS.desktop.maxHeightPx,
  });
}

/**
 * Convenience: size media using the mobile constraint preset.
 */
export function sizeMediaForMobile({
  intrinsicWidth,
  intrinsicHeight,
  availableWidth,
}: {
  intrinsicWidth: number;
  intrinsicHeight: number;
  availableWidth: number;
}): SizedMedia {
  return sizeMedia({
    intrinsicWidth,
    intrinsicHeight,
    availableWidth,
    maxHeight: MEDIA_CONSTRAINTS.mobile.maxHeightPx,
  });
}
