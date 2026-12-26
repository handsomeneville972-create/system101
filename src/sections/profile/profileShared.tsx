"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

/* ------------------------------- graphics -------------------------------- */

export function WebGraphic({
  size = 120,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const rings = [46, 34, 22, 11];
  const spokes = Array.from(
    { length: 8 },
    (_, index) => (index * Math.PI) / 4
  );
  const point = (radius: number, angle: number) =>
    `${50 + radius * Math.cos(angle)},${50 + radius * Math.sin(angle)}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
    >
      {rings.map((radius) => (
        <polygon
          key={radius}
          points={spokes.map((angle) => point(radius, angle)).join(" ")}
          fill="none"
          stroke="rgba(232,232,238,.35)"
          strokeWidth="0.7"
        />
      ))}
      {spokes.map((angle, index) => (
        <line
          key={index}
          x1="50"
          y1="50"
          x2={50 + 46 * Math.cos(angle)}
          y2={50 + 46 * Math.sin(angle)}
          stroke="rgba(232,232,238,.3)"
          strokeWidth="0.7"
        />
      ))}
      {spokes.map((angle, index) => (
        <circle
          key={`node-${index}`}
          cx={50 + 34 * Math.cos(angle)}
          cy={50 + 34 * Math.sin(angle)}
          r="1.8"
          fill="#f4f4f6"
          opacity={index % 2 ? 0.9 : 0.45}
        />
      ))}
      <circle cx="50" cy="50" r="2.6" fill="#f4f4f6" />
    </svg>
  );
}

export function OnlineWeb({ size = 16 }: { size?: number }) {
  const spokes = Array.from(
    { length: 8 },
    (_, index) => (index * Math.PI) / 4
  );
  const point = (radius: number, angle: number) =>
    `${50 + radius * Math.cos(angle)},${50 + radius * Math.sin(angle)}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="online-web shrink-0"
      aria-hidden="true"
    >
      {[44, 28, 14].map((radius) => (
        <polygon
          key={radius}
          points={spokes.map((angle) => point(radius, angle)).join(" ")}
          fill="none"
          stroke="var(--green)"
          strokeWidth="7"
        />
      ))}
      {spokes.map((angle, index) => (
        <line
          key={index}
          x1="50"
          y1="50"
          x2={50 + 46 * Math.cos(angle)}
          y2={50 + 46 * Math.sin(angle)}
          stroke="var(--green)"
          strokeWidth="6"
        />
      ))}
      <circle cx="50" cy="50" r="9" fill="var(--green)" />
    </svg>
  );
}

export function BulbIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M9.5 18.5h5M10.5 21h3" />
      <path d="M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.3-1.3 2.2H9.7c-.2-.9-.6-1.6-1.3-2.2A6 6 0 0 1 12 3Z" />
      <path
        d="M12 6.2v5.6M9.2 7.6l5.6 3.2M14.8 7.6l-5.6 3.2"
        strokeWidth="0.9"
        opacity="0.85"
      />
      <path
        d="M10.2 7.4h3.6M9.6 9.2h4.8M10.4 11h3.2"
        strokeWidth="0.9"
        opacity="0.85"
      />
    </svg>
  );
}

export function OctIcon({
  size = 40,
  children,
  light = false,
  glow = false,
  accent = false,
}: {
  size?: number;
  children: ReactNode;
  light?: boolean;
  glow?: boolean;
  accent?: boolean;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center transition-[width,height] duration-300"
      style={{
        width: size,
        height: size,
        filter: glow
          ? "drop-shadow(0 0 10px rgba(255,255,255,.55))"
          : undefined,
      }}
    >
      <span
        className={`oct oct-frame absolute inset-0 ${
          light
            ? "bg-gradient-to-br from-white via-zinc-300 to-zinc-500"
            : "bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800"
        }`}
        style={
          accent
            ? {
                background:
                  "linear-gradient(150deg, var(--accent), var(--surface-3) 145%)",
              }
            : undefined
        }
      />
      <span
        className={`oct absolute ${
          light
            ? "bg-zinc-100 text-zinc-900"
            : accent
              ? "text-[var(--accent)]"
              : "bg-[#17171a] text-zinc-100"
        }`}
        style={{
          inset: 1.5,
          ...(accent
            ? {
                background:
                  "color-mix(in srgb, var(--accent) 20%, var(--surface-2))",
              }
            : {}),
        }}
      />
      <span className="relative z-10 inline-flex">{children}</span>
    </span>
  );
}

/* --------------------------------- avatar --------------------------------- */

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function Avatar({
  name,
  src,
  tone,
  size = 46,
  badge = false,
}: {
  name: string;
  src?: string;
  tone?: string;
  size?: number;
  badge?: boolean;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <span className="oct absolute inset-0 bg-gradient-to-br from-zinc-200 via-zinc-500 to-zinc-700" />
      {src ? (
        // Local reference assets are not a fit for next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          draggable={false}
          className="oct absolute object-cover"
          style={{ inset: 1.5, width: size - 3, height: size - 3 }}
        />
      ) : (
        <span
          role="img"
          aria-label={name}
          className="oct absolute flex items-center justify-center font-bold text-white"
          style={{
            inset: 1.5,
            width: size - 3,
            height: size - 3,
            fontSize: Math.max(12, size * 0.32),
            background:
              tone ?? "linear-gradient(150deg,#3a3a42,#17171a)",
          }}
        >
          {initials(name)}
        </span>
      )}
      {badge ? (
        <span className="absolute -bottom-1 -right-1 rounded-full bg-black p-[2px]">
          <OnlineWeb size={13} />
        </span>
      ) : null}
    </span>
  );
}

/* ------------------------------- presence --------------------------------
   One indicator per person: the small green web at the avatar corner, only
   while active. Seed times are relative to load so every state is visible:
   active now, minutes ago, earlier today, yesterday within 25 hours, and
   older than 25 hours (which reads nothing at all). */

const PRESENCE_SEED_AT = Date.now();
const startOfDay = (timestamp: number) => {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};
const earlierTodaySeed = (() => {
  const candidate = PRESENCE_SEED_AT - 3 * 3_600_000;
  return candidate >= startOfDay(PRESENCE_SEED_AT)
    ? candidate
    : startOfDay(PRESENCE_SEED_AT) + 5 * 60_000;
})();
const yesterdaySeed = (() => {
  const candidate = startOfDay(PRESENCE_SEED_AT) - 30 * 60_000;
  return PRESENCE_SEED_AT - candidate < 60 * 60_000
    ? PRESENCE_SEED_AT - 23 * 3_600_000
    : candidate;
})();

/* null = active now; number = last-online timestamp; absent = no presence. */
const PRESENCE: Record<string, number | null> = {
  maya: null,
  zara: null,
  amina: PRESENCE_SEED_AT - 12 * 60_000,
  brian: earlierTodaySeed,
  kian: yesterdaySeed,
  devon: PRESENCE_SEED_AT - 30 * 3_600_000,
};

export function isActiveNow(id: string): boolean {
  return PRESENCE[id] === null;
}

export function presenceText(
  id: string,
  now: number | null,
  typing = false
): string | null {
  if (id === "captain" || id === "owner") return null;
  if (typing) return "typing…";
  if (!(id in PRESENCE)) return null;
  const last = PRESENCE[id];
  if (last === null) return "Active now";
  if (now === null) return null;
  const diff = now - last;
  if (diff > 25 * 3_600_000) return null;
  if (diff < 60 * 60_000) {
    return `Active ${Math.max(1, Math.floor(diff / 60_000))}m ago`;
  }
  const time = new Date(last).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return last >= startOfDay(now)
    ? `Last online today at ${time}`
    : `Last online yesterday at ${time}`;
}

export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}

/* --------------------------------- menus ---------------------------------- */

export function ProfileMenuItem({
  label,
  icon,
  onClick,
  danger = false,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[14px] font-semibold transition hover:bg-[var(--surface-3)] lg:min-h-[40px] ${
        danger ? "text-red-300" : "text-zinc-100"
      }`}
    >
      <span
        className={`shrink-0 ${
          danger ? "text-red-300" : "text-[var(--silver)]"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </button>
  );
}

/* ---------------------------------- tabs ---------------------------------- */

export type ProfileTab = "posts" | "apps" | "books";

const TABS: { id: ProfileTab; label: string }[] = [
  { id: "posts", label: "Posts" },
  { id: "apps", label: "Apps" },
  { id: "books", label: "Books" },
];

export function ProfileTabs({
  tab,
  onTabChange,
  postsCount,
}: {
  tab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  postsCount: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = TABS.findIndex((item) => item.id === tab);
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % TABS.length;
    else if (event.key === "ArrowLeft")
      next = (current - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    else return;
    event.preventDefault();
    onTabChange(TABS[next]!.id);
    refs.current[next]?.focus();
  };

  return (
    <div
      className="mt-2 flex gap-1 border-b border-[var(--line)]"
      role="tablist"
      aria-label="Profile sections"
      onKeyDown={onKeyDown}
    >
      {TABS.map((item, index) => {
        const selected = tab === item.id;
        return (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            id={`profile-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`profile-panel-${item.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onTabChange(item.id)}
            className={`relative flex-1 py-3.5 text-[15px] font-bold transition ${
              selected
                ? "text-white"
                : "text-[var(--muted)] hover:text-zinc-200"
            }`}
          >
            {item.label}
            {item.id === "posts" ? (
              <span className="ml-1.5 text-[13px] font-semibold text-[var(--muted)]">
                {postsCount}
              </span>
            ) : null}
            {selected ? (
              <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-white" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
