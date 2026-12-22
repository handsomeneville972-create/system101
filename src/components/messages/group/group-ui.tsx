"use client";

import type { CSSProperties, ReactNode } from "react";
import { chatInitials } from "@/lib/chat";
import { SUGGY_RULES, passRatePct } from "@/lib/suggy";
import type { GroupChatSignal } from "@/lib/data/group-chat";

export const GC_TEXT = "#f5f5f4";

export function SpiderWeb({
  size = 20,
  className = "",
  strokeWidth = 1.3,
}: {
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  const ring = (radius: number) =>
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map((index) => {
        const angle = (Math.PI / 4) * index + Math.PI / 8;
        return `${(12 + radius * Math.cos(angle)).toFixed(2)},${(
          12 +
          radius * Math.sin(angle)
        ).toFixed(2)}`;
      })
      .join(" ");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <polygon points={ring(10.4)} />
      <polygon points={ring(7.2)} />
      <polygon points={ring(4.1)} />
      <path d="M12 1.6v20.8M1.6 12h20.8M4.6 4.6l14.8 14.8M19.4 4.6L4.6 19.4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Honeycomb({
  className = "",
  from = "left",
}: {
  className?: string;
  from?: "left" | "right";
}) {
  const cells: { x: number; y: number }[] = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      cells.push({ x: col * 25 + (row % 2 ? 12.5 : 0), y: row * 21 });
    }
  }
  const oct = (x: number, y: number, radius: number) =>
    [0, 1, 2, 3, 4, 5, 6, 7]
      .map((index) => {
        const angle = (Math.PI / 4) * index + Math.PI / 8;
        return `${(x + radius * Math.cos(angle)).toFixed(1)},${(
          y +
          radius * Math.sin(angle)
        ).toFixed(1)}`;
      })
      .join(" ");
  const mask = `linear-gradient(to ${from === "left" ? "right" : "left"}, black 0%, transparent 94%)`;
  const style: CSSProperties = { WebkitMaskImage: mask, maskImage: mask };
  return (
    <svg
      className={className}
      viewBox="0 0 200 105"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      style={style}
    >
      {cells.map((cell, index) => (
        <polygon
          key={index}
          points={oct(cell.x, cell.y, 10.5)}
          fill="none"
          stroke="rgba(245,245,244,0.55)"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

const SHADES = ["#333333", "#2a2a2a", "#3d3d3d", "#262626", "#383838", "#2f2f2f", "#414141"];

export function shadeFor(name: string): string {
  let hash = 0;
  for (const char of name) hash += char.charCodeAt(0);
  return SHADES[hash % SHADES.length];
}

/** Octagon with a silver outline ring. Profile frames rotate on hover only. */
export function OctFrame({
  size,
  children,
  fill = "#1c1c1c",
  ring = "rgba(235,235,235,0.55)",
  profileSpin,
  className = "",
}: {
  size: number;
  children: ReactNode;
  fill?: string;
  ring?: string;
  profileSpin?: boolean;
  className?: string;
}) {
  if (profileSpin) {
    return (
      <span
        className={`gc-profile-spin relative block shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="gc-profile-frame absolute inset-0 block">
          <span className="gc-oct block h-full w-full" style={{ background: ring }}>
            <span
              className="gc-oct absolute block"
              style={{ inset: 1.5, background: fill }}
            />
          </span>
        </span>
        <span
          className="gc-oct absolute flex items-center justify-center overflow-hidden"
          style={{ inset: 1.5 }}
        >
          {children}
        </span>
      </span>
    );
  }
  return (
    <span
      className={`gc-oct block shrink-0 ${className}`}
      style={{ width: size, height: size, background: ring, padding: 1.5 }}
    >
      <span
        className="gc-oct relative flex h-full w-full items-center justify-center overflow-hidden"
        style={{ background: fill }}
      >
        {children}
      </span>
    </span>
  );
}

export function OnlineWeb({ size = 14 }: { size?: number }) {
  return (
    <span className="gc-online-web" aria-hidden>
      <span className="gc-online-web-ring" />
      <SpiderWeb size={size} strokeWidth={1.7} className="text-[#22c55e]" />
    </span>
  );
}

export function OctAvatar({
  name,
  size = 54,
  online,
}: {
  name: string;
  size?: number;
  online?: boolean;
}) {
  return (
    <span
      className="relative inline-block shrink-0"
      style={{ width: size, height: size }}
    >
      <OctFrame size={size} fill={shadeFor(name)} profileSpin>
        <span
          className="font-bold text-[#f5f5f4]"
          style={{ fontSize: Math.max(11, size * 0.33) }}
        >
          {chatInitials(name)}
        </span>
      </OctFrame>
      {online ? (
        <span className="pointer-events-none absolute -bottom-1 -right-1 flex h-[19px] w-[19px] items-center justify-center rounded-full border border-[rgba(235,235,235,0.14)] bg-black">
          <OnlineWeb size={11} />
        </span>
      ) : null}
    </span>
  );
}

export function OwnAvatar({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <OctFrame size={size} fill={shadeFor(name)} profileSpin>
      <span
        className="font-bold text-[#f5f5f4]"
        style={{ fontSize: Math.max(10, size * 0.33) }}
      >
        {chatInitials(name)}
      </span>
    </OctFrame>
  );
}

export function GroupAvatar({ size = 64 }: { size?: number }) {
  return (
    <OctFrame size={size} fill="#191919" profileSpin>
      <SpiderWeb
        size={size * 0.62}
        className="text-[#e8e8e8]"
        strokeWidth={1.15}
      />
      <Honeycomb
        from="right"
        className="pointer-events-none absolute -bottom-1 -right-2 h-[55%] w-[70%] opacity-70"
      />
    </OctFrame>
  );
}

export function EmptyWeb({ label }: { label: string }) {
  return (
    <div className="relative flex flex-col items-center gap-2.5 overflow-hidden rounded-[18px] border border-[rgba(235,235,235,0.14)] bg-[#171717] px-4 py-10">
      <Honeycomb
        className="pointer-events-none absolute right-0 top-0 h-full w-44 opacity-25"
        from="right"
      />
      <SpiderWeb size={36} className="text-[#a3a3a3]" />
      <p className="text-[14px] text-[#a3a3a3]">{label}</p>
    </div>
  );
}

function coverLines(title: string): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ["Book"];
  if (words.length === 1) return [words[0]];
  if (words.length === 2) return words;
  const midpoint = Math.ceil(words.length / 2);
  return [words.slice(0, midpoint).join(" "), words.slice(midpoint).join(" ")];
}

export function BookCover({
  title,
  author,
  coverUrl,
  width = 58,
  height = 80,
}: {
  title: string;
  author: string;
  coverUrl?: string | null;
  width?: number;
  height?: number;
}) {
  if (coverUrl) {
    return (
      <img
        src={coverUrl}
        alt={title}
        loading="lazy"
        className="shrink-0 rounded-[5px] border border-[rgba(235,235,235,0.38)] object-cover"
        style={{ width, height }}
      />
    );
  }
  const lines = coverLines(title);
  return (
    <span
      className="relative flex shrink-0 flex-col justify-between overflow-hidden rounded-[5px] border border-[rgba(235,235,235,0.38)] px-2 py-2"
      style={{
        width,
        height,
        background: `linear-gradient(155deg, ${shadeFor(title)}, #101010)`,
      }}
      aria-hidden
    >
      <span className="absolute inset-y-0 left-[6px] w-px bg-white/25" />
      <span className="block pl-1.5">
        {lines.map((line) => (
          <span
            key={line}
            className="line-clamp-2 block text-[12.5px] font-black leading-[1.15] tracking-tight text-white"
          >
            {line}
          </span>
        ))}
      </span>
      <span className="line-clamp-2 block pl-1.5 text-[7px] font-bold uppercase leading-tight tracking-wider text-[#a3a3a3]">
        {author}
      </span>
    </span>
  );
}

/* ---------------------------------------------------------------------- */
/* Signal helpers                                                          */
/* ---------------------------------------------------------------------- */

export function signalTotal(signal: Pick<GroupChatSignal, "upvotes" | "downvotes">): number {
  return signal.upvotes + signal.downvotes;
}

export function signalPassPct(
  signal: Pick<GroupChatSignal, "upvotes" | "downvotes">
): number {
  return passRatePct(signal.upvotes, signal.downvotes);
}

export function signalHasEnded(signal: GroupChatSignal, now: number): boolean {
  if (signal.status !== "voting") return true;
  return Date.parse(signal.deadline) <= now;
}

export function endsInLabel(deadlineIso: string, now: number): string {
  const diff = Date.parse(deadlineIso) - now;
  if (!Number.isFinite(diff) || diff <= 0) return "0m";
  const minutes = Math.max(1, Math.floor(diff / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours <= 72) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

export function passThresholdLabel(): string {
  return `${SUGGY_RULES.passThresholdPct}% to pass`;
}

export function parseHashtagInput(value: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of value.split(/[\s,]+/)) {
    const cleaned = raw.trim().replace(/^#+/, "").toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    if (cleaned.length > 40) continue;
    seen.add(cleaned);
    tags.push(`#${cleaned}`);
    if (tags.length >= 8) break;
  }
  return tags;
}

export function hasTag(value: string): boolean {
  return parseHashtagInput(value).length > 0;
}
