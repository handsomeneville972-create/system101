"use client";

import { Maximize2 } from "lucide-react";
import type { FeedMedia, VideoSurface } from "./mobile-data";
import { MobileVideoPlayer, type SharedVideo } from "./MobileVideoPlayer";
import { ImageLoadingPlaceholder } from "@/components/ui/image-loading-placeholder";
import { OctFrame } from "./octagon";

export function MobilePostMedia({
  media,
  className = "",
  onExpand,
  surface,
  shared,
  autoplay = false,
}: {
  media: FeedMedia;
  className?: string;
  onExpand: () => void;
  surface: VideoSurface;
  shared: SharedVideo;
  autoplay?: boolean;
}) {
  if (media.kind === "video") {
    return (
      <MobileVideoPlayer
        src={media.src}
        poster={media.poster}
        alt={media.alt}
        surface={surface}
        shared={shared}
        autoplay={autoplay}
        onExpand={onExpand}
        className={className}
      />
    );
  }
  return (
    <div
      className={`relative isolate overflow-hidden rounded-[20px] border border-[#2f3336] bg-[#0a0a0a] ${className}`}
    >
      <ImageLoadingPlaceholder
        src={media.src}
        alt={media.alt}
        className="block h-auto w-full object-contain"
        aspectRatio="4/3"
      />
      <button
        type="button"
        aria-label={`Expand image: ${media.alt}`}
        onClick={(event) => {
          event.stopPropagation();
          onExpand();
        }}
        className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center text-white"
      >
        <OctFrame size={28} variant="glass">
          <Maximize2 size={14} strokeWidth={2.4} aria-hidden="true" />
        </OctFrame>
      </button>
    </div>
  );
}
