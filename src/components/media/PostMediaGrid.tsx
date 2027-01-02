"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MediaLightbox } from "@/components/media/MediaLightbox";
import { ImageLoadingPlaceholder } from "@/components/ui/image-loading-placeholder";

/**
 * 1-4 post/suggy images displayed one at a time as a carousel. Small edge
 * arrows, a counter and dots let members browse without opening the lightbox;
 * clicking the image still opens the shared fullscreen viewer at that slide.
 *
 * Each image loads independently inside a dimension-preserving placeholder so
 * a slow or failed image never collapses the post or blocks the feed.
 */
export function PostMediaGrid({
  media,
  alt = "Post image",
  title,
  onOpen,
  aspectRatio = "16/9",
  dimensions,
}: {
  media: string[];
  alt?: string;
  title?: string;
  onOpen?: (index: number) => void;
  /** Aspect ratio of the image placeholder to avoid layout shift while loading. */
  aspectRatio?: string;
  /** Optional intrinsic {width, height} per media item, matched by index. */
  dimensions?: Array<{ width: number; height: number } | null>;
}) {
  const [index, setIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const swiped = useRef(false);
  const shown = media.filter(Boolean).slice(0, 4);
  const total = shown.length;
  if (total === 0) return null;

  const safeIndex = ((index % total) + total) % total;
  const go = (next: number) => setIndex(((next % total) + total) % total);
  const open = (next: number) => {
    if (onOpen) onOpen(next);
    else setLightboxIndex(next);
  };

  const itemAspectRatio = (idx: number) => {
    const dim = dimensions?.[idx];
    if (dim && dim.width && dim.height) return `${dim.width}/${dim.height}`;
    return aspectRatio;
  };

  return (
    <>
      <div
        className="ds-media-grid ds-media-carousel"
        data-count={total}
        role="group"
        aria-roledescription="carousel"
        aria-label={title ? `${title} images` : `${alt} images`}
        tabIndex={total > 1 ? 0 : undefined}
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
        <button
          type="button"
          className="ds-media-cell"
          aria-label={`${title ?? alt} — open image ${safeIndex + 1} of ${total}`}
          onClick={() => {
            if (swiped.current) {
              swiped.current = false;
              return;
            }
            open(safeIndex);
          }}
        >
          <ImageLoadingPlaceholder
            src={shown[safeIndex]}
            alt={`${alt} ${safeIndex + 1}`}
            className="h-full w-full"
            aspectRatio={itemAspectRatio(safeIndex)}
          />
        </button>

        {total > 1 ? (
          <>
            <button
              type="button"
              className="ds-media-nav is-left"
              aria-label="Previous image"
              onClick={(event) => {
                event.stopPropagation();
                go(safeIndex - 1);
              }}
            >
              <ChevronLeft size={18} aria-hidden />
            </button>
            <button
              type="button"
              className="ds-media-nav is-right"
              aria-label="Next image"
              onClick={(event) => {
                event.stopPropagation();
                go(safeIndex + 1);
              }}
            >
              <ChevronRight size={18} aria-hidden />
            </button>
            <span className="ds-media-counter" aria-live="polite">
              {safeIndex + 1} / {total}
            </span>
            <div className="ds-media-dots" role="tablist" aria-label="Images">
              {shown.map((_, dot) => (
                <button
                  key={dot}
                  type="button"
                  role="tab"
                  aria-selected={dot === safeIndex}
                  aria-label={`View image ${dot + 1}`}
                  className="ds-media-dot"
                  onClick={(event) => {
                    event.stopPropagation();
                    setIndex(dot);
                  }}
                >
                  <span className={dot === safeIndex ? "is-on" : undefined} />
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {lightboxIndex !== null && !onOpen ? (
        <MediaLightbox
          urls={shown}
          index={lightboxIndex}
          onIndex={(next) => {
            const wrapped = ((next % total) + total) % total;
            setIndex(wrapped);
            setLightboxIndex(wrapped);
          }}
          onClose={() => setLightboxIndex(null)}
          title={title ?? alt}
        />
      ) : null}
    </>
  );
}
