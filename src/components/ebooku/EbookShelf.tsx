"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export function EbookShelf({
  title,
  subtitle,
  actionHref,
  actionLabel = "See all",
  children,
}: {
  title: string;
  subtitle?: string;
  actionHref?: string;
  actionLabel?: string;
  children: ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const update = useCallback(() => {
    const node = scrollerRef.current;
    if (!node) return;
    setCanLeft(node.scrollLeft > 4);
    setCanRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const node = scrollerRef.current;
    if (!node) return;
    node.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [update, children]);

  const scrollBy = (direction: -1 | 1) => {
    const node = scrollerRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * Math.max(240, node.clientWidth * 0.72), behavior: "smooth" });
  };

  return (
    <section aria-label={title} className="mt-5">
      <div className="mb-2.5 flex items-end justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold tracking-tight text-white">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">{subtitle}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label={`Scroll ${title} left`}
            disabled={!canLeft}
            onClick={() => scrollBy(-1)}
            className="hidden h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-30 md:inline-flex"
          >
            <ChevronLeft size={15} aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Scroll ${title} right`}
            disabled={!canRight}
            onClick={() => scrollBy(1)}
            className="hidden h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-30 md:inline-flex"
          >
            <ChevronRight size={15} aria-hidden />
          </button>
          {actionHref ? (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-bold text-[var(--silver)] transition hover:text-white"
            >
              {actionLabel} <ArrowRight size={12} aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
      <div
        ref={scrollerRef}
        className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1.5"
      >
        {children}
      </div>
    </section>
  );
}
