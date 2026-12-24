"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/**
 * Fullscreen viewer for one or more post/suggy images. Arrow keys move
 * between images, Escape closes, backdrop click closes.
 */
export function MediaLightbox({
  urls,
  index,
  onIndex,
  onClose,
  title,
  viewerLabel = "Image viewer",
}: {
  urls: string[];
  index: number;
  onIndex: (next: number) => void;
  onClose: () => void;
  title?: string;
  viewerLabel?: string;
}) {
  const total = urls.length;
  const safeIndex = total > 0 ? ((index % total) + total) % total : 0;
  const current = urls[safeIndex];
  const latest = useRef({ onIndex, onClose, safeIndex, total });
  useEffect(() => {
    latest.current = { onIndex, onClose, safeIndex, total };
  });
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (total === 0) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      const state = latest.current;
      if (event.key === "Escape") {
        event.preventDefault();
        state.onClose();
      } else if (event.key === "ArrowLeft" && state.total > 1) {
        event.preventDefault();
        state.onIndex(state.safeIndex - 1);
      } else if (event.key === "ArrowRight" && state.total > 1) {
        event.preventDefault();
        state.onIndex(state.safeIndex + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [total]);

  if (total === 0) return null;

  return (
    <div
      className="ds-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} ${viewerLabel}` : viewerLabel}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="ds-lightbox-head">
        <p className="ds-lightbox-title">
          {title ?? "Photo"}
          {total > 1 ? ` · ${safeIndex + 1} of ${total}` : ""}
        </p>
        <button
          ref={closeRef}
          type="button"
          className="ds-lightbox-close"
          aria-label="Close image viewer"
          onClick={onClose}
        >
          <X size={19} aria-hidden />
        </button>
      </div>
      <div className="ds-lightbox-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={current}
          src={current}
          alt={title ? `${title} image ${safeIndex + 1}` : `Image ${safeIndex + 1}`}
          className="ds-lightbox-img"
          onClick={(event) => event.stopPropagation()}
        />
        {total > 1 ? (
          <>
            <button
              type="button"
              className="ds-lightbox-nav is-left"
              aria-label="Previous image"
              onClick={(event) => {
                event.stopPropagation();
                onIndex(safeIndex - 1);
              }}
            >
              <ChevronLeft size={20} aria-hidden />
            </button>
            <button
              type="button"
              className="ds-lightbox-nav is-right"
              aria-label="Next image"
              onClick={(event) => {
                event.stopPropagation();
                onIndex(safeIndex + 1);
              }}
            >
              <ChevronRight size={20} aria-hidden />
            </button>
          </>
        ) : null}
      </div>
      {total > 1 ? (
        <div className="ds-lightbox-dots" role="tablist" aria-label="Images">
          {urls.map((_, dot) => (
            <button
              key={dot}
              type="button"
              role="tab"
              aria-selected={dot === safeIndex}
              aria-label={`View image ${dot + 1}`}
              className={`ds-lightbox-dot${dot === safeIndex ? " is-on" : ""}`}
              onClick={(event) => {
                event.stopPropagation();
                onIndex(dot);
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
