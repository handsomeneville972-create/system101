"use client";

import { useEffect, useRef, useState } from "react";
import { CreditCard, FileText, Lightbulb, UserRound } from "lucide-react";
import { termsPlanCards, termsStackFloors } from "@/content/legal/terms";
import {
  LEGAL_MOTION,
  easeOutCubic,
  prefersReducedMotion,
  scrollToLegalSection,
} from "@/lib/legal/animation";

const ISO_X = Math.cos(Math.PI / 6);
const ISO_Y = Math.sin(Math.PI / 6);
const CENTER_X = 572;
const CENTER_Y = 226;
const PLAN_SCALE = 1.05;

function iso(x: number, y: number, z = 0): [number, number] {
  return [
    CENTER_X + (x - y) * ISO_X * PLAN_SCALE,
    CENTER_Y + ((x + y) * ISO_Y - z) * PLAN_SCALE,
  ];
}

function points(list: [number, number][]): string {
  return list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
}

const HALF_X = 116;
const HALF_Y = 74;
const TOP_FACE = isoPointBox(-HALF_X, -HALF_Y, HALF_X, HALF_Y);
const INNER_FACE = isoPointBox(-HALF_X * 0.68, -HALF_Y * 0.58, HALF_X * 0.68, HALF_Y * 0.58);
const CORE_FACE = isoPointBox(-HALF_X * 0.28, -HALF_Y * 0.25, HALF_X * 0.28, HALF_Y * 0.25);

function isoPointBox(x1: number, y1: number, x2: number, y2: number): [number, number][] {
  return [iso(x1, y1), iso(x2, y1), iso(x2, y2), iso(x1, y2)];
}

const THICKNESS = 9;
const PLAN_ICONS = [UserRound, FileText, Lightbulb, CreditCard];

function PlanCard({
  card,
  iconIndex,
}: {
  card: (typeof termsPlanCards)[number];
  iconIndex: number;
}) {
  const Icon = PLAN_ICONS[iconIndex] ?? UserRound;
  return (
    <button
      type="button"
      className="plan-card"
      onClick={() => scrollToLegalSection(card.sectionId)}
      aria-label={`Go to ${card.title} terms`}
    >
      <svg className="plan-card-border" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <rect
          x="1"
          y="1"
          width="98"
          height="98"
          rx="4"
          pathLength="1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
      <span className="plan-card-icon" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="30" height="30">
          <polygon
            points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
        <Icon size={14} strokeWidth={1.7} />
      </span>
      <span className="plan-card-copy">
        <span className="plan-card-kicker">{card.plan}</span>
        <span className="plan-card-title">{card.title}</span>
        <span className="plan-card-desc">{card.description}</span>
      </span>
    </button>
  );
}

export function TermsStackDiagram() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<(SVGGElement | null)[]>([]);
  const leaderRefs = useRef<(SVGLineElement | null)[]>([]);
  const [inView, setInView] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const gapRef = useRef(6);
  const frameRef = useRef(0);
  const tapTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (prefersReducedMotion()) {
      const frame = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(frame);
    }
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
      if (tapTimer.current) window.clearTimeout(tapTimer.current);
    };
  }, []);

  useEffect(() => {
    const target = engaged ? 34 : inView ? 26 : 6;
    const paint = (gap: number) => {
      gapRef.current = gap;
      layerRefs.current.forEach((layer, index) => {
        if (!layer) return;
        const offset = (index - 2) * gap;
        layer.setAttribute("transform", `translate(0 ${offset.toFixed(3)})`);
      });
      leaderRefs.current.forEach((line, index) => {
        if (!line) return;
        const labelY = 92 + index * 58;
        const endY = CENTER_Y + (index - 2) * gap;
        line.setAttribute("y1", String(labelY));
        line.setAttribute("y2", endY.toFixed(2));
      });
    };

    if (prefersReducedMotion()) {
      paint(inView || engaged ? 26 : 26);
      return;
    }
    const from = gapRef.current;
    const start = performance.now();
    const duration = LEGAL_MOTION.duration.slow;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      paint(from + (target - from) * easeOutCubic(t));
      if (t < 1) frameRef.current = window.requestAnimationFrame(step);
      else {
        frameRef.current = 0;
        paint(target);
      }
    };
    frameRef.current = window.requestAnimationFrame(step);
    return () => {
      if (frameRef.current) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
  }, [engaged, inView]);

  const activate = (mode: "enter" | "leave") => {
    if (mode === "enter") {
      setEngaged(true);
    } else {
      setEngaged(false);
    }
  };

  const handleTap = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    setEngaged(true);
    if (tapTimer.current) window.clearTimeout(tapTimer.current);
    tapTimer.current = window.setTimeout(() => setEngaged(false), 4000);
  };

  const go = (sectionId: string) => scrollToLegalSection(sectionId);

  return (
    <section
      ref={wrapRef}
      className={`terms-stack-card${inView ? " is-in-view" : ""}`}
      aria-labelledby="terms-stack-caption"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") activate("enter");
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") activate("leave");
      }}
      onPointerDown={handleTap}
      onFocusCapture={() => setEngaged(true)}
      onBlurCapture={() => setEngaged(false)}
    >
      <div className="terms-stack-figure">
        <svg
          className="terms-stack-svg"
          viewBox="0 0 900 432"
          role="img"
          aria-labelledby="terms-stack-caption"
        >
          <defs>
            <pattern id="ts-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0H0V24" fill="none" stroke="currentColor" strokeWidth="0.4" />
            </pattern>
          </defs>
          <rect className="ts-grid-bg" x="0" y="0" width="900" height="432" fill="url(#ts-grid)" />

          {/* corner registration marks */}
          <g className="ts-reg" aria-hidden="true">
            <path d="M16 30V16H30M870 16H884V30M16 402V416H30M870 416H884V402" />
          </g>

          <text className="ts-mono ts-caption" x="24" y="36">
            FIG. 01 — TERMS STACK
          </text>
          <text className="ts-mono ts-scale" x="876" y="36" textAnchor="end">
            SCALE 1:200
          </text>
          <g className="ts-crosshair" aria-hidden="true">
            <circle cx="844" cy="58" r="10" />
            <path d="M834 58H854M844 48V68" />
          </g>

          {/* floor labels + leader lines */}
          {termsStackFloors.map((floor, index) => {
            const labelY = 92 + index * 58;
            return (
              <g key={floor.sectionId}>
                <line
                  ref={(node) => {
                    leaderRefs.current[index] = node;
                  }}
                  x1="292"
                  y1={labelY}
                  x2="414"
                  y2={CENTER_Y + (index - 2) * 6}
                  pathLength="1"
                  className="ts-line ts-leader"
                  style={{ transitionDelay: `${index * 80}ms` }}
                />
                <g
                  className="ts-floor-label"
                  role="button"
                  tabIndex={0}
                  aria-label={`Go to section ${floor.number}: ${floor.title}`}
                  onClick={() => go(floor.sectionId)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      go(floor.sectionId);
                    }
                  }}
                >
                  <rect x="23" y={labelY - 15} width="20" height="20" className="ts-label-box" />
                  <text className="ts-mono ts-label-num" x="33" y={labelY - 1} textAnchor="middle">
                    {floor.number}
                  </text>
                  <text className="ts-label-title" x="52" y={labelY - 1}>
                    {floor.title}
                  </text>
                  <text className="ts-label-desc" x="52" y={labelY + 13}>
                    — {floor.description}
                  </text>
                </g>
              </g>
            );
          })}

          {/* five isometric floors */}
          {termsStackFloors.map((floor, index) => (
            <g
              key={floor.sectionId}
              ref={(node) => {
                layerRefs.current[index] = node;
              }}
              className="ts-layer"
              transform={`translate(0 ${(index - 2) * 6})`}
            >
              <polygon
                points={points(TOP_FACE)}
                pathLength="1"
                className="ts-line ts-slab-facefloor"
                style={{ transitionDelay: `${index * 40}ms` }}
              />
              <polyline
                points={points([TOP_FACE[3], TOP_FACE[2], TOP_FACE[1], [TOP_FACE[1][0], TOP_FACE[1][1] + THICKNESS], [TOP_FACE[2][0], TOP_FACE[2][1] + THICKNESS], [TOP_FACE[3][0], TOP_FACE[3][1] + THICKNESS]])}
                pathLength="1"
                className="ts-line ts-slab-edge"
                style={{ transitionDelay: `${index * 40 + 80}ms` }}
              />
              <polygon
                points={points(TOP_FACE.map(([x, y]) => [x, y + THICKNESS]))}
                pathLength="1"
                className="ts-line ts-slab-under"
                style={{ transitionDelay: `${index * 40 + 40}ms` }}
              />
              <polygon
                points={points(INNER_FACE)}
                pathLength="1"
                className="ts-line ts-slab-grid"
                style={{ transitionDelay: `${index * 40 + 120}ms` }}
              />
              <polygon
                points={points(CORE_FACE)}
                pathLength="1"
                className="ts-line ts-slab-core"
                style={{ transitionDelay: `${index * 40 + 160}ms` }}
              />
              <line
                x1={INNER_FACE[0][0]}
                y1={INNER_FACE[0][1]}
                x2={INNER_FACE[2][0]}
                y2={INNER_FACE[2][1]}
                pathLength="1"
                className="ts-line ts-slab-grid"
                style={{ transitionDelay: `${index * 40 + 200}ms` }}
              />
              <line
                x1={INNER_FACE[1][0]}
                y1={INNER_FACE[1][1]}
                x2={INNER_FACE[3][0]}
                y2={INNER_FACE[3][1]}
                pathLength="1"
                className="ts-line ts-slab-grid"
                style={{ transitionDelay: `${index * 40 + 240}ms` }}
              />
              {/* floor number on the right */}
              <g className="ts-floor-number">
                <line x1="794" y1={CENTER_Y} x2="812" y2={CENTER_Y} pathLength="1" className="ts-line ts-number-line" style={{ transitionDelay: `${index * 80 + 120}ms` }} />
                <text className="ts-mono ts-floor-num" x="824" y={CENTER_Y + 4}>
                  {String(floor.number).padStart(2, "0")}
                </text>
                <circle cx="816" cy={CENTER_Y} r="2.1" />
              </g>
            </g>
          ))}

          {/* dimension lines */}
          <g className="ts-dimensions" aria-hidden="true">
            <line x1={CENTER_X - 178} y1="372" x2={CENTER_X + 178} y2="372" pathLength="1" className="ts-line ts-dim-line" />
            <line x1={CENTER_X - 178} y1="364" x2={CENTER_X - 178} y2="380" pathLength="1" className="ts-line ts-dim-tick" />
            <line x1={CENTER_X + 178} y1="364" x2={CENTER_X + 178} y2="380" pathLength="1" className="ts-line ts-dim-tick" />
            <line x1={CENTER_X - 62} y1="364" x2={CENTER_X - 62} y2="380" pathLength="1" className="ts-line ts-dim-tick" />
            <line x1={CENTER_X + 62} y1="364" x2={CENTER_X + 62} y2="380" pathLength="1" className="ts-line ts-dim-tick" />
            <text className="ts-mono ts-dim-text" x={CENTER_X} y="390" textAnchor="middle">
              24.00 m
            </text>
            <text className="ts-mono ts-section-label" x="292" y="360" textAnchor="end">
              SECTION A-A
            </text>
            <text className="ts-mono ts-section-label" x="706" y="298">
              SECTION A-A
            </text>
            <text className="ts-mono ts-section-label" x="706" y="404">
              SECTION A-A
            </text>
            <text className="ts-mono ts-coords" x="876" y="404" textAnchor="end">
              X 128.40  Y 24.00
            </text>
            <text className="ts-mono ts-coords" x="24" y="404">
              TERMS // LAYERED MODEL
            </text>
            <text className="ts-mono ts-coords" x="876" y="422" textAnchor="end">
              DE&apos;SYSTEM — NETWORK STRUCTURE
            </text>
          </g>
        </svg>
        <span id="terms-stack-caption" className="sr-only">
          Isometric five-floor Terms stack: Account, Content, Signals, Guilds,
          Subscriptions.
        </span>
      </div>

      <div className="plan-cards" aria-label="Terms plan cards">
        {termsPlanCards.map((card, index) => (
          <PlanCard key={card.id} card={card} iconIndex={index} />
        ))}
      </div>
    </section>
  );
}
