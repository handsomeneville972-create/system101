"use client";

import { useEffect, useRef, useState } from "react";
import { Download, X, ZoomIn, ZoomOut } from "lucide-react";
import { chatFullTime } from "@/lib/chat";
import type { ChatMessage } from "@/lib/data/messages";
import { downloadMedia, mediaExtension } from "./chat-ui";

type ImageLightboxProps = {
  message: ChatMessage;
  onClose: () => void;
};

export function ImageLightbox({ message, onClose }: ImageLightboxProps) {
  const [zoomed, setZoomed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const url = message.attachmentUrl;

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!url) return null;

  const dimensions =
    message.attachmentWidth && message.attachmentHeight
      ? `${message.attachmentWidth} × ${message.attachmentHeight}`
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onClick={onClose}
      className="fixed inset-0 z-[80] flex flex-col bg-black/95 p-4 backdrop-blur-sm"
    >
      <div className="flex shrink-0 items-center justify-end gap-1">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setZoomed((value) => !value);
          }}
          aria-label={zoomed ? "Zoom out" : "Zoom in"}
          title={zoomed ? "Zoom out" : "Zoom in"}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          {zoomed ? (
            <ZoomOut className="h-5 w-5" aria-hidden />
          ) : (
            <ZoomIn className="h-5 w-5" aria-hidden />
          )}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            void downloadMedia(
              url,
              `chat-${message.id}.${mediaExtension(message.attachmentMime)}`
            );
          }}
          aria-label="Download image"
          title="Download"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <Download className="h-5 w-5" aria-hidden />
        </button>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close image"
          title="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto py-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={message.body.trim() || `Image from ${message.senderName}`}
          onClick={(event) => {
            event.stopPropagation();
            setZoomed((value) => !value);
          }}
          className={
            zoomed
              ? "max-h-none max-w-none cursor-zoom-out object-contain"
              : "max-h-[85dvh] max-w-[92vw] cursor-zoom-in rounded-lg object-contain"
          }
        />
      </div>

      <div
        onClick={(event) => event.stopPropagation()}
        className="mx-auto flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border border-white/10 bg-black/50 px-4 py-2 text-[11px] text-zinc-400"
      >
        <span className="text-zinc-200">{message.senderName}</span>
        <span>{chatFullTime(message.createdAt)}</span>
        {dimensions && <span className="tabular-nums">{dimensions}</span>}
      </div>
    </div>
  );
}
