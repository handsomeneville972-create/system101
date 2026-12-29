"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  LEGAL_MOTION,
  prefersReducedMotion,
  staggerDelay,
} from "@/lib/legal/animation";

/**
 * Reveals a section once when it enters the viewport:
 * opacity 0 -> 1, translateY 12px -> 0, 400ms easeOutCubic, threshold 0.15.
 */
export function SectionReveal({
  children,
  className = "",
  index = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  index?: number;
  as?: "div" | "section" | "article" | "li";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Reduced motion is handled by CSS immediately (content stays visible).
    if (prefersReducedMotion()) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: LEGAL_MOTION.reveal.threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const Element = Tag as "div";
  return (
    <Element
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`legal-reveal${visible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
      style={{ transitionDelay: `${staggerDelay(index)}ms` }}
    >
      {children}
    </Element>
  );
}
