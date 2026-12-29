"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import {
  LEGAL_MOTION,
  prefersReducedMotion,
  scrollToLegalSection,
} from "@/lib/legal/animation";
import { CompassRose } from "@/components/legal/CompassRose";
import { OctagonConstruction } from "@/components/legal/OctagonConstruction";
import { VaultDial } from "@/components/legal/VaultDial";

export type TocItem = {
  id: string;
  title: string;
  number?: number;
};

function useActiveSection(items: TocItem[]) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = items[0]?.id ?? "";
      const mobile =
        window.matchMedia?.("(max-width: 820px)").matches ?? window.innerWidth <= 820;
      const offset = mobile ? 170 : 88;
      for (const item of items) {
        const element = document.getElementById(item.id);
        if (!element) continue;
        if (element.getBoundingClientRect().top <= offset) current = item.id;
      }
      setActiveId((previous) => (previous === current ? previous : current));
    };
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [items]);

  return activeId;
}

export function TableOfContents({
  items,
  variant = "desktop",
  lastUpdated,
  searchPlaceholder = "Search terms...",
  brandVariant = "terms",
}: {
  items: TocItem[];
  variant?: "desktop" | "mobile";
  lastUpdated?: string;
  searchPlaceholder?: string;
  brandVariant?: "terms" | "privacy" | "about";
}) {
  const [query, setQuery] = useState("");
  const activeId = useActiveSection(items);
  const listRef = useRef<HTMLUListElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const yRef = useRef(0);
  const detailsRef = useRef<HTMLDetailsElement | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => item.title.toLowerCase().includes(needle));
  }, [items, query]);

  const sectionCount = useMemo(
    () => items.filter((item) => typeof item.number === "number").length,
    [items],
  );

  const activeIndex = useMemo(() => {
    const index = items.findIndex((item) => item.id === activeId);
    return Math.max(0, index);
  }, [activeId, items]);

  const moveIndicator = useCallback((targetId: string, immediate = false) => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    const link = linkRefs.current[targetId];
    if (!list || !indicator) return;
    if (!link) {
      indicator.style.opacity = "0";
      return;
    }
    indicator.style.opacity = "1";
    const listTop = list.getBoundingClientRect().top;
    const linkRect = link.getBoundingClientRect();
    const target = linkRect.top - listTop + linkRect.height / 2 - 6;
    if (prefersReducedMotion() || immediate) {
      yRef.current = target;
      indicator.style.transform = `translate3d(0, ${target}px, 0)`;
      return;
    }
    let frame = 0;
    const step = () => {
      frame = 0;
      const delta = target - yRef.current;
      if (Math.abs(delta) < 0.5) {
        yRef.current = target;
        indicator.style.transform = `translate3d(0, ${target}px, 0)`;
        return;
      }
      yRef.current += delta * LEGAL_MOTION.tocLerp;
      indicator.style.transform = `translate3d(0, ${yRef.current}px, 0)`;
      frame = window.requestAnimationFrame(step);
    };
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    if (variant !== "desktop") return;
    const id = window.requestAnimationFrame(() => moveIndicator(activeId, true));
    const onResize = () => moveIndicator(activeId, true);
    const link = linkRefs.current[activeId];
    const container = listRef.current?.closest(".legal-right-rail") as HTMLElement | null;
    if (link && container) {
      const linkRect = link.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const padding = 12;
      if (linkRect.top < containerRect.top + padding) {
        container.scrollTop -= containerRect.top + padding - linkRect.top;
      } else if (linkRect.bottom > containerRect.bottom - padding) {
        container.scrollTop += linkRect.bottom - (containerRect.bottom - padding);
      }
    }
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("resize", onResize);
    };
  }, [activeId, moveIndicator, variant, filtered]);

  useEffect(() => {
    if (variant !== "desktop") return;
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash || !items.some((item) => item.id === hash)) return;
    const timer = window.setTimeout(() => {
      scrollToLegalSection(hash, { updateHash: false, focus: false });
      moveIndicator(hash, true);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [items, moveIndicator, variant]);

  const follow = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    if (variant === "mobile" && detailsRef.current) {
      detailsRef.current.open = false;
      // Wait for the collapsed contents to reflow before measuring the target.
      window.requestAnimationFrame(() => scrollToLegalSection(id));
      return;
    }
    scrollToLegalSection(id);
  };

  const search = (
    <label className="legal-search">
      <Search size={16} strokeWidth={1.7} className="legal-search-icon" aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        className="legal-search-input"
      />
      {query ? (
        <button
          type="button"
          aria-label="Clear section search"
          className="legal-search-clear"
          onClick={() => setQuery("")}
        >
          <X size={14} aria-hidden="true" />
        </button>
      ) : null}
    </label>
  );

  const list = (
    <ul className="legal-toc-list" ref={variant === "desktop" ? listRef : undefined}>
      {filtered.length === 0 ? (
        <li className="legal-toc-empty">No sections match “{query.trim()}”.</li>
      ) : (
        filtered.map((item) => (
          <li key={item.id}>
            <a
              ref={
                variant === "desktop"
                  ? (node) => {
                      linkRefs.current[item.id] = node;
                    }
                  : undefined
              }
              href={`#${item.id}`}
              aria-current={activeId === item.id ? "location" : undefined}
              onClick={(event) => follow(event, item.id)}
              className={`legal-toc-link${activeId === item.id ? " is-active" : ""}`}
            >
              {typeof item.number === "number" ? (
                <span className="legal-toc-number">
                  {String(item.number).padStart(2, "0")}
                </span>
              ) : (
                <span className="legal-toc-bullet" aria-hidden="true" />
              )}
              <span>{item.title}</span>
            </a>
          </li>
        ))
      )}
    </ul>
  );

  if (variant === "mobile") {
    return (
      <div className="legal-mobile-toc">
        {search}
        <details className="legal-toc-mobile" ref={detailsRef}>
          <summary className="legal-toc-mobile-summary">
            <span>On this page</span>{" "}
            <span className="legal-toc-mobile-count">{sectionCount} sections</span>
          </summary>
          <nav aria-label="On this page" className="legal-toc-mobile-body">
            {list}
            {lastUpdated ? (
              <p className="legal-toc-mobile-updated">
                Last updated <strong>{lastUpdated}</strong>
              </p>
            ) : null}
          </nav>
        </details>
      </div>
    );
  }

  return (
    <div className="legal-right-rail">
      {search}

      <section className="legal-toc-card" aria-label="On this page">
        <div className="legal-toc-card-head">
          <h2 className="legal-toc-heading">On this page</h2>
          <p className="legal-toc-count">
            {query.trim()
              ? `${filtered.length} of ${sectionCount} sections`
              : `${sectionCount} sections`}
          </p>
        </div>
        <div className="legal-toc-scroll">
          <div className="legal-toc-track">
            <span
              className="legal-toc-indicator"
              ref={indicatorRef}
              aria-hidden="true"
            />
            {list}
          </div>
        </div>
        {lastUpdated ? (
          <div className="legal-toc-updated">
            <span>Last updated</span>
            <strong>{lastUpdated}</strong>
          </div>
        ) : null}
      </section>

      <section
        className={`legal-brand-card legal-brand-card--${brandVariant}`}
        aria-label="About De'System"
      >
        <div className="legal-brand-card-copy">
          <h2 className="legal-brand-card-title">De&apos;System</h2>
          <p>
            {brandVariant === "privacy" ? (
              <>
                Your data, your network.
                <br />
                No sale. No tracking.
              </>
            ) : brandVariant === "about" ? (
              <>
                Fair votes.
                <br />
                Organised guilds.
                <br />
                Your network.
              </>
            ) : (
              <>
                Your network, your rules.
                <br />
                Fair votes. Your content.
              </>
            )}
          </p>
        </div>
        <div className="legal-brand-card-geometry" aria-hidden="true">
          {brandVariant === "privacy" ? (
            <VaultDial />
          ) : brandVariant === "about" ? (
            <CompassRose activeIndex={activeIndex} />
          ) : (
            <OctagonConstruction />
          )}
        </div>
      </section>

      <p className="legal-crosslink">
        Read the <Link href="/legal/terms">Terms</Link> and{" "}
        <Link href="/privacy">Privacy Policy</Link> for more detail.
      </p>
    </div>
  );
}
