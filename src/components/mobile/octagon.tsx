"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

export type OctFrameVariant = "default" | "glass" | "honey";

const VARIANT_CLASS: Record<OctFrameVariant, string> = {
  default: "",
  glass: " dsm-frame-glass",
  honey: " dsm-frame-honey",
};

/** Octagonal honeycomb icon frame used by every mobile functional icon. */
export function OctFrame({
  size = 32,
  variant = "default",
  className = "",
  style,
  label,
  children,
}: {
  size?: number;
  variant?: OctFrameVariant;
  className?: string;
  style?: CSSProperties;
  /** When provided the frame becomes an accessible image; otherwise hidden. */
  label?: string;
  children: ReactNode;
}) {
  return (
    <span
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={`dsm-frame${VARIANT_CLASS[variant]} ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      <span className="dsm-frame-inner" />
      <span className="dsm-frame-content">{children}</span>
    </span>
  );
}

const AVATAR_HUES = [
  "#4a3527",
  "#27333a",
  "#2f3a2e",
  "#33302a",
  "#3a2c2c",
  "#38331f",
  "#2c3438",
  "#3a3226",
  "#2a3a3a",
  "#3a2a3d",
  "#33402a",
  "#40302a",
  "#26333f",
  "#3d3320",
  "#35283a",
  "#2c3a30",
];

export function hueForName(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return AVATAR_HUES[hash % AVATAR_HUES.length] ?? "#3a3226";
}

export function initialsOfName(value: string): string {
  const parts = value
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts[0] === "%") return "%";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Octagonal avatar: image when available, otherwise tinted initials. */
export function OctAvatar({
  src,
  name,
  initials,
  hue,
  size = 40,
  className = "",
  style,
}: {
  src?: string | null;
  name: string;
  initials?: string;
  hue?: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const letters = initials ?? initialsOfName(name);
  const bg = hue ?? hueForName(name);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      <span
        className="dsm-octagon absolute inset-0 flex items-center justify-center overflow-hidden font-bold text-white/90"
        style={{
          background: showImage ? "#15171b" : bg,
          fontSize: Math.max(10, Math.round(size * 0.34)),
        }}
      >
        {showImage && src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            draggable={false}
            onError={() => setFailedSrc(src)}
            className="h-full w-full object-cover"
          />
        ) : (
          letters
        )}
      </span>
    </span>
  );
}
