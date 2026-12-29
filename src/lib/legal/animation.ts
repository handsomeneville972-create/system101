/**
 * Shared mathematical motion tokens for the legal pages.
 * Keep animation values pure and client-safe so every legal component uses
 * the same timings, easing and distance rules.
 */

export const LEGAL_MOTION = {
  duration: {
    fast: 160,
    base: 240,
    reveal: 400,
    slow: 600,
  },
  ease: [0.22, 1, 0.36, 1] as const,
  easeCss: "cubic-bezier(0.22, 1, 0.36, 1)",
  reveal: {
    distance: 12,
    threshold: 0.15,
  },
  stagger: {
    step: 40,
    max: 240,
  },
  progressSpring: {
    stiffness: 120,
    damping: 30,
    mass: 1,
  },
  octagonStepDeg: 45,
  tocLerp: 0.18,
  anchor: {
    minMs: 300,
    maxMs: 700,
  },
  honeycomb: {
    baseOpacity: 0.04,
    amplitude: 0.03,
    phaseStep: 0.6,
  },
} as const;

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function staggerDelay(index: number): number {
  return Math.min(LEGAL_MOTION.stagger.max, Math.max(0, index) * LEGAL_MOTION.stagger.step);
}

export function anchorDuration(distance: number): number {
  const scaled = LEGAL_MOTION.anchor.minMs + Math.abs(distance) * 0.28;
  return Math.min(
    LEGAL_MOTION.anchor.maxMs,
    Math.max(LEGAL_MOTION.anchor.minMs, scaled),
  );
}

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function readingProgressValue(): number {
  if (typeof window === "undefined") return 0;
  const doc = document.documentElement;
  const scrollTop = window.scrollY || doc.scrollTop || 0;
  const viewport = window.innerHeight || doc.clientHeight || 0;
  const height = Math.max(
    doc.scrollHeight,
    document.body?.scrollHeight ?? 0,
    viewport,
  );
  const max = height - viewport;
  if (max <= 0) return 0;
  return clampProgress(scrollTop / max);
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.classList.contains("reduce-motion")) return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

const DESKTOP_ANCHOR_OFFSET = 28;
const MOBILE_ANCHOR_OFFSET = 112;

export function legalAnchorOffset(): number {
  if (typeof window === "undefined") return DESKTOP_ANCHOR_OFFSET;
  const mobile =
    window.matchMedia?.("(max-width: 820px)").matches ?? window.innerWidth <= 820;
  const mobileHeader = mobile
    ? document.querySelector<HTMLElement>(".legal-mobile-header")
    : null;
  if (mobileHeader) {
    return Math.max(
      MOBILE_ANCHOR_OFFSET,
      Math.round(mobileHeader.getBoundingClientRect().height + 14),
    );
  }
  return DESKTOP_ANCHOR_OFFSET;
}

export function scrollToLegalSection(
  id: string,
  options: { updateHash?: boolean; focus?: boolean } = {},
): boolean {
  if (typeof document === "undefined") return false;
  const target = document.getElementById(id);
  if (!target) return false;
  const headerOffset = legalAnchorOffset();
  const targetTop = Math.max(
    0,
    target.getBoundingClientRect().top + window.scrollY - headerOffset,
  );
  const distance = targetTop - window.scrollY;

  if (prefersReducedMotion()) {
    window.scrollTo(0, targetTop);
  } else {
    const duration = anchorDuration(distance);
    const start = window.scrollY;
    const startTime = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = easeInOutCubic(progress);
      window.scrollTo(0, start + distance * eased);
      if (progress < 1) {
        frame = window.requestAnimationFrame(step);
      }
    };
    window.cancelAnimationFrame(frame);
    window.requestAnimationFrame(step);
  }

  if (options.updateHash !== false) {
    try {
      window.history.replaceState(null, "", `#${id}`);
    } catch {
      // History may be unavailable in restricted WebViews.
    }
  }
  if (options.focus !== false) {
    const heading = target.querySelector<HTMLElement>("[data-legal-heading]") ?? target;
    heading.focus?.({ preventScroll: true });
  }
  return true;
}

/** Smooth scroll to the top of the legal page using the same distance-scaled timing. */
export function scrollLegalToTop(): void {
  if (typeof window === "undefined") return;
  const start = window.scrollY || document.documentElement.scrollTop || 0;
  if (start <= 0) return;
  if (prefersReducedMotion()) {
    window.scrollTo(0, 0);
    return;
  }
  const duration = anchorDuration(start);
  const startTime = performance.now();
  const step = (now: number) => {
    const progress = Math.min(1, (now - startTime) / duration);
    window.scrollTo(0, start * (1 - easeInOutCubic(progress)));
    if (progress < 1) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}
