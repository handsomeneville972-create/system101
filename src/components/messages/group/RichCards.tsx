"use client";

import Link from "next/link";
import { BookOpen, FileText, Users } from "lucide-react";
import { formatBytes } from "@/components/messages/chat/chat-ui";
import { BookCover, GroupAvatar, OctFrame } from "./group-ui";

export function MediaCard({
  url,
  kind,
  alt,
  onOpen,
  className = "",
}: {
  url: string | null;
  kind: "image" | "gif";
  alt: string;
  onOpen?: (url: string) => void;
  className?: string;
}) {
  const gif = kind === "gif";
  if (!url) {
    return (
      <div className="flex h-[140px] w-[220px] max-w-full items-center justify-center rounded-[16px] border border-[rgba(235,235,235,0.14)] bg-[#151515] text-[12.5px] text-[#a3a3a3]">
        {gif ? "GIF unavailable" : "Image unavailable"}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onOpen?.(url)}
      aria-label={gif ? "View GIF" : "View image"}
      className={`relative block max-w-full overflow-hidden rounded-[16px] border border-[rgba(235,235,235,0.14)] active:scale-[0.99] ${className}`}
    >
      <img
        src={url}
        alt={alt}
        loading="lazy"
        className={`block h-auto w-[240px] max-w-full object-cover ${gif ? "gc-gif-zoom" : ""}`}
      />
      {gif ? (
        <span className="absolute bottom-2 left-2 rounded-[6px] bg-black/70 px-1.5 py-0.5 text-[10px] font-bold tracking-[0.14em] text-white">
          GIF
        </span>
      ) : null}
    </button>
  );
}

export function PdfCard({
  filename,
  bytes,
  url,
}: {
  filename: string;
  bytes: number | null;
  url: string | null;
}) {
  const meta = bytes && bytes > 0 ? `PDF · ${formatBytes(bytes)}` : "PDF";
  const inner = (
    <>
      <OctFrame size={48} fill="#1d1d1d">
        <FileText size={22} className="text-white" />
      </OctFrame>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-snug text-white [overflow-wrap:anywhere]">
          {filename}
        </span>
        <span className="mt-1 block text-[12.5px] text-[#a3a3a3]">{meta}</span>
      </span>
    </>
  );
  if (!url) {
    return (
      <div className="flex w-[260px] max-w-full items-center gap-3.5 rounded-[16px] border border-[rgba(235,235,235,0.38)] bg-[#151515] p-4 opacity-70">
        {inner}
      </div>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open ${filename}`}
      className="flex w-[260px] max-w-full items-center gap-3.5 rounded-[16px] border border-[rgba(235,235,235,0.38)] bg-[#151515] p-4 text-left transition-colors active:scale-[0.99] hover:bg-[#1c1c1c]"
    >
      {inner}
    </a>
  );
}

export type EbookuCardData = {
  ebookId: string | null;
  title: string;
  author: string;
  coverUrl: string | null;
  format: string;
  pages: number | null;
  sharedBy: string;
  saved: boolean;
};

export function EbookuCard({
  data,
  busy,
  onToggleSave,
}: {
  data: EbookuCardData;
  busy?: boolean;
  onToggleSave: (data: EbookuCardData) => void;
}) {
  const meta = data.pages
    ? `${data.format} · ${data.pages} pages`
    : data.format;
  return (
    <div className="rounded-[18px] border border-[rgba(235,235,235,0.38)] bg-[#151515] p-4">
      <div className="mb-3 flex items-center gap-2">
        <BookOpen size={16} className="text-[#a3a3a3]" />
        <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#a3a3a3]">
          Shelf
        </span>
        <span className="ml-auto truncate pl-3 text-[12px] text-[#a3a3a3]">
          Shared by {data.sharedBy}
        </span>
      </div>
      <div className="flex items-center gap-3.5">
        <BookCover
          title={data.title}
          author={data.author}
          coverUrl={data.coverUrl}
          width={56}
          height={78}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold leading-snug text-white [overflow-wrap:anywhere]">
            {data.title}
          </p>
          <p className="mt-0.5 text-[13px] text-[#a3a3a3]">{data.author}</p>
          <p className="mt-0.5 text-[13px] text-[#a3a3a3]">{meta}</p>
        </div>
        <button
          type="button"
          disabled={!data.ebookId || busy}
          onClick={() => onToggleSave(data)}
          aria-pressed={data.saved}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[13.5px] font-bold active:scale-95 disabled:opacity-60"
          style={
            data.saved
              ? {
                  background: "transparent",
                  color: "#ffffff",
                  border: "1px solid rgba(235,235,235,0.38)",
                }
              : { background: "#ffffff", color: "#000000" }
          }
        >
          {busy ? (
            <span
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
              aria-hidden
            />
          ) : null}
          {data.saved ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}

export type GroupInviteData = {
  groupName: string;
  groupSlug: string | null;
  memberCount: number | null;
  sharedBy: string;
};

export function GroupInviteCard({ data }: { data: GroupInviteData }) {
  const inner = (
    <div className="rounded-[18px] border border-[rgba(235,235,235,0.38)] bg-[#151515] p-4">
      <div className="mb-3 flex items-center gap-2">
        <Users size={16} className="text-[#a3a3a3]" />
        <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#a3a3a3]">
          Group invite
        </span>
        <span className="ml-auto truncate pl-3 text-[12px] text-[#a3a3a3]">
          Shared by {data.sharedBy}
        </span>
      </div>
      <div className="flex items-center gap-3.5">
        <GroupAvatar size={54} />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold leading-snug text-white [overflow-wrap:anywhere]">
            {data.groupName}
          </p>
          <p className="mt-0.5 text-[13px] text-[#a3a3a3]">
            {data.memberCount
              ? `${data.memberCount} members`
              : "Open group"}
          </p>
        </div>
        {data.groupSlug ? (
          <span className="shrink-0 rounded-full bg-white px-5 py-2.5 text-[13.5px] font-bold text-black">
            View group
          </span>
        ) : null}
      </div>
    </div>
  );
  if (!data.groupSlug) return inner;
  return (
    <Link
      href={`/groups/${data.groupSlug}`}
      className="block rounded-[18px] transition-transform active:scale-[0.99]"
      aria-label={`View ${data.groupName}`}
    >
      {inner}
    </Link>
  );
}
