"use client";

import { useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX, X } from "lucide-react";

type PreviewItem = {
  id: string;
  kind: "image" | "video";
  name: string;
  previewUrl: string;
  path: string | null;
  uploading: boolean;
  failed: boolean;
  durationSeconds: number;
  assetId?: string;
};

function secondsLabel(value: number): string {
  const min = Math.floor(value / 60);
  const sec = Math.floor(value % 60);
  return `${min}:${String(sec).padStart(2, "0")}`;
}

export function MediaPreview({
  imageItems,
  videoItem,
  removeItem,
  retryItem,
  busy,
}: {
  items: PreviewItem[];
  imageItems: PreviewItem[];
  videoItem: PreviewItem | null;
  removeItem: (id: string) => void;
  retryItem: (id: string) => void;
  busy: boolean;
}) {
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [playing, setPlaying] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState<Record<string, boolean>>({});
  const [time, setTime] = useState<Record<string, number>>({});
  const [duration, setDuration] = useState<Record<string, number>>({});
  const rafRef = useRef<number | null>(null);

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const startRaf = (id: string) => {
    stopRaf();
    const tick = () => {
      const video = videoRefs.current[id];
      if (video && playing[id]) {
        setTime((prev) => ({ ...prev, [id]: video.currentTime }));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const togglePlay = (id: string) => {
    const video = videoRefs.current[id];
    if (!video) return;
    if (playing[id]) {
      video.pause();
      setPlaying((prev) => ({ ...prev, [id]: false }));
      stopRaf();
    } else {
      void video.play().catch(() => {});
      setPlaying((prev) => ({ ...prev, [id]: true }));
      startRaf(id);
    }
  };

  const toggleMute = (id: string) => {
    const video = videoRefs.current[id];
    if (!video) return;
    const next = !muted[id];
    video.muted = next;
    setMuted((prev) => ({ ...prev, [id]: next }));
  };

  const seek = (id: string, ratio: number) => {
    const video = videoRefs.current[id];
    const total = duration[id] || 0;
    if (!video || !total) return;
    const next = Math.min(total, Math.max(0, ratio * total));
    video.currentTime = next;
    setTime((prev) => ({ ...prev, [id]: next }));
  };

  const imageCount = imageItems.length;

  return (
    <div className="pc-media-grid" data-count={imageCount}>
      {videoItem ? (
        <div className="pc-media-item aspect-[16/9]">
          <video
            ref={(el) => {
              videoRefs.current[videoItem.id] = el;
            }}
            src={videoItem.previewUrl}
            poster={videoItem.previewUrl}
            aria-label={videoItem.name}
            playsInline
            muted={Boolean(muted[videoItem.id])}
            preload="metadata"
            loop={false}
            className="absolute inset-0 h-full w-full object-cover"
            onLoadedMetadata={(event) => {
              const total = Number.isFinite(event.currentTarget.duration)
                ? event.currentTarget.duration
                : 0;
              setDuration((prev) => ({ ...prev, [videoItem.id]: total }));
            }}
            onEnded={() => {
              setPlaying((prev) => ({ ...prev, [videoItem.id]: false }));
              stopRaf();
            }}
          />
          <button
            type="button"
            className="pc-edit-pill"
            onClick={() => {
              /* Edit reserved */
            }}
          >
            Edit
          </button>
          <button
            type="button"
            aria-label={`Remove ${videoItem.name}`}
            disabled={busy}
            onClick={() => removeItem(videoItem.id)}
            className="pc-remove-btn"
          >
            <X size={14} strokeWidth={2.5} aria-hidden />
          </button>
          {videoItem.uploading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="pc-ring" aria-label="Uploading video" />
            </div>
          ) : videoItem.failed ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <button
                type="button"
                className="pc-retry-btn"
                onClick={() => retryItem(videoItem.id)}
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="pc-video-controls">
              <button
                type="button"
                onClick={() => togglePlay(videoItem.id)}
                className="flex h-9 w-9 shrink-0 items-center justify-center text-white"
              >
                {playing[videoItem.id] ? (
                  <Pause size={16} fill="currentColor" aria-hidden />
                ) : (
                  <Play size={16} fill="currentColor" aria-hidden />
                )}
                <span className="sr-only">
                  {playing[videoItem.id] ? "Pause video" : "Play video"}
                </span>
              </button>
              <div
                className="pc-video-scrubber"
                onPointerDown={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  if (!rect.width) return;
                  const ratio = Math.min(
                    1,
                    Math.max(0, (event.clientX - rect.left) / rect.width),
                  );
                  seek(videoItem.id, ratio);
                }}
              >
                <div className="pc-video-scrubber-track" />
                <div
                  className="pc-video-scrubber-fill"
                  style={{
                    width:
                      duration[videoItem.id] > 0
                        ? `${((time[videoItem.id] ?? 0) / duration[videoItem.id]) * 100}%`
                        : "0%",
                  }}
                />
              </div>
              <span className="pc-video-time">
                {secondsLabel(time[videoItem.id] ?? 0)} /{" "}
                {secondsLabel(duration[videoItem.id] ?? videoItem.durationSeconds ?? 0)}
              </span>
              <button
                type="button"
                onClick={() => toggleMute(videoItem.id)}
                className="flex h-9 w-9 shrink-0 items-center justify-center text-white"
              >
                {muted[videoItem.id] ? (
                  <VolumeX size={16} aria-hidden />
                ) : (
                  <Volume2 size={16} aria-hidden />
                )}
                <span className="sr-only">
                  {muted[videoItem.id] ? "Unmute video" : "Mute video"}
                </span>
              </button>
            </div>
          )}
        </div>
      ) : null}

      {imageCount === 1
        ? imageItems.map((item) => (
            <div key={item.id} className="pc-media-item aspect-video w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.previewUrl}
                alt={item.name}
                className="pc-media-img"
                draggable={false}
              />
              <button type="button" className="pc-edit-pill" onClick={() => {}}>
                Edit
              </button>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                disabled={busy}
                onClick={() => removeItem(item.id)}
                className="pc-remove-btn"
              >
                <X size={14} strokeWidth={2.5} aria-hidden />
              </button>
              {item.uploading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <span className="pc-ring" aria-label="Uploading image" />
                </div>
              ) : item.failed ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <button
                    type="button"
                    className="pc-retry-btn"
                    onClick={() => retryItem(item.id)}
                  >
                    Retry
                  </button>
                </div>
              ) : null}
            </div>
          ))
        : null}

      {imageCount >= 2 && imageCount <= 4 ? (
        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns:
              imageCount === 2 ? "1fr 1fr" : imageCount === 3 ? "1fr 1fr" : "1fr 1fr",
            gridTemplateRows:
              imageCount === 2
                ? "auto"
                : imageCount === 3
                  ? "auto auto"
                  : "auto auto",
          }}
        >
          {imageItems.map((item, index) => (
            <div
              key={item.id}
              className="pc-media-item aspect-square"
              style={
                imageCount === 3 && index === 0
                  ? { gridRow: "span 2" }
                  : undefined
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.previewUrl}
                alt={item.name}
                className="pc-media-img"
                draggable={false}
              />
              <button type="button" className="pc-edit-pill" onClick={() => {}}>
                Edit
              </button>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                disabled={busy}
                onClick={() => removeItem(item.id)}
                className="pc-remove-btn"
              >
                <X size={14} strokeWidth={2.5} aria-hidden />
              </button>
              {item.uploading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <span className="pc-ring" aria-label="Uploading image" />
                </div>
              ) : item.failed ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <button
                    type="button"
                    className="pc-retry-btn"
                    onClick={() => retryItem(item.id)}
                  >
                    Retry
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default MediaPreview;
