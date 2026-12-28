import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  GraduationCap,
  LayoutGrid,
  Lightbulb,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { AppListItem } from "@/lib/data/apps";
import { appPath } from "@/lib/app-fields";

type MapNode = {
  label: string;
  meta: string;
  icon: LucideIcon;
};

const NODES: MapNode[] = [
  { label: "Rooms", meta: "Voted entry", icon: UsersRound },
  { label: "Signals", meta: "80% · 48h", icon: Lightbulb },
  { label: "Shelf", meta: "Member books", icon: BookOpen },
  { label: "Apps", meta: "Directory", icon: LayoutGrid },
  { label: "Courses", meta: "De-Course", icon: GraduationCap },
  { label: "Profiles", meta: "The work", icon: UserRound },
];

const LINES = [
  [50, 50, 20, 18],
  [50, 50, 80, 18],
  [50, 50, 20, 50],
  [50, 50, 80, 50],
  [50, 50, 20, 82],
  [50, 50, 80, 82],
];

export function SystemMap({ apps }: { apps: AppListItem[] }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.08),transparent_62%)]"
      />

      {/* Small screens: mark above a plain grid. */}
      <div className="relative sm:hidden">
        <MapMark className="mx-auto h-40 w-40" />
        <div className="mt-6 grid grid-cols-2 gap-2">
          {NODES.map((node) => (
            <MapNodeCard key={node.label} node={node} />
          ))}
        </div>
        <div className="mt-2 rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-400">Recent apps</p>
          <AppIcons apps={apps.slice(0, 4)} />
        </div>
      </div>

      {/* Large screens: the map itself. */}
      <div className="relative mx-auto hidden aspect-square w-full max-w-[540px] sm:block">
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="32"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="1 2"
          />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="rgba(255,255,255,0.04)"
            strokeDasharray="1 3"
          />
          {LINES.map(([x1, y1, x2, y2]) => (
            <line
              key={`${x2}-${y2}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="0.3"
            />
          ))}
          {LINES.map(([, , x, y]) => (
            <circle
              key={`dot-${x}-${y}`}
              cx={x}
              cy={y}
              r="0.7"
              fill="rgba(255,255,255,0.35)"
            />
          ))}
        </svg>

        <div className="relative grid h-full w-full grid-cols-3 grid-rows-3 gap-2">
          <div className="col-start-1 row-start-1 self-center">
            <MapNodeCard node={NODES[0]} />
          </div>
          <div className="col-start-3 row-start-1 self-center">
            <MapNodeCard node={NODES[1]} />
          </div>
          <div className="col-start-1 row-start-2 self-center">
            <MapNodeCard node={NODES[2]} />
          </div>
          <div className="col-start-3 row-start-2 self-center">
            <MapNodeCard node={NODES[3]} apps={apps} />
          </div>
          <div className="col-start-1 row-start-3 self-center">
            <MapNodeCard node={NODES[4]} />
          </div>
          <div className="col-start-3 row-start-3 self-center">
            <MapNodeCard node={NODES[5]} />
          </div>
          <div className="col-start-2 row-start-2 grid place-items-center">
            <MapMark className="aspect-square w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MapMark({ className = "" }: { className?: string }) {
  return (
    <div className={`relative grid place-items-center ${className}`}>
      <div
        aria-hidden="true"
        className="absolute inset-[8%] rounded-full border border-white/[0.12]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-[20%] rounded-full border border-white/[0.06]"
      />
      <div className="relative text-center">
        <span className="block text-6xl font-semibold leading-none tracking-[-0.06em] text-zinc-100 sm:text-7xl">
          %
        </span>
        <span className="mt-1.5 block font-mono text-[8px] uppercase tracking-[0.28em] text-zinc-400">
          The System
        </span>
      </div>
    </div>
  );
}

function MapNodeCard({
  node,
  apps,
}: {
  node: MapNode;
  apps?: AppListItem[];
}) {
  const Icon = node.icon;
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0a]/95 p-3 transition-colors hover:border-white/[0.18]">
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.03]">
          <Icon className="h-4 w-4 text-zinc-300" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-xs font-medium text-zinc-100">
            {node.label}
          </span>
          <span className="block truncate text-[10px] text-zinc-400">{node.meta}</span>
        </span>
      </div>
      {apps ? <AppIcons apps={apps.slice(0, 3)} /> : null}
    </div>
  );
}

function AppIcons({ apps }: { apps: AppListItem[] }) {
  if (apps.length === 0) {
    return (
      <p className="mt-2 text-[10px] text-zinc-400">Yours could be first.</p>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-1.5">
      {apps.map((app) => (
        <Link
          key={app.id}
          href={appPath(app)}
          aria-label={app.title}
          className="relative h-6 w-6 overflow-hidden rounded-md border border-white/[0.12] bg-white/[0.04]"
        >
          {app.icon_url ? (
            <Image
              src={app.icon_url}
              alt=""
              fill
              unoptimized
              sizes="24px"
              className="object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[9px] font-medium text-zinc-400">
              {app.title.charAt(0).toUpperCase()}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}
