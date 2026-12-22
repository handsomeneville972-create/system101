"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { SuggySignal } from "@/lib/suggy";

/**
 * Fullscreen image viewer for a signal's media. Keyboard: Escape closes,
 * arrow keys move between images. Body scroll is locked while open.
 */
export function SuggyLightbox({
  signal,
  index,
  onIndex,
  onClose,
}: {
  signal: SuggySignal;
  index: number;
  onIndex: (next: number) => void;
  onClose: () => void;
}) {
  const total = signal.media.length;
  const safeIndex = ((index % total) + total) % total;
  const closeRef = useRef<HTMLButtonElement>(null);
  const latest = useRef({ onIndex, onClose, total, safeIndex });

  useEffect(() => {
    latest.current = { onIndex, onClose, total, safeIndex };
  });

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      const current = latest.current;
      if (event.key === "Escape") {
        event.preventDefault();
        current.onClose();
      } else if (event.key === "ArrowLeft" && current.total > 1) {
        event.preventDefault();
        current.onIndex(current.safeIndex - 1);
      } else if (event.key === "ArrowRight" && current.total > 1) {
        event.preventDefault();
        current.onIndex(current.safeIndex + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (total === 0) return null;

  return (
    <div
      className="sg-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${signal.title} image viewer`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sg-lightbox-inner">
        <div className="sg-lightbox-head">
          <p className="sg-lightbox-title">
            {signal.title}
            {total > 1 ? (
              <span className="sg-lightbox-count">
                {safeIndex + 1}/{total}
              </span>
            ) : null}
          </p>
          <button
            ref={closeRef}
            type="button"
            className="sg-lightbox-close"
            aria-label="Close image viewer"
            onClick={onClose}
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <div className="sg-lightbox-stage">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`${signal.id}-${safeIndex}`}
            src={signal.media[safeIndex]}
            alt={`${signal.title} — image ${safeIndex + 1} of ${total}`}
            className="sg-lightbox-img"
            draggable={false}
          />
        </div>

        {total > 1 ? (
          <div className="sg-lightbox-nav">
            <button
              type="button"
              className="sg-lightbox-arrow"
              aria-label="Previous image"
              onClick={() => onIndex(safeIndex - 1)}
            >
              <ChevronLeft size={20} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <span className="sg-lightbox-dots" aria-hidden="true">
              {signal.media.map((_, dot) => (
                <span
                  key={dot}
                  className={`sg-lightbox-dot${dot === safeIndex ? " is-on" : ""}`}
                />
              ))}
            </span>
            <button
              type="button"
              className="sg-lightbox-arrow"
              aria-label="Next image"
              onClick={() => onIndex(safeIndex + 1)}
            >
              <ChevronRight size={20} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
