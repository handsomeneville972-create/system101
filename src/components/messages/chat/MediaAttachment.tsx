"use client";

import { Download, Maximize2 } from "lucide-react";
import { downloadMedia, fittedMediaSize, mediaExtension } from "./chat-ui";
import type { ChatMessage } from "@/lib/data/messages";

type MediaAttachmentProps = {
  message: ChatMessage;
  mine: boolean;
  bare?: boolean;
  onOpen: (message: ChatMessage) => void;
};

export function MediaAttachment({ message, mine, bare = false, onOpen }: MediaAttachmentProps) {
  if (!message.attachmentUrl) return null;

  const fitted = fittedMediaSize(message.attachmentWidth, message.attachmentHeight);
  const alt = message.body.trim()
    ? message.body.trim().slice(0, 120)
    : `Image from ${message.senderName}`;

  const download = () => {
    void downloadMedia(
      message.attachmentUrl as string,
      `chat-${message.id}.${mediaExtension(message.attachmentMime)}`
    );
  };

  return (
    <div
      className={
        bare
          ? "group/media relative w-fit max-w-full overflow-hidden bg-[#0B0B0B]"
          : `group/media relative w-fit max-w-full overflow-hidden rounded-xl border bg-[#0B0B0B] ${
              mine ? "border-black/10" : "border-[#2A2A2A]"
            }`
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={message.attachmentUrl}
        alt={alt}
        width={fitted?.width}
        height={fitted?.height}
        loading="lazy"
        decoding="async"
        draggable={false}
        style={fitted ? { maxWidth: "100%", height: "auto" } : undefined}
        className={
          fitted
            ? "block h-auto w-auto max-w-full object-contain"
            : "block h-auto max-h-[400px] w-auto max-w-full object-contain"
        }
      />

      <button
        type="button"
        onClick={() => onOpen(message)}
        aria-label="Expand image"
        className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
      />

      <div className="absolute right-1.5 top-1.5 z-20 flex items-center gap-1 opacity-0 transition-opacity group-focus-within/media:opacity-100 group-hover/media:opacity-100 max-sm:opacity-100">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            download();
          }}
          aria-label="Download image"
          title="Download"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Download className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpen(message);
          }}
          aria-label="Expand image"
          title="Expand"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
