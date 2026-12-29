"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

function isVideoUrl(url: string): boolean {
  return /\.(mp4|m4v|webm|mov)(?:[?#]|$)/i.test(url);
}

function MediaViewer({
  media,
  index,
  title,
  onIndex,
  onClose,
}: {
  media: string[];
  index: number;
  title: string;
  onIndex: (next: number) => void;
  onClose: () => void;
}) {
  const total = media.length;
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const latest = useRef({ index, total, onIndex, onClose });

  useEffect(() => {
    latest.current = { index, total, onIndex, onClose };
  });

  useEffect(() => {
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
        state.onIndex(state.index - 1);
      } else if (event.key === "ArrowRight" && state.total > 1) {
        event.preventDefault();
        state.onIndex(state.index + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (total === 0 || typeof document === "undefined") return null;
  const current = media[index] ?? media[0];

  return createPortal(
    <div
      className="sgl-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} media viewer`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      data-signal-no-open
    >
      <div className="sgl-viewer-head">
        <p className="sgl-viewer-title">
          {title}
          {total > 1 ? (
            <span className="sgl-viewer-count">
              {index + 1}/{total}
            </span>
          ) : null}
        </p>
        <button
          ref={closeRef}
          type="button"
          className="sgl-viewer-close"
          aria-label="Close media viewer"
          onClick={onClose}
        >
          <X size={19} strokeWidth={2.1} aria-hidden="true" />
        </button>
      </div>

      <div
        className="sgl-viewer-stage"
        onClick={(event) => event.stopPropagation()}
      >
        {isVideoUrl(current) ? (
          <video
            key={current}
            src={current}
            controls
            playsInline
            preload="metadata"
            className="sgl-viewer-video"
            aria-label={`${title} video`}
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={current}
            src={current}
            alt={`${title} — media ${index + 1} of ${total}`}
            className="sgl-viewer-media"
            draggable={false}
          />
        )}

        {total > 1 ? (
          <>
            <button
              type="button"
              className="sgl-viewer-arrow is-left"
              aria-label="Previous media"
              onClick={() => onIndex(index - 1)}
            >
              <ChevronLeft size={22} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="sgl-viewer-arrow is-right"
              aria-label="Next media"
              onClick={() => onIndex(index + 1)}
            >
              <ChevronRight size={22} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      {total > 1 ? (
        <div className="sgl-viewer-dots" role="tablist" aria-label="Media">
          {media.map((_, dot) => (
            <button
              key={dot}
              type="button"
              role="tab"
              aria-selected={dot === index}
              aria-label={`View media ${dot + 1}`}
              className={`sgl-viewer-dot${dot === index ? " is-on" : ""}`}
              onClick={() => onIndex(dot)}
            >
              <span />
            </button>
          ))}
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

export function SignalMediaGallery({
  media,
  title,
}: {
  media: string[];
  title: string;
}) {
  const shown = media.filter(Boolean).slice(0, 4);
  const total = shown.length;
  const [index, setIndex] = useState(0);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const swiped = useRef(false);

  if (total === 0) return null;
  const safeIndex = ((index % total) + total) % total;
  const current = shown[safeIndex];
  const go = (next: number) => setIndex(((next % total) + total) % total);

  return (
    <>
      <div
        className="sgl-media"
        data-count={total}
        role="group"
        aria-roledescription="carousel"
        aria-label={`${title} media`}
        tabIndex={total > 1 ? 0 : undefined}
        data-signal-no-open
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (total < 2) return;
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            go(safeIndex - 1);
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            go(safeIndex + 1);
          }
        }}
        onTouchStart={(event) => {
          touchX.current = event.touches[0]?.clientX ?? null;
          swiped.current = false;
        }}
        onTouchEnd={(event) => {
          if (touchX.current === null || total < 2) return;
          const dx = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) <= 40) return;
          swiped.current = true;
          go(safeIndex + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="sgl-media-stage">
          {isVideoUrl(current) ? (
            <video
              key={`${title}-${safeIndex}`}
              src={current}
              controls
              playsInline
              preload="metadata"
              className="sgl-media-video"
              aria-label={`${title} — video ${safeIndex + 1} of ${total}`}
              onClick={(event) => event.stopPropagation()}
            />
          ) : (
            <button
              type="button"
              className="sgl-media-open"
              aria-label={`Open media ${safeIndex + 1} of ${total} full screen`}
              onClick={(event) => {
                event.stopPropagation();
                if (!swiped.current) setViewerIndex(safeIndex);
                swiped.current = false;
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`${title}-${safeIndex}`}
                src={current}
                alt={`${title} — media ${safeIndex + 1} of ${total}`}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="sgl-media-img"
              />
            </button>
          )}

          {total > 1 ? (
            <>
              <span className="sgl-media-counter" aria-live="polite">
                {safeIndex + 1}/{total}
              </span>
              <button
                type="button"
                className="sgl-media-nav is-left"
                aria-label="Previous media"
                onClick={(event) => {
                  event.stopPropagation();
                  go(safeIndex - 1);
                }}
              >
                <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="sgl-media-nav is-right"
                aria-label="Next media"
                onClick={(event) => {
                  event.stopPropagation();
                  go(safeIndex + 1);
                }}
              >
                <ChevronRight size={18} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        {total > 1 ? (
          <div className="sgl-media-dots" role="tablist" aria-label="Media">
            {shown.map((_, dot) => (
              <button
                key={dot}
                type="button"
                role="tab"
                aria-selected={dot === safeIndex}
                aria-label={`View media ${dot + 1}`}
                className={`sgl-media-dot${dot === safeIndex ? " is-on" : ""}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setIndex(dot);
                }}
              >
                <span />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {viewerIndex !== null ? (
        <MediaViewer
          media={shown}
          index={((viewerIndex % total) + total) % total}
          title={title}
          onIndex={(next) => {
            const wrapped = ((next % total) + total) % total;
            setViewerIndex(wrapped);
            setIndex(wrapped);
          }}
          onClose={() => setViewerIndex(null)}
        />
      ) : null}
    </>
  );
}
