"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import {
  LEGAL_MOTION,
  readingProgressValue,
} from "@/lib/legal/animation";

export function ReadingProgress() {
  const raw = useMotionValue(0);
  const smoothed = useSpring(raw, LEGAL_MOTION.progressSpring);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const next =
        media.matches ||
        document.documentElement.classList.contains("reduce-motion");
      setReduced(next);
    };
    sync();
    media.addEventListener("change", sync);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => {
      media.removeEventListener("change", sync);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      raw.set(readingProgressValue());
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
  }, [raw]);

  return (
    <div className="legal-progress" aria-hidden="true">
      <motion.div
        className="legal-progress-bar"
        style={{ scaleX: reduced ? raw : smoothed }}
      />
    </div>
  );
}
