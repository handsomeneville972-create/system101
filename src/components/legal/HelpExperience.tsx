"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  Link as LinkIcon,
  Minus,
  Plus,
  Search,
  X,
} from "lucide-react";
import { LegalNav } from "@/components/legal/LegalNav";
import { LegalFooter } from "@/components/legal/LegalFooter";
import { ReadingProgress } from "@/components/legal/ReadingProgress";
import { SupportCard } from "@/components/legal/SupportCard";
import { PassRuleVisual } from "@/components/legal/PassRuleVisual";
import { SectionReveal } from "@/components/legal/SectionReveal";
import { HelpTower } from "@/components/legal/HelpTower";
import { HelpSignpost } from "@/components/legal/HelpSignpost";
import { prefersReducedMotion, scrollToLegalSection } from "@/lib/legal/animation";
import {
  helpDocument,
  helpPopular,
  helpRoutes,
  helpSections,
  type HelpQuestion,
  type HelpRoute,
  type HelpSection,
} from "@/content/legal/help";

/* --------------------------------- helpers -------------------------------- */

function matches(question: { question: string; keywords: string[] }, needle: string): boolean {
  if (!needle) return true;
  const haystack = `${question.question} ${question.keywords.join(" ")}`.toLowerCase();
  return haystack.includes(needle);
}

function AnswerText({
  text,
  onJump,
}: {
  text: string;
  onJump: (sectionId: string) => void;
}) {
  const parts: React.ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const label = match[1];
    const href = match[2];
    const key = `${href}-${match.index}`;
    if (href.startsWith("#")) {
      parts.push(
        <a
          key={key}
          href={href}
          className="help-inline-link"
          onClick={(event) => {
            event.preventDefault();
            onJump(href.slice(1));
          }}
        >
          {label}
        </a>,
      );
    } else {
      parts.push(
        <Link key={key} href={href} className="help-inline-link">
          {label}
        </Link>,
      );
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return <>{parts}</>;
}

/* ----------------------------- route checkpoints --------------------------- */

function RouteCard({
  route,
  index,
  onPick,
}: {
  route: HelpRoute;
  index: number;
  onPick: (sectionId: string) => void;
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const dotsRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let frame = 0;
    let visible = false;
    const startTime = performance.now();

    const paint = (time: number) => {
      dotsRef.current.forEach((dot, j) => {
        if (!dot) return;
        const value = 0.25 + 0.75 * Math.max(0, Math.sin(time * 2 - j * 0.6));
        dot.style.opacity = value.toFixed(3);
      });
    };

    const start = () => {
      if (prefersReducedMotion()) {
        dotsRef.current.forEach((dot) => {
          if (dot) dot.style.opacity = "1";
        });
        return;
      }
      window.cancelAnimationFrame(frame);
      const tick = (now: number) => {
        if (!visible) return;
        paint((now - startTime) / 1000);
        frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === "undefined") {
      visible = true;
      start();
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else window.cancelAnimationFrame(frame);
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <SectionReveal index={index} className="help-route-reveal">
      <button
        ref={ref}
        type="button"
        className="help-route-card"
        onClick={() => onPick(route.sectionId)}
        aria-label={`Route ${route.key}: ${route.title}. Read the section.`}
      >
        <span className="help-route-head">
          <span className="help-route-key">ROUTE {route.key}</span>
          <span className="help-route-octagon" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="26" height="26">
              <polygon
                points="10,2 22,2 30,10 30,22 22,30 10,30 2,22 2,10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.1"
              />
              <text x="16" y="21" textAnchor="middle" className="help-route-mark">
                ?
              </text>
            </svg>
          </span>
        </span>
        <span className="help-route-title">{route.line}</span>
        <span className="help-route-track" aria-hidden="true">
          <span className="help-route-dash" />
          <span className="help-route-dots">
            {Array.from({ length: route.checkpoints }).map((_, j) => (
              <span
                key={j}
                ref={(element) => {
                  dotsRef.current[j] = element;
                }}
                className="help-route-dot"
              />
            ))}
          </span>
        </span>
      </button>
    </SectionReveal>
  );
}

/* -------------------------------- accordion -------------------------------- */

function QuestionAccordion({
  id,
  question,
  answer,
  open,
  onToggle,
  onJump,
  delayIndex = 0,
  animateIn = false,
}: {
  id: string;
  question: string;
  answer: string;
  open: boolean;
  onToggle: () => void;
  onJump: (sectionId: string) => void;
  delayIndex?: number;
  animateIn?: boolean;
}) {
  return (
    <div
      id={id}
      className={`help-q${open ? " is-open" : ""}${animateIn ? " is-filtered" : ""}`}
      style={animateIn ? { animationDelay: `${Math.min(delayIndex, 6) * 30}ms` } : undefined}
    >
      <h3 className="help-q-heading">
        <button
          type="button"
          className="help-q-button"
          aria-expanded={open}
          aria-controls={`${id}-answer`}
          onClick={onToggle}
        >
          <span className="help-q-text">{question}</span>
          <span className="help-q-plus" aria-hidden="true">
            <span className="help-q-plus-icon">
              {open ? <Minus size={15} /> : <Plus size={15} />}
            </span>
          </span>
        </button>
        <a
          href={`#${id}`}
          className="help-q-anchor"
          aria-label={`Open and link to: ${question}`}
          onClick={(event) => {
            event.preventDefault();
            if (!open) onToggle();
            window.history.replaceState(null, "", `#${id}`);
            window.setTimeout(() => scrollToLegalSection(id, { updateHash: false }), 0);
          }}
        >
          <LinkIcon size={13} aria-hidden="true" />
        </a>
      </h3>
      <div
        id={`${id}-answer`}
        className="help-a-wrap"
        role="region"
        aria-labelledby={`${id}-label`}
      >
        <span id={`${id}-label`} className="sr-only">
          {question}
        </span>
        <div className="help-a-inner">
          <p className="help-a">
            <AnswerText text={answer} onJump={onJump} />
          </p>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- section --------------------------------- */

function HelpSectionBlock({
  section,
  questions,
  openIds,
  onToggle,
  onJump,
  needle,
}: {
  section: HelpSection;
  questions: HelpQuestion[];
  openIds: string[];
  onToggle: (id: string) => void;
  onJump: (sectionId: string) => void;
  needle: string;
}) {
  return (
    <section
      id={section.id}
      className="help-section"
      aria-labelledby={`${section.id}-title`}
    >
      <SectionReveal index={0}>
        <div className="help-section-head">
          <span className="help-section-octagon" aria-hidden="true">
            <svg viewBox="0 0 48 48" className="help-section-octagon-shape">
              <polygon
                points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
              />
            </svg>
            <span className="help-section-octagon-text">
              {String(section.number).padStart(2, "0")}
            </span>
          </span>
          <div className="help-section-titles">
            <h2 id={`${section.id}-title`} data-legal-heading tabIndex={-1} className="help-section-title">
              {section.title}
            </h2>
            <p className="help-section-short">{section.inShort}</p>
          </div>
        </div>
        <div className="help-section-dimension" aria-hidden="true">
          <span />
        </div>
      </SectionReveal>

      <div key={needle ? `${section.id}-${needle}` : section.id} className="help-questions">
        {section.id === "signals-and-voting" ? <PassRuleVisual /> : null}
        {questions.map((question, index) => (
          <QuestionAccordion
            key={question.id}
            id={question.id}
            question={question.question}
            answer={question.answer}
            open={openIds.includes(question.id)}
            onToggle={() => onToggle(question.id)}
            onJump={onJump}
            delayIndex={index}
            animateIn={Boolean(needle)}
          />
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------- page ---------------------------------- */

export function HelpExperience({ year }: { year: number }) {
  const [query, setQuery] = useState("");
  const [popularOpen, setPopularOpen] = useState<string | null>(null);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [activeSection, setActiveSection] = useState<string>(helpSections[0].id);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const yRef = useRef(0);

  const needle = query.trim().toLowerCase();

  const filteredPopular = useMemo(
    () => helpPopular.filter((item) => matches(item, needle)),
    [needle],
  );

  const filteredSections = useMemo(
    () =>
      helpSections
        .map((section) => ({
          section,
          questions: section.questions.filter((question) => matches(question, needle)),
        }))
        .filter((entry) => entry.questions.length > 0),
    [needle],
  );

  const resultCount =
    filteredPopular.length +
    filteredSections.reduce((total, entry) => total + entry.questions.length, 0);

  const visibleSectionIds = useMemo(
    () => filteredSections.map((entry) => entry.section.id),
    [filteredSections],
  );

  const sectionLabel = (sectionId: string) =>
    helpSections.find((section) => section.id === sectionId)?.title ?? "";

  /* scroll spy */
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = helpSections[0].id;
      for (const section of helpSections) {
        const node = document.getElementById(section.id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= 140) current = section.id;
      }
      setActiveSection((previous) => (previous === current ? previous : current));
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
  }, []);

  /* TOC moving indicator: y_next = y + (target - y) * 0.18 per frame */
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
      yRef.current += delta * 0.18;
      indicator.style.transform = `translate3d(0, ${yRef.current}px, 0)`;
      frame = window.requestAnimationFrame(step);
    };
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    moveIndicator(activeSection, true);
    const onResize = () => moveIndicator(activeSection, true);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeSection, moveIndicator]);

  useEffect(() => {
    moveIndicator(activeSection, true);
  }, [needle, activeSection, moveIndicator]);

  const goToSection = useCallback((sectionId: string) => {
    scrollToLegalSection(sectionId);
    window.history.replaceState(null, "", `#${sectionId}`);
  }, []);

  /* deep link: hash opens the matching question accordion, then scrolls */
  useEffect(() => {
    let timer = 0;
    const openFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) return;
      const popular = helpPopular.find((item) => item.id === hash);
      const section = helpSections.find((item) => item.id === hash);
      const question = helpSections
        .flatMap((item) => item.questions)
        .find((item) => item.id === hash);
      if (!popular && !section && !question) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (popular) setPopularOpen(popular.id);
        if (question) {
          setOpenIds((current) =>
            current.includes(question.id) ? current : [...current, question.id],
          );
        }
        const target = popular?.id ?? question?.id ?? section?.id;
        if (target) scrollToLegalSection(target, { updateHash: false, focus: false });
      }, 120);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && query) {
        setQuery("");
        (mobileSearchRef.current ?? searchRef.current)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [query]);

  const toggleFull = (id: string) =>
    setOpenIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );

  const clearSearch = (ref: React.RefObject<HTMLInputElement | null>) => {
    setQuery("");
    ref.current?.focus();
  };

  const sectionForPopular = (sectionId: string) => {
    const section = helpSections.find((item) => item.id === sectionId);
    return section ? `Read ${section.title}` : "Read the section";
  };

  const activeIndex = Math.max(
    0,
    helpSections.findIndex((item) => item.id === activeSection),
  );

  const searchInput = (mobile: boolean) => (
    <label className={`legal-search help-search${mobile ? " help-mobile-search" : ""}`}>
      <Search size={16} strokeWidth={1.7} className="legal-search-icon" aria-hidden="true" />
      <input
        ref={mobile ? mobileSearchRef : searchRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search help"
        aria-label="Search help"
        className="legal-search-input"
      />
      {query ? (
        <button
          type="button"
          aria-label="Clear help search"
          className="legal-search-clear"
          onClick={() => clearSearch(mobile ? mobileSearchRef : searchRef)}
        >
          <X size={14} aria-hidden="true" />
        </button>
      ) : null}
    </label>
  );

  const tocList = (variant: "desktop" | "mobile") => (
    <div className={variant === "desktop" ? "legal-toc-scroll" : undefined}>
      <div className={variant === "desktop" ? "legal-toc-track" : "help-toc-track-mobile"}>
        {variant === "desktop" ? (
          <span className="legal-toc-indicator" ref={indicatorRef} aria-hidden="true" />
        ) : null}
        <ul className="legal-toc-list" ref={variant === "desktop" ? listRef : undefined}>
          {visibleSectionIds.length === 0 ? (
            <li className="legal-toc-empty">No sections match this search.</li>
          ) : (
            visibleSectionIds.map((sectionId) => {
              const section = helpSections.find((item) => item.id === sectionId);
              if (!section) return null;
              const active = activeSection === section.id;
              return (
                <li key={section.id}>
                  <a
                    ref={
                      variant === "desktop"
                        ? (node) => {
                            linkRefs.current[section.id] = node;
                          }
                        : undefined
                    }
                    href={`#${section.id}`}
                    aria-current={active ? "location" : undefined}
                    className={`legal-toc-link${active ? " is-active" : ""}`}
                    onClick={(event) => {
                      event.preventDefault();
                      const details = event.currentTarget.closest("details") as HTMLDetailsElement | null;
                      if (details) details.open = false;
                      window.requestAnimationFrame(() => goToSection(section.id));
                    }}
                  >
                    <span className="legal-toc-number" aria-hidden="true">
                      {String(section.number).padStart(2, "0")}
                    </span>
                    <span>{section.title}</span>
                  </a>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );

  const crossLink = (
    <p className="legal-crosslink">
      Read the <Link href="/legal/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link> for more detail.
    </p>
  );

  return (
    <div className="legal-shell help-shell">
      <ReadingProgress />
      <div className="legal-blueprint-grid" aria-hidden="true" />
      <div className="legal-frame help-frame">
        <aside className="legal-sidebar-left legal-mobile-header">
          <LegalNav activeId="help" geometry="stairs" />
        </aside>

        <div className="legal-body help-body">
          <div className="legal-columns help-columns">
            <main className="legal-center help-center">
              <div className="help-mobile-rail">
                {searchInput(true)}
                {needle ? (
                  <p className="help-result-count" role="status">
                    {resultCount} {resultCount === 1 ? "answer" : "answers"} found
                  </p>
                ) : null}
                <details className="legal-toc-mobile help-mobile-toc">
                  <summary className="legal-toc-mobile-summary">
                    <span>On this page</span>{" "}
                    <span className="legal-toc-mobile-count">
                      {visibleSectionIds.length} of {helpSections.length} sections
                    </span>
                  </summary>
                  <nav aria-label="On this page" className="legal-toc-mobile-body">
                    {tocList("mobile")}
                    <div className="legal-toc-updated">
                      <span>Last updated</span>
                      <strong>{helpDocument.lastUpdated}</strong>
                    </div>
                    <div className="help-mobile-signpost">
                      <HelpSignpost activeIndex={activeIndex} />
                    </div>
                    {crossLink}
                  </nav>
                </details>
              </div>

              <nav className="legal-breadcrumb" aria-label="Breadcrumb">
                <Link href="/">De&apos;System</Link>
                <span aria-hidden="true">/</span>
                <Link href="/legal/terms">Legal</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Help</span>
              </nav>

              <header className="legal-header help-header">
                <div className="help-title-row">
                  <h1 className="legal-title help-title">{helpDocument.title}</h1>
                  <p className="legal-updated-pill help-date-pill">
                    <Calendar size={12} aria-hidden="true" />
                    Last updated {helpDocument.lastUpdated}
                  </p>
                </div>
                <p className="legal-lede help-lede">{helpDocument.intro}</p>
              </header>

              <aside className="legal-hero-summary help-inshort" aria-label="In short">
                <span className="legal-hero-summary-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48" width="42" height="42">
                    <polygon
                      points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9.2 8.6a2.8 2.8 0 1 1 3.9 2.6c-.9.4-1.1.9-1.1 1.8" />
                    <circle cx="12" cy="16.6" r="0.9" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <div className="legal-hero-summary-copy">
                  <p className="legal-hero-summary-label">In short</p>
                  <p className="legal-hero-summary-text">{helpDocument.inShort}</p>
                </div>
              </aside>

              <section className="help-tower-card" aria-labelledby="help-tower-heading">
                <h2 id="help-tower-heading" className="sr-only">
                  FIG. 01 Help tower
                </h2>
                <HelpTower onPick={goToSection} activeSection={activeSection} />
              </section>

              <div className="help-route-grid" role="list">
                {helpRoutes.map((route, index) => (
                  <RouteCard key={route.key} route={route} index={index} onPick={goToSection} />
                ))}
              </div>

              {resultCount === 0 && needle ? (
                <>
                  <div className="help-empty" role="status">
                    <span className="help-empty-icon" aria-hidden="true">
                      <svg viewBox="0 0 48 48" width="44" height="44">
                        <polygon
                          points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.1"
                        />
                      </svg>
                      <span>?</span>
                    </span>
                    <p className="help-empty-title">No answers found</p>
                    <p className="help-empty-copy">
                      Try signal, password, room, app or billing.
                    </p>
                    <button
                      type="button"
                      className="help-empty-clear"
                      onClick={() => setQuery("")}
                    >
                      Clear search
                    </button>
                  </div>
                  <SupportCard
                    title="Still stuck?"
                    copy="Email us with your account email, the page or Guild link and screenshots. Never send your password or payment PIN."
                  />
                </>
              ) : (
                <>
                  <section className="help-popular" aria-labelledby="help-popular-heading">
                    <div className="help-popular-head">
                      <h2 id="help-popular-heading" className="help-popular-title">
                        Popular questions
                      </h2>
                      <p className="help-popular-sub">
                        Short answers. Each one links to the full section.
                      </p>
                    </div>
                    {filteredPopular.length > 0 ? (
                      <div key={needle ? `popular-${needle}` : "popular"} className="help-questions">
                        {filteredPopular.map((item, index) => {
                          const open = popularOpen === item.id;
                          return (
                            <div
                              key={item.id}
                              id={item.id}
                              className={`help-q help-popular-q${open ? " is-open" : ""}${needle ? " is-filtered" : ""}`}
                              style={needle ? { animationDelay: `${Math.min(index, 6) * 30}ms` } : undefined}
                            >
                              <h3 className="help-q-heading">
                                <button
                                  type="button"
                                  className="help-q-button"
                                  aria-expanded={open}
                                  aria-controls={`${item.id}-answer`}
                                  onClick={() =>
                                    setPopularOpen((current) => (current === item.id ? null : item.id))
                                  }
                                >
                                  <span className="help-q-text">{item.question}</span>
                                  <span className="help-q-plus" aria-hidden="true">
                                    <span className="help-q-plus-icon">
                                      {open ? <Minus size={15} /> : <Plus size={15} />}
                                    </span>
                                  </span>
                                </button>
                                <a
                                  href={`#${item.id}`}
                                  className="help-q-anchor"
                                  aria-label={`Open and link to: ${item.question}`}
                                  onClick={(event) => {
                                    event.preventDefault();
                                    setPopularOpen(item.id);
                                    window.history.replaceState(null, "", `#${item.id}`);
                                    window.setTimeout(
                                      () => scrollToLegalSection(item.id, { updateHash: false }),
                                      0,
                                    );
                                  }}
                                >
                                  <LinkIcon size={13} aria-hidden="true" />
                                </a>
                              </h3>
                              <div
                                id={`${item.id}-answer`}
                                className="help-a-wrap"
                                role="region"
                                aria-labelledby={`${item.id}-label`}
                              >
                                <span id={`${item.id}-label`} className="sr-only">
                                  {item.question}
                                </span>
                                <div className="help-a-inner">
                                  <p className="help-a">
                                    <AnswerText text={item.answer} onJump={goToSection} />
                                  </p>
                                  <button
                                    type="button"
                                    className="help-popular-more"
                                    onClick={() => goToSection(item.sectionId)}
                                  >
                                    {sectionForPopular(item.sectionId)}
                                    <ArrowUpRight size={13} aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </section>

                  <section className="help-overview" aria-labelledby="help-overview-heading">
                    <h2 id="help-overview-heading" className="sr-only">
                      Sections
                    </h2>
                    <div className="help-overview-grid">
                      {filteredSections.map(({ section }, index) => (
                        <SectionReveal key={section.id} index={index} className="help-overview-item">
                          <button
                            type="button"
                            className="help-overview-card"
                            onClick={() => goToSection(section.id)}
                            aria-label={`Read ${section.title}`}
                          >
                            <svg
                              className="help-card-border"
                              viewBox="0 0 100 100"
                              preserveAspectRatio="none"
                              aria-hidden="true"
                            >
                              <rect
                                x="0.6"
                                y="0.6"
                                width="98.8"
                                height="98.8"
                                rx="6"
                                pathLength={1}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1"
                              />
                            </svg>
                            <span className="help-overview-number" aria-hidden="true">
                              {String(section.number).padStart(2, "0")}
                            </span>
                            <span className="help-overview-copy">
                              <span className="help-overview-title">{section.title}</span>
                              <span className="help-overview-desc">{section.overview}</span>
                            </span>
                            <ArrowUpRight size={16} className="help-overview-arrow" aria-hidden="true" />
                          </button>
                        </SectionReveal>
                      ))}
                    </div>
                  </section>

                  <div key={needle ? `sections-${needle}` : "sections"} className="help-sections">
                    {filteredSections.map(({ section, questions }) => (
                      <HelpSectionBlock
                        key={section.id}
                        section={section}
                        questions={questions}
                        openIds={openIds}
                        onToggle={toggleFull}
                        onJump={goToSection}
                        needle={needle}
                      />
                    ))}
                  </div>

                  <SupportCard
                    title="Still stuck?"
                    copy="Email us with your account email, the page or Guild link and screenshots. Never send your password or payment PIN."
                  />
                </>
              )}

              <div className="legal-footer-wrap help-footer-wrap">
                <LegalFooter
                  version={helpDocument.version}
                  lastUpdated={helpDocument.lastUpdated}
                  year={year}
                  documentLabel="Help"
                />
              </div>
            </main>

            <aside className="legal-sidebar-right help-rail">
              <div className="legal-right-rail">
                {searchInput(false)}
                {needle ? (
                  <p className="help-result-count" role="status">
                    {resultCount} {resultCount === 1 ? "answer" : "answers"} found
                  </p>
                ) : null}

                <section className="legal-toc-card help-toc-card" aria-label="On this page">
                  <div className="legal-toc-card-head">
                    <h2 className="legal-toc-heading">On this page</h2>
                    <p className="legal-toc-count">
                      {visibleSectionIds.length} of {helpSections.length} sections
                    </p>
                  </div>
                  {tocList("desktop")}
                  <div className="legal-toc-updated">
                    <span>Last updated</span>
                    <strong>{helpDocument.lastUpdated}</strong>
                  </div>
                </section>

                <section className="legal-brand-card help-brand-card" aria-label="About De'System">
                  <div className="legal-brand-card-copy">
                    <h2 className="legal-brand-card-title">De&apos;System</h2>
                    <p>
                      Answers first.
                      <br />
                      Support when you need it.
                    </p>
                  </div>
                  <div className="legal-brand-card-geometry">
                    <HelpSignpost activeIndex={activeIndex} />
                  </div>
                </section>

                {crossLink}
              </div>
            </aside>
          </div>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {sectionLabel(activeSection)} section in view
      </span>
    </div>
  );
}
