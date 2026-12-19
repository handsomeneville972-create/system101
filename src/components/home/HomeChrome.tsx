import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  LayoutGrid,
  Lightbulb,
  Search,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/cn";

const ACTION =
  "inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.02] px-3.5 py-2 text-xs text-zinc-300 transition-colors hover:border-white/[0.2] hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

export function HomeHeader({
  name,
  date,
}: {
  name: string | null;
  date: string;
}) {
  const greeting = name ? `Welcome back, ${name}.` : "Welcome back.";

  return (
    <header>
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
        Your rooms
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[1.9rem] font-semibold leading-[1.05] tracking-[-0.045em] text-balance sm:text-3xl">
          {greeting}
        </h1>
        <p className="text-xs text-zinc-500">{date}</p>
      </div>
      <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">
        What needs you today, what your rooms are building, and what the
        network is reading.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Link href="/findem" className={ACTION}>
          <Search className="h-3.5 w-3.5" aria-hidden />
          Find your people
        </Link>
        <Link href="/apps" className={ACTION}>
          <LayoutGrid className="h-3.5 w-3.5" aria-hidden />
          Browse apps
        </Link>
        <Link href="/suggy" className={ACTION}>
          <Lightbulb className="h-3.5 w-3.5" aria-hidden />
          Suggy
        </Link>
        <Link href="/ebooku" className={ACTION}>
          <BookOpen className="h-3.5 w-3.5" aria-hidden />
          Library
        </Link>
      </div>
    </header>
  );
}

export function HomeCardHeader({
  icon: Icon,
  title,
  count,
  href,
  linkLabel,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  count?: number;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="inline-flex items-center gap-2 text-sm font-medium">
        <Icon className="h-4 w-4 text-zinc-500" aria-hidden />
        {title}
        {typeof count === "number" && count > 0 ? (
          <span className="rounded-full border border-white/[0.1] px-1.5 py-0.5 text-[10px] leading-none text-zinc-400">
            {count}
          </span>
        ) : null}
      </h2>
      <Link
        href={href}
        className="inline-flex items-center gap-1 rounded-full text-xs text-zinc-500 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        {linkLabel}
        <ArrowUpRight className="h-3 w-3" aria-hidden />
      </Link>
    </div>
  );
}

export function HomeEmpty({
  icon: Icon,
  title,
  body,
  href,
  cta,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  body: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="mt-4 rounded-lg border border-dashed border-white/[0.12] px-4 py-6 text-center">
      <Icon className="mx-auto h-4 w-4 text-zinc-600" aria-hidden />
      <p className="mt-2 text-sm text-zinc-300">{title}</p>
      <p className="mt-1 text-xs leading-5 text-zinc-500">{body}</p>
      <Link
        href={href}
        className="mt-3 inline-flex text-xs text-zinc-300 underline decoration-white/20 underline-offset-4 hover:text-white"
      >
        {cta}
      </Link>
    </div>
  );
}

export function HomeRow({
  href,
  title,
  meta,
  trailing,
  className,
}: {
  href: string;
  title: string;
  meta?: string;
  trailing?: React.ReactNode;
  className?: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "group flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 -mx-2 text-sm transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
          className,
        )}
      >
        <span className="min-w-0">
          <span className="block truncate text-zinc-200 transition-colors group-hover:text-white">
            {title}
          </span>
          {meta ? (
            <span className="mt-0.5 block truncate text-xs text-zinc-500">
              {meta}
            </span>
          ) : null}
        </span>
        {trailing}
      </Link>
    </li>
  );
}

