"use client";

import {
  useEffect,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ArrowRight, BookOpen, Users } from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { LinkifiedText } from "@/components/ui/linkified-text";
import {
  GROUP_META,
  people,
  type Book,
  type CommunityApp,
  type Group,
  type HomeProfileDetail,
} from "./homeData";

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
  scorptec: null,
  maya: null,
  zara: null,
  amina: PRESENCE_SEED_AT - 12 * 60_000,
  brian: earlierTodaySeed,
  nia: earlierTodaySeed,
  kian: yesterdaySeed,
  ackerman: yesterdaySeed,
  devon: PRESENCE_SEED_AT - 30 * 3_600_000,
  omar: PRESENCE_SEED_AT - 49 * 3_600_000,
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

/* ------------------------------- graphics -------------------------------- */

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

export function PostsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M11.5 12.5h5M11.5 16h3.5" />
    </svg>
  );
}

export function WebGraphic({
  size = 120,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const rings = [46, 34, 22, 11];
  const spokes = Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4);
  const pt = (radius: number, angle: number) =>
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
          points={spokes.map((angle) => pt(radius, angle)).join(" ")}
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
          key={`n${index}`}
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
  const spokes = Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4);
  const pt = (radius: number, angle: number) =>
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
          points={spokes.map((angle) => pt(radius, angle)).join(" ")}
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
          x2={50 + 44 * Math.cos(angle)}
          y2={50 + 44 * Math.sin(angle)}
          stroke="var(--green)"
          strokeWidth="6"
        />
      ))}
      <circle cx="50" cy="50" r="9" fill="var(--green)" />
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
        filter: glow ? "drop-shadow(0 0 10px rgba(255,255,255,.55))" : undefined,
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

export function AppIcon({
  app,
  size = 56,
}: {
  app: CommunityApp;
  size?: number;
}) {
  const Icon = app.icon;
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <span
        className="oct oct-frame absolute inset-0"
        style={{ background: app.accent }}
      />
      <span className="oct absolute bg-black/30" style={{ inset: 1.5 }} />
      <span className="relative z-10 inline-flex text-white">
        <Icon size={Math.round(size * 0.44)} aria-hidden="true" />
      </span>
    </span>
  );
}

function isKnownProfileName(name: string): boolean {
  return (
    name === "Captain Levi" || Object.values(people).some((p) => p.name === name)
  );
}

export function Avatar({
  src,
  name,
  size = 44,
  badge = false,
  handle,
  note,
  profile = true,
  onProfile,
}: {
  src: string;
  name: string;
  size?: number;
  badge?: boolean;
  handle?: string;
  note?: string;
  profile?: boolean;
  onProfile?: (detail: HomeProfileDetail) => void;
}) {
  const inner = (
    <>
      <span className="oct absolute inset-0 bg-gradient-to-br from-zinc-200 via-zinc-500 to-zinc-700" />
      {src ? (
        // Signed and local reference assets are not a fit for next/image.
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
          className="oct absolute flex items-center justify-center bg-[#1e1e22] font-extrabold text-white"
          style={{ inset: 1.5, fontSize: Math.max(11, size * 0.34) }}
          aria-label={name}
        >
          {name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word[0]!.toUpperCase())
            .join("")}
        </span>
      )}
      {badge ? (
        <span className="absolute -bottom-1 -right-1 rounded-full bg-black p-[2px]">
          <OnlineWeb size={13} />
        </span>
      ) : null}
    </>
  );

  if (profile && (handle || isKnownProfileName(name))) {
    return (
      <button
        type="button"
        aria-label={`View ${name}'s profile`}
        title={`View ${name}'s profile`}
        onClick={(event) => {
          event.stopPropagation();
          event.preventDefault();
          onProfile?.({ name, handle, avatar: src, note });
        }}
        className="card-avatar relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full"
        style={{ width: size, height: size }}
      >
        {inner}
      </button>
    );
  }
  return (
    <span
      className="card-avatar relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      {inner}
    </span>
  );
}

/* --------------------------------- menus ---------------------------------- */

export function MenuShell({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <AnchoredMenu label={label} className={className}>
      {children}
    </AnchoredMenu>
  );
}

export function MenuItem({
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
      className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition hover:bg-[var(--surface-3)] lg:min-h-[40px] ${
        danger ? "text-red-400" : "text-zinc-100"
      }`}
    >
      <span
        className={`shrink-0 ${
          danger ? "text-red-400" : "text-[var(--silver)]"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </button>
  );
}

/* --------------------------- section + app cards -------------------------- */

export function ViewAll({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
    >
      View all
      <ArrowRight
        size={13}
        className="transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </button>
  );
}

export function SectionHeader({
  icon,
  title,
  subtitle,
  onViewAll,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onViewAll: () => void;
}) {
  return (
    <div className="mb-3 flex items-center gap-3 px-1">
      <span className="spin-hover inline-flex">
        <OctIcon size={38}>{icon}</OctIcon>
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[17px] font-bold leading-tight tracking-tight">
          {title}
        </h2>
        <p className="truncate text-[13px] text-[var(--muted)]">{subtitle}</p>
      </div>
      <ViewAll onClick={onViewAll} label={`View all ${title}`} />
    </div>
  );
}

export function CommunityAppCard({
  app,
  onView,
  onProfile,
}: {
  app: CommunityApp;
  onView: (app: CommunityApp) => void;
  onProfile?: (detail: HomeProfileDetail) => void;
}) {
  const activate = () => onView(app);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate();
    }
  };
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Open ${app.name}`}
      className="card hover-card flex cursor-pointer gap-3.5 p-4"
      onClick={activate}
      onKeyDown={onKeyDown}
    >
      <span className="spin-hover inline-flex h-fit">
        <AppIcon app={app} size={52} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="card-title truncate text-[16px] font-bold tracking-tight">
          {app.name}
        </h3>
        <p className="mt-1 text-[13px] leading-[1.45] text-[var(--silver)] [overflow-wrap:anywhere]">
          <LinkifiedText text={app.desc} />
        </p>
        <p className="card-stats mt-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
          <Avatar
            src={app.avatar}
            name={app.uploader}
            size={20}
            handle={app.handle}
            note={app.category}
            onProfile={onProfile}
          />
          <span className="min-w-0 truncate">
            {app.category} · {app.uploader} · {app.handle}
          </span>
        </p>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            activate();
          }}
          aria-label={`View app ${app.name}`}
          className="view-app-btn mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200 sm:w-auto sm:min-w-[132px]"
        >
          View app{" "}
          <ArrowRight size={13} className="cta-arrow" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function bookCover(b: Book, h = 168) {
  return (
    <div
      className="relative overflow-hidden rounded-[10px] border border-[var(--line-strong)]"
      style={{ background: b.cover, height: h }}
    >
      <WebGraphic size={130} className="absolute -right-8 -top-8 opacity-40" />
      <span className="oct absolute left-3 top-3 flex h-8 w-8 items-center justify-center bg-white/10 text-zinc-100">
        <BookOpen size={15} aria-hidden="true" />
      </span>
      <div className="absolute inset-x-3 bottom-3">
        <p className="text-[15px] font-bold leading-tight tracking-tight text-white">
          {b.title}
        </p>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
          {b.author}
        </p>
      </div>
      <span className="absolute inset-y-0 left-0 w-[3px] bg-white/25" />
    </div>
  );
}

/** Local shelf group avatar: octagon + honeycomb language, no Groups imports. */
export function ShelfGroupAvatar({
  group,
  size = 46,
}: {
  group: Group;
  size?: number;
}) {
  const color = GROUP_META[group.id]?.color ?? "#5c8a8f";
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        className="oct oct-frame absolute inset-0"
        style={{ background: `linear-gradient(150deg, ${color}, #101013 135%)` }}
      />
      <span className="oct absolute bg-black/25" style={{ inset: 1.5 }} />
      <span
        className="oct absolute overflow-hidden opacity-40"
        style={{ inset: 1.5 }}
      >
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className="oct absolute border border-white/25"
            style={{
              width: size * 0.42,
              height: size * 0.42,
              left: (index % 2) * size * 0.4,
              top: Math.floor(index / 2) * size * 0.4,
            }}
          />
        ))}
      </span>
      <span
        className="relative z-10 inline-flex text-white"
        style={{ fontSize: Math.max(12, size * 0.32) }}
      >
        <Users size={Math.round(size * 0.42)} strokeWidth={2} />
      </span>
    </span>
  );
}
