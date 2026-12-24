"use client";

import { useState } from "react";
import { MediaLightbox } from "@/components/media/MediaLightbox";

/**
 * 1-4 post/suggy images: single 16/10 cover, two-up squares, hero + two up,
 * or a 2x2 collage. Opens the shared fullscreen lightbox on click.
 */
export function PostMediaGrid({
  media,
  alt = "Post image",
  title,
  onOpen,
}: {
  media: string[];
  alt?: string;
  title?: string;
  onOpen?: (index: number) => void;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const shown = media.filter(Boolean).slice(0, 4);
  if (shown.length === 0) return null;
  const open = (next: number) => {
    if (onOpen) onOpen(next);
    else setIndex(next);
  };

  return (
    <>
      <div className="ds-media-grid" data-count={shown.length}>
        {shown.map((url, position) => (
          <button
            key={`${url}-${position}`}
            type="button"
            className="ds-media-cell"
            aria-label={`${title ?? alt} — open image ${position + 1} of ${shown.length}`}
            onClick={() => open(position)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`${alt} ${position + 1}`}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </button>
        ))}
      </div>
      {index !== null && !onOpen ? (
        <MediaLightbox
          urls={shown}
          index={index}
          onIndex={setIndex}
          onClose={() => setIndex(null)}
          title={title ?? alt}
        />
      ) : null}
    </>
  );
}
