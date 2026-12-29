"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import {
  readingProgressValue,
  scrollLegalToTop,
} from "@/lib/legal/animation";

/** Octagon back-to-top button with a reading-progress ring. */
export function BackToTopButton() {
  const ringRef = useRef<SVGCircleElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const value = readingProgressValue();
      setProgress((previous) => (Math.abs(previous - value) < 0.002 ? previous : value));
      const ring = ringRef.current;
      if (ring) {
        const length = 2 * Math.PI * 20;
        ring.style.strokeDashoffset = `${length * (1 - value)}`;
      }
    };
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <button
      type="button"
      className="legal-back-top"
      onClick={() => scrollLegalToTop()}
      aria-label="Back to top"
      title="Back to top"
      data-progress={progress.toFixed(2)}
    >
      <svg viewBox="0 0 48 48" className="legal-back-top-octagon" aria-hidden="true">
        <polygon
          points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
      <svg viewBox="0 0 48 48" className="legal-back-top-ring" aria-hidden="true">
        <circle
          ref={ringRef}
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray={2 * Math.PI * 20}
          strokeDashoffset={2 * Math.PI * 20}
          transform="rotate(-90 24 24)"
        />
      </svg>
      <ArrowUp size={15} strokeWidth={1.8} aria-hidden="true" />
    </button>
  );
}
