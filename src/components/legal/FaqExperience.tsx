"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, Check, Copy, Mail, Minus, Plus, Search, X } from "lucide-react";
import { LegalNav } from "@/components/legal/LegalNav";
import { LegalFooter } from "@/components/legal/LegalFooter";
import { ReadingProgress } from "@/components/legal/ReadingProgress";
import { SupportCard } from "@/components/legal/SupportCard";
import { scrollToLegalSection } from "@/lib/legal/animation";
import {
  faqBays,
  faqDocument,
  faqRemainingWindows,
  faqSections,
  type FaqQuestion,
  type FaqSection,
} from "@/content/legal/faq";

/* --------------------------------- helpers -------------------------------- */

function matches(question: FaqQuestion, needle: string): boolean {
  if (!needle) return true;
  const haystack = `${question.question} ${question.answer} ${question.keywords.join(" ")}`.toLowerCase();
  return haystack.includes(needle);
}

function AnswerText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    parts.push(
      <Link key={`${match[2]}-${match.index}`} href={match[2]} className="faq-inline-link">
        {match[1]}
      </Link>,
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return <>{parts}</>;
}

/* ------------------------------- the facade ------------------------------- */

const WINDOW_W = 52;
const WINDOW_H = 44;

function windowPath(x: number, y: number): string {
  return `M${x} ${y + WINDOW_H} L${x} ${y + 16} Q${x} ${y - 2} ${x + WINDOW_W / 2} ${y - 6} Q${x + WINDOW_W} ${y - 2} ${x + WINDOW_W} ${y + 16} L${x + WINDOW_W} ${y + WINDOW_H} Z`;
}

const WINDOW_ORIGIN_X = 236;
const WINDOW_ORIGIN_Y = 68;
const COL_STEP = 78;
const ROW_STEP = 74;

function windowXY(row: number, column: number): { x: number; y: number } {
  return {
    x: WINDOW_ORIGIN_X + column * COL_STEP,
    y: WINDOW_ORIGIN_Y + row * ROW_STEP,
  };
}

const ALL_WINDOWS: [number, number][] = [0, 1, 2].flatMap((row) =>
  [0, 1, 2, 3, 4].map((column) => [row, column] as [number, number]),
);

function QuestionFacade({
  activeSection,
  onPick,
}: {
  activeSection: string;
  onPick: (sectionId: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setDrawn(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setDrawn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const groups = [...faqBays.map((bay) => [{ sectionId: bay.sectionId, windows: bay.windows }, bay.key] as const),
    ...faqRemainingWindows.map((item) => [{ sectionId: item.sectionId, windows: item.windows }, ""] as const)];

  const dimmed = (sectionId: string) =>
    hovered !== null && hovered !== sectionId && hovered !== "doorway";

  const doorwayActive = hovered === "doorway";

  return (
    <svg
      ref={ref}
      viewBox="0 0 860 372"
      className={`faq-facade${drawn ? " is-drawn" : ""}`}
      role="group"
      aria-label="Question facade diagram. Choose a window group to jump to its answers."
    >
      {/* registration marks */}
      <g stroke="#444" strokeWidth="1">
        <path d="M14 20h10M14 20v10" />
        <path d="M846 20h-10M846 20v10" />
        <path d="M14 352h10M14 352v-10" />
        <path d="M846 352h-10M846 352v-10" />
      </g>

      <g className="faq-facade-blueprint">
        <text x="20" y="26" className="faq-facade-label">FIG. 01 — QUESTION FACADE</text>
        <text x="700" y="26" className="faq-facade-label" textAnchor="end">ELEVATION</text>
        <text x="20" y="356" className="faq-facade-label">SCALE 1:200</text>
        <text x="700" y="356" className="faq-facade-label" textAnchor="end">DE&apos;SYSTEM, FAQ SECTION</text>
      </g>

      <g className="faq-facade-draw">
        {/* roof and pediment */}
        <path d={`M186 50 H674`} stroke="#EDEDED" strokeWidth="1.5" fill="none" />
        <path d="M370 50 L430 30 L490 50" stroke="#EDEDED" strokeWidth="1.5" fill="none" />
        <path d="M182 58 H678" stroke="#9A9A9A" strokeWidth="1" fill="none" />
        <line x1="430" y1="30" x2="430" y2="50" stroke="#9A9A9A" strokeWidth="1" />

        {/* columns */}
        {[0, 1, 2, 3, 4, 5].map((index) => {
          const x = 214 + index * 78;
          return (
            <line
              key={index}
              x1={x}
              y1="58"
              x2={x}
              y2="292"
              stroke="#8C8C8C"
              strokeWidth="1"
            />
          );
        })}

        {/* floor lines */}
        {[96, 170, 244].map((y) => (
          <line key={y} x1="214" y1={y + 26} x2="604" y2={y + 26} stroke="#7E7E7E" strokeWidth="1" />
        ))}

        {/* ground line + hatch */}
        <line x1="186" y1="292" x2="674" y2="292" stroke="#EDEDED" strokeWidth="1.5" />
        {Array.from({ length: 24 }).map((_, index) => (
          <line
            key={index}
            x1={196 + index * 20}
            y1="292"
            x2={190 + index * 20}
            y2="302"
            stroke="#6E6E6E"
            strokeWidth="1"
          />
        ))}
      </g>

      {/* windows */}
      {ALL_WINDOWS.map(([row, column]) => {
        const { x, y } = windowXY(row, column);
        const sectionId =
          groups.find(([group]) => group.windows.some(([r, c]) => r === row && c === column))?.[0]
            .sectionId ?? "";
        const highlight =
          hovered === sectionId || (hovered === null && activeSection === sectionId);
        return (
          <g
            key={`${row}-${column}`}
            className={`faq-window${highlight ? " is-lit" : ""}${dimmed(sectionId) ? " is-dim" : ""}`}
            onClick={() => sectionId && onPick(sectionId)}
            onKeyDown={(event) => {
              if ((event.key === "Enter" || event.key === " ") && sectionId) {
                event.preventDefault();
                onPick(sectionId);
              }
            }}
            onMouseEnter={() => setHovered(sectionId)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(sectionId)}
            onBlur={() => setHovered(null)}
            role="button"
            tabIndex={0}
            aria-label={`Go to ${sectionId} questions`}
          >
            <path d={windowPath(x, y)} className="faq-window-outer" />
            <path
              d={`M${x + 7} ${y + WINDOW_H} L${x + 7} ${y + 19} Q${x + 7} ${y + 6} ${x + WINDOW_W / 2} ${y + 3} Q${x + WINDOW_W - 7} ${y + 6} ${x + WINDOW_W - 7} ${y + 19} L${x + WINDOW_W - 7} ${y + WINDOW_H}`}
              className="faq-window-inner"
            />
            <text
              x={x + WINDOW_W / 2}
              y={y + WINDOW_H - 12}
              className="faq-window-mark"
              textAnchor="middle"
            >
              ?
            </text>
          </g>
        );
      })}

      {/* doorway */}
      <g
        className={`faq-doorway${doorwayActive ? " is-active" : ""}`}
        onClick={() => onPick("verified")}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onPick("verified");
          }
        }}
        onMouseEnter={() => setHovered("doorway")}
        onMouseLeave={() => setHovered(null)}
        role="button"
        tabIndex={0}
        aria-label="Go to the first FAQ section"
      >
        <path
          d="M394 292 L394 210 Q394 190 430 184 Q466 190 466 210 L466 292"
          className="faq-doorway-arch"
        />
        <line x1="430" y1="196" x2="430" y2="292" className="faq-doorway-arch" />
        <text x="430" y="310" textAnchor="middle" className="faq-facade-label">
          ANSWERS
        </text>
        <polygon
          points="430,168 439,173 439,183 430,188 421,183 421,173"
          fill="none"
          stroke="#EDEDED"
          strokeWidth="1"
        />
      </g>

      {/* dimension lines */}
      <g className="faq-facade-draw" stroke="#7E7E7E" strokeWidth="1" fill="none">
        <line x1="186" y1="58" x2="186" y2="292" />
        <line x1="180" y1="58" x2="192" y2="58" />
        <line x1="180" y1="170" x2="192" y2="170" />
        <line x1="180" y1="292" x2="192" y2="292" />
        <text x="172" y="82" textAnchor="end" className="faq-facade-label">01</text>
        <text x="172" y="194" textAnchor="end" className="faq-facade-label">02</text>
        <text x="172" y="292" textAnchor="end" className="faq-facade-label">03</text>
        <line x1="186" y1="316" x2="674" y2="316" />
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <line key={index} x1={214 + index * 78} y1="311" x2={214 + index * 78} y2="321" />
        ))}
      </g>
      {["A", "B", "C", "D", "E"].map((label, index) => (
        <text
          key={label}
          x={240 + index * 78}
          y="332"
          textAnchor="middle"
          className="faq-facade-label"
        >
          {label}
        </text>
      ))}

      {/* leader labels */}
      {[
        { label: "Verified", sub: ["identity and eligibility"], sectionId: "verified", x: 96, y: 84, anchor: "end" as const, window: windowXY(0, 0) },
        { label: "Votes", sub: ["signals, passes,", "community decisions"], sectionId: "votes", x: 96, y: 148, anchor: "end" as const, window: windowXY(0, 2) },
        { label: "Plans", sub: ["billing, renewals,", "access"], sectionId: "plans", x: 96, y: 224, anchor: "end" as const, window: windowXY(1, 4) },
        { label: "Support", sub: ["help, contact, response"], sectionId: "account", x: 742, y: 84, anchor: "start" as const, window: windowXY(2, 2) },
      ].map((item) => (
        <g
          key={item.label}
          className={`faq-leader${hovered === item.sectionId ? " is-active" : ""}${dimmed(item.sectionId) ? " is-dim" : ""}`}
          onMouseEnter={() => setHovered(item.sectionId)}
          onMouseLeave={() => setHovered(null)}
          onClick={() => onPick(item.sectionId)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onPick(item.sectionId);
            }
          }}
          aria-label={`Go to ${item.label} questions`}
        >
          <line
            x1={item.x + (item.anchor === "end" ? 10 : -10)}
            y1={item.y - 4}
            x2={item.window.x + (item.anchor === "end" ? WINDOW_W : 0)}
            y2={item.window.y + 22}
            stroke="#7E7E7E"
            strokeWidth="1"
          />
          <circle
            cx={item.window.x + (item.anchor === "end" ? WINDOW_W : 0)}
            cy={item.window.y + 22}
            r="2"
            fill="#EDEDED"
          />
          <text
            x={item.x}
            y={item.y}
            textAnchor={item.anchor}
            className="faq-leader-title"
          >
            {item.label}
          </text>
          <text
            x={item.x}
            y={item.y + 14}
            textAnchor={item.anchor}
            className="faq-leader-sub"
          >
            {item.sub.map((line, lineIndex) => (
              <tspan key={line} x={item.x} dy={lineIndex === 0 ? 0 : 11}>
                {line}
              </tspan>
            ))}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ------------------------------- the page -------------------------------- */

export function FaqExperience({ year }: { year: number }) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>(faqSections[0].id);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchRef = useRef<HTMLInputElement | null>(null);

  const needle = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    return faqSections
      .map((section) => {
        const questions = section.questions.filter((question) => matches(question, needle));
        const sectionHit =
          !needle ||
          section.title.toLowerCase().includes(needle) ||
          section.overview.toLowerCase().includes(needle);
        return { section, questions: sectionHit && questions.length === 0 ? section.questions : questions };
      })
      .filter((entry) => !needle || entry.questions.length > 0);
  }, [needle]);

  const resultCount = filteredSections.reduce((total, entry) => total + entry.questions.length, 0);

  /* scroll spy */
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = faqSections[0].id;
      for (const section of faqSections) {
        const node = document.getElementById(section.id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= 140) current = section.id;
      }
      setActiveSection(current);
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

  const goToSection = useCallback((sectionId: string, openFirst = true) => {
    const first = faqSections.find((section) => section.id === sectionId)?.questions[0];
    if (openFirst && first) setOpenId(first.id);
    scrollToLegalSection(sectionId);
    window.history.replaceState(null, "", `#${sectionId}`);
  }, []);

  /* deep link */
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const section = faqSections.find((item) => item.id === hash);
    const question = faqSections.flatMap((item) => item.questions).find((item) => item.id === hash);
    const timer = window.setTimeout(() => {
      if (question) setOpenId(question.id);
      const target = section?.id ?? question?.id;
      if (target) scrollToLegalSection(target, { updateHash: false });
    }, 120);
    return () => window.clearTimeout(timer);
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

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("support@system101.network");
      setCopied(true);
      setToast("Email copied");
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => {
        setCopied(false);
        setToast(null);
      }, 2000);
    } catch {
      setToast("Copy failed, long press to copy");
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 2400);
    }
  };

  const sectionLabel = (sectionId: string) =>
    faqSections.find((section) => section.id === sectionId)?.title ?? "";

  return (
    <div className="legal-shell faq-shell">
      <ReadingProgress />
      <div className="legal-blueprint-grid" aria-hidden="true" />
      <div className="legal-frame faq-frame">
        <aside className="legal-sidebar-left legal-mobile-header">
          <LegalNav activeId="faq" geometry="tracery" />
        </aside>

        <div className="legal-body faq-body">
          <div className="legal-columns faq-columns">
            <main className="legal-center faq-center">
              <div className="faq-mobile-rail">
                <label className="legal-search faq-mobile-search">
                  <Search size={16} strokeWidth={1.7} className="legal-search-icon" aria-hidden="true" />
                  <input
                    ref={mobileSearchRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search FAQ"
                    aria-label="Search FAQ"
                    className="legal-search-input"
                  />
                  {query ? (
                    <button
                      type="button"
                      aria-label="Clear FAQ search"
                      className="legal-search-clear"
                      onClick={() => {
                        setQuery("");
                        mobileSearchRef.current?.focus();
                      }}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </label>
                {needle ? (
                  <p className="faq-result-count" role="status">
                    {resultCount} {resultCount === 1 ? "answer" : "answers"} found
                  </p>
                ) : null}
                <details className="legal-toc-mobile faq-mobile-toc">
                  <summary className="legal-toc-mobile-summary">
                    <span>On this page</span>{" "}
                    <span className="legal-toc-mobile-count">{faqSections.length} sections</span>
                  </summary>
                  <nav aria-label="On this page" className="legal-toc-mobile-body">
                    <ul className="legal-toc-list faq-toc-list">
                      {faqSections.map((section) => {
                        const visible = !needle || filteredSections.some((entry) => entry.section.id === section.id);
                        if (!visible) return null;
                        const active = activeSection === section.id;
                        return (
                          <li key={section.id}>
                            <a
                              href={`#${section.id}`}
                              aria-current={active ? "location" : undefined}
                              className={`legal-toc-link${active ? " is-active" : ""}`}
                              onClick={(event) => {
                                event.preventDefault();
                                const details = (event.currentTarget.closest("details") as HTMLDetailsElement | null);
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
                      })}
                    </ul>
                    <div className="legal-toc-updated">
                      <span>Last updated</span>
                      <strong>{faqDocument.lastUpdated}</strong>
                    </div>
                    <div className="faq-mobile-astrolabe">
                      <FaqAstrolabe sectionIndex={Math.max(0, faqSections.findIndex((item) => item.id === activeSection))} />
                    </div>
                    <p className="legal-crosslink">
                      Read the <Link href="/legal/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link> for
                      more detail.
                    </p>
                  </nav>
                </details>
              </div>
              <nav className="legal-breadcrumb" aria-label="Breadcrumb">
                <Link href="/">De&apos;System</Link>
                <span aria-hidden="true">/</span>
                <Link href="/legal/terms">Legal</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">FAQ</span>
              </nav>

              <header className="legal-header faq-header">
                <div className="faq-title-row">
                  <h1 className="legal-title faq-title">FAQ</h1>
                  <p className="legal-updated-pill faq-date-pill">
                    <Calendar size={12} aria-hidden="true" />
                    Last updated {faqDocument.lastUpdated}
                  </p>
                </div>
                <p className="legal-lede faq-lede">{faqDocument.intro}</p>
              </header>

              <aside className="legal-hero-summary faq-inshort" aria-label="In short">
                <span className="legal-hero-summary-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48" width="42" height="42">
                    <polygon
                      points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M8 6.4h9M8 11h7M8 15.6h9" />
                  </svg>
                </span>
                <div className="legal-hero-summary-copy">
                  <p className="legal-hero-summary-label">In short</p>
                  <p className="legal-hero-summary-text">{faqDocument.inShort}</p>
                </div>
              </aside>

              <section className="faq-facade-card" aria-labelledby="faq-facade-heading">
                <h2 id="faq-facade-heading" className="sr-only">
                  Question facade
                </h2>
                <QuestionFacade activeSection={activeSection} onPick={(id) => goToSection(id)} />
              </section>

              <div className="faq-bay-grid" role="list">
                {faqBays
                  .filter((bay) => !needle || filteredSections.some((entry) => entry.section.id === bay.sectionId))
                  .map((bay) => (
                  <button
                    key={bay.key}
                    type="button"
                    role="listitem"
                    className="faq-bay-card"
                    aria-label={`${bay.title}: ${bay.line}. Read the section.`}
                    onClick={() => goToSection(bay.sectionId)}
                  >
                    <svg viewBox="0 0 48 44" width="34" height="31" aria-hidden="true" className="faq-bay-arch">
                      <path d="M6 42V18Q6 6 24 3Q42 6 42 18V42" fill="none" stroke="currentColor" strokeWidth="1.1" />
                      <path d="M12 42V20Q12 11 24 9Q36 11 36 20V42" fill="none" stroke="currentColor" strokeWidth="0.9" />
                      <text x="24" y="30" textAnchor="middle" className="faq-window-mark">?</text>
                    </svg>
                    <span className="faq-bay-label">BAY {bay.key}</span>
                    <span className="faq-bay-title">{bay.title}</span>
                    <span className="faq-bay-line">{bay.line}</span>
                  </button>
                ))}
              </div>

              <section className="faq-overview" aria-labelledby="faq-overview-heading">
                <h2 id="faq-overview-heading" className="sr-only">
                  Sections
                </h2>
                <div className="faq-overview-grid">
                  {faqSections.map((section) => {
                    const count = filteredSections.find((entry) => entry.section.id === section.id)?.questions.length ?? 0;
                    if (needle && count === 0) return null;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        className="faq-overview-card"
                        onClick={() => goToSection(section.id)}
                        aria-label={`Read ${section.title} questions`}
                      >
                        <span className="faq-overview-number" aria-hidden="true">
                          {String(section.number).padStart(2, "0")}
                        </span>
                        <span className="faq-overview-copy">
                          <span className="faq-overview-title">{section.title}</span>
                          <span className="faq-overview-desc">{section.overview}</span>
                        </span>
                        <ArrowUpRight size={16} className="faq-overview-arrow" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </section>

              {needle && resultCount === 0 ? (
                <div className="faq-empty" role="status">
                  <span className="faq-empty-icon" aria-hidden="true">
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
                  <p className="faq-empty-title">No answers found</p>
                  <p className="faq-empty-copy">Try verified, vote, cancel or Room.</p>
                  <button type="button" className="faq-empty-clear" onClick={() => setQuery("")}>
                    Clear search
                  </button>
                </div>
              ) : null}

              {filteredSections.map(({ section, questions }) => (
                <FaqSectionBlock
                  key={section.id}
                  section={section}
                  questions={questions}
                  openId={openId}
                  onToggle={(id) => setOpenId((current) => (current === id ? null : id))}
                />
              ))}

              <SupportCard
                title="Still stuck"
                copy="Include your account email, the page or Guild link, and screenshots if you have them. Never send your password or payment PIN."
              />

              <div className="faq-email-row">
                <span className="faq-email">support@system101.network</span>
                <button
                  type="button"
                  className="faq-email-copy"
                  onClick={() => void copyEmail()}
                  aria-label={copied ? "Support email copied" : "Copy support email"}
                >
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <a className="faq-email-mailto" href="mailto:support@system101.network">
                  <Mail size={14} aria-hidden="true" /> Email support
                </a>
              </div>

              <div className="legal-footer-wrap faq-footer-wrap">
                <LegalFooter
                  version={faqDocument.version}
                  lastUpdated={faqDocument.lastUpdated}
                  year={year}
                  documentLabel="FAQ"
                />
              </div>
            </main>

            <aside className="legal-sidebar-right faq-rail">
              <div className="legal-right-rail">
                <label className="legal-search">
                  <Search size={16} strokeWidth={1.7} className="legal-search-icon" aria-hidden="true" />
                  <input
                    ref={searchRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search FAQ"
                    aria-label="Search FAQ"
                    className="legal-search-input"
                  />
                  {query ? (
                    <button
                      type="button"
                      aria-label="Clear FAQ search"
                      className="legal-search-clear"
                      onClick={() => {
                        setQuery("");
                        searchRef.current?.focus();
                      }}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  ) : null}
                </label>
                {needle ? (
                  <p className="faq-result-count" role="status">
                    {resultCount} {resultCount === 1 ? "answer" : "answers"} found
                  </p>
                ) : null}

                <section className="legal-toc-card faq-toc-card" aria-label="On this page">
                  <div className="legal-toc-card-head">
                    <h2 className="legal-toc-heading">On this page</h2>
                    <p className="legal-toc-count">{faqSections.length} sections</p>
                  </div>
                  <ul className="legal-toc-list faq-toc-list">
                    {faqSections.map((section) => {
                      const visible = !needle || filteredSections.some((entry) => entry.section.id === section.id);
                      if (!visible) return null;
                      const active = activeSection === section.id;
                      return (
                        <li key={section.id}>
                          <a
                            href={`#${section.id}`}
                            aria-current={active ? "location" : undefined}
                            className={`legal-toc-link${active ? " is-active" : ""}`}
                            onClick={(event) => {
                              event.preventDefault();
                              goToSection(section.id);
                            }}
                          >
                            <span className="legal-toc-number" aria-hidden="true">
                              {String(section.number).padStart(2, "0")}
                            </span>
                            <span>{section.title}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="legal-toc-updated">
                    <span>Last updated</span>
                    <strong>{faqDocument.lastUpdated}</strong>
                  </div>
                </section>

                <section className="legal-brand-card" aria-label="About De'System">
                  <div className="legal-brand-card-copy">
                    <h2 className="legal-brand-card-title">De&apos;System</h2>
                    <p>
                      Answers first.
                      <br />
                      Fairness always.
                    </p>
                  </div>
                  <div className="legal-brand-card-geometry" aria-hidden="true">
                    <FaqAstrolabe sectionIndex={Math.max(0, faqSections.findIndex((item) => item.id === activeSection))} />
                  </div>
                </section>

                <p className="legal-crosslink">
                  Read the <Link href="/legal/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link> for
                  more detail.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {toast ? (
        <div className="faq-toast" role="status">
          <Check size={14} aria-hidden="true" /> {toast}
        </div>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {sectionLabel(activeSection)} section in view
      </span>
    </div>
  );
}

/* ------------------------------ section block ----------------------------- */

function FaqSectionBlock({
  section,
  questions,
  openId,
  onToggle,
}: {
  section: FaqSection;
  questions: FaqQuestion[];
  openId: string | null;
  onToggle: (id: string) => void;
}) {
  return (
    <section id={section.id} className="faq-section" aria-labelledby={`${section.id}-title`}>
      <div className="faq-section-head">
        <span className="faq-section-octagon" aria-hidden="true">
          {String(section.number).padStart(2, "0")}
        </span>
        <div className="faq-section-titles">
          <h2 id={`${section.id}-title`} className="faq-section-title">
            {section.title}
          </h2>
          <p className="faq-section-short">{section.inShort}</p>
        </div>
      </div>
      <div className="faq-section-dimension" aria-hidden="true" />

      <div className="faq-questions">
        {questions.map((question) => {
          const open = openId === question.id;
          return (
            <div key={question.id} id={question.id} className={`faq-q${open ? " is-open" : ""}`}>
              <h3 className="faq-q-heading">
                <button
                  type="button"
                  className="faq-q-button"
                  aria-expanded={open}
                  aria-controls={`${question.id}-answer`}
                  onClick={() => onToggle(question.id)}
                >
                  <span>{question.question}</span>
                  <span className="faq-q-plus" aria-hidden="true">
                    {open ? <Minus size={16} /> : <Plus size={16} />}
                  </span>
                </button>
              </h3>
              <div id={`${question.id}-answer`} className="faq-a-wrap" role="region" aria-labelledby={`${question.id}-label`}>
                <span id={`${question.id}-label`} className="sr-only">
                  {question.question}
                </span>
                <div className="faq-a-inner">
                  <p className="faq-a">
                    <AnswerText text={question.answer} />
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------- astrolabe -------------------------------- */

function FaqAstrolabe({ sectionIndex }: { sectionIndex: number }) {
  const target = sectionIndex * 45;
  return (
    <svg viewBox="0 0 120 120" width="104" height="104" className="faq-astrolabe" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="52" strokeWidth="0.9" opacity="0.75" />
        <circle cx="60" cy="60" r="40" strokeWidth="0.75" opacity="0.55" />
        <circle cx="60" cy="60" r="27" strokeWidth="0.75" opacity="0.45" />
        {Array.from({ length: 24 }).map((_, index) => {
          const angle = (index * 15 * Math.PI) / 180;
          const long = index % 3 === 0;
          const inner = long ? 44 : 48;
          return (
            <line
              key={index}
              x1={60 + Math.cos(angle) * inner}
              y1={60 + Math.sin(angle) * inner}
              x2={60 + Math.cos(angle) * 52}
              y2={60 + Math.sin(angle) * 52}
              strokeWidth="0.75"
            />
          );
        })}
        <polygon
          points="60,44 71,50 71,70 60,76 49,70 49,50"
          strokeWidth="1"
        />
        <text x="60" y="66" textAnchor="middle" className="faq-window-mark">?</text>
        <g
          className="faq-astrolabe-needle"
          style={{ transform: `rotate(${target}deg)`, transformOrigin: "60px 60px" }}
        >
          <line x1="60" y1="60" x2="60" y2="14" strokeWidth="1" />
          <circle cx="60" cy="14" r="1.6" fill="currentColor" stroke="none" />
        </g>
      </g>
    </svg>
  );
}
