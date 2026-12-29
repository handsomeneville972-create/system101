"use client";

import { useRef, useState } from "react";
import { FileText, Film, ImageIcon, Smile, Upload, X } from "lucide-react";
import { CHAT_EMOJIS } from "@/components/messages/chat/chat-ui";
import { GiphyPicker } from "@/components/messages/giphy/GiphyPicker";
import type { GiphyMedia } from "@/lib/giphy-types";
import { BottomSheet } from "./BottomSheet";
import { Honeycomb, OctFrame } from "./group-ui";

export type AttachPanel = "pdf" | "images" | "gif" | "emoji";
export type AttachFileKind = "image" | "gif" | "pdf";

const TILES: {
  id: AttachPanel;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "pdf", label: "PDF", icon: <FileText size={24} /> },
  { id: "images", label: "Images", icon: <ImageIcon size={24} /> },
  { id: "gif", label: "GIF", icon: <Film size={24} /> },
  { id: "emoji", label: "Emoji", icon: <Smile size={24} /> },
];

const PANEL_COPY: Record<
  Exclude<AttachPanel, "emoji">,
  { title: string; accept: string; hint: string; cta: string }
> = {
  pdf: {
    title: "Share a PDF",
    accept: "application/pdf,.pdf",
    hint: "PDF up to your plan limit (10 MB Basic, 50 MB Pro, 200 MB Plus).",
    cta: "Choose PDF",
  },
  images: {
    title: "Share an image",
    accept: "image/jpeg,image/png,image/webp",
    hint: "JPEG, PNG or WebP up to your plan limit.",
    cta: "Choose image",
  },
  gif: {
    title: "Share a GIF",
    accept: "image/gif,.gif",
    hint: "An animated GIF up to your plan limit.",
    cta: "Choose GIF",
  },
};

export function AttachSheet({
  onClose,
  onPickFile,
  onPickGiphy,
  onEmoji,
  busyLabel,
  error,
  pdfHint,
  initialTab = "images",
}: {
  onClose: () => void;
  onPickFile: (kind: AttachFileKind, file: File) => void;
  onPickGiphy: (media: GiphyMedia) => void;
  onEmoji: (emoji: string) => void;
  busyLabel: string | null;
  error: string | null;
  pdfHint?: string;
  initialTab?: AttachPanel;
}) {
  const [tab, setTab] = useState<AttachPanel>(initialTab);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const gifInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const busy = !!busyLabel;

  const inputFor = (panel: Exclude<AttachPanel, "emoji">) =>
    panel === "pdf"
      ? pdfInputRef
      : panel === "gif"
        ? gifInputRef
        : imageInputRef;

  const handleFile = (kind: AttachFileKind, file: File | null) => {
    if (!file || busy) return;
    onPickFile(kind, file);
  };

  return (
    <BottomSheet
      kind="attach"
      titleId="gc-attach-title"
      onClose={onClose}
      busy={busy}
    >
      <div className="relative">
        <Honeycomb
          from="right"
          className="pointer-events-none absolute -right-5 -top-3 h-28 w-56 opacity-30"
        />
        <div className="relative flex items-center gap-3.5">
          <h2
            id="gc-attach-title"
            className="min-w-0 flex-1 text-[26px] font-bold leading-tight text-white"
          >
            Attach
          </h2>
          <button
            type="button"
            aria-label="Close attach"
            disabled={busy}
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(235,235,235,0.38)] text-white active:scale-95 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative mt-6 flex justify-between" role="tablist" aria-label="Attachment type">
          {TILES.map((tile) => {
            const selected = tab === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                role="tab"
                aria-selected={selected}
                disabled={busy}
                onClick={() => setTab(tile.id)}
                className="flex flex-col items-center gap-2 active:scale-95 disabled:opacity-60"
              >
                <OctFrame
                  size={64}
                  fill={selected ? "#ffffff" : "#1a1a1a"}
                  ring={selected ? "#ffffff" : "rgba(235,235,235,0.55)"}
                >
                  <span className={selected ? "text-black" : "text-[#e8e8e8]"}>
                    {tile.icon}
                  </span>
                </OctFrame>
                <span
                  className={`text-[12.5px] ${
                    selected
                      ? "font-semibold text-white"
                      : "font-medium text-[#a3a3a3]"
                  }`}
                >
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>

        {error ? (
          <p
            role="alert"
            className="relative mt-5 rounded-[12px] border border-[rgba(248,113,113,0.4)] bg-[rgba(127,29,29,0.25)] px-3.5 py-2.5 text-[13px] text-[#fecaca]"
          >
            {error}
          </p>
        ) : null}

        {tab === "gif" ? (
          <GiphyPicker
            onPick={onPickGiphy}
            busy={busy}
            error={error}
          />
        ) : tab !== "emoji" ? (
          <div className="fade-in relative mt-6">
            <input
              ref={inputFor(tab)}
              type="file"
              accept={PANEL_COPY[tab].accept}
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                event.target.value = "";
                // GIFs come from the GIPHY picker above, so this panel only
                // uploads images and PDFs.
                const kind: AttachFileKind = tab === "pdf" ? "pdf" : "image";
                handleFile(kind, file);
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => inputFor(tab).current?.click()}
              className="flex w-full flex-col items-center gap-3 rounded-[18px] border border-dashed border-[rgba(235,235,235,0.38)] bg-[#101010] px-5 py-9 text-center transition-colors active:scale-[0.99] disabled:opacity-60"
            >
              <OctFrame size={56} fill="#1d1d1d">
                {busy ? (
                  <span
                    className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"
                    aria-hidden
                  />
                ) : (
                  <Upload size={22} className="text-white" />
                )}
              </OctFrame>
              <span className="block text-[15.5px] font-bold text-white">
                {busyLabel ?? PANEL_COPY[tab].cta}
              </span>
              <span className="block max-w-[280px] text-[12.5px] leading-relaxed text-[#a3a3a3]">
                {tab === "pdf" && pdfHint ? pdfHint : PANEL_COPY[tab].hint}
              </span>
            </button>
          </div>
        ) : (
          <div className="fade-in relative mt-6 grid grid-cols-6 gap-1">
            {CHAT_EMOJIS.map((emoji, index) => (
              <button
                key={`${emoji}-${index}`}
                type="button"
                disabled={busy}
                onClick={() => onEmoji(emoji)}
                aria-label={`Insert emoji ${emoji}`}
                className="rounded-[12px] py-2.5 text-[26px] leading-none active:scale-95 active:bg-[#2a2a2a] disabled:opacity-50"
              >
                <span aria-hidden>{emoji}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
