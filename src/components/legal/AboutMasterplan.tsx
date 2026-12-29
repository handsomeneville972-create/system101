"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, LayoutGrid, Lightbulb, UsersRound } from "lucide-react";
import { aboutDistricts } from "@/content/legal/about";
import { prefersReducedMotion, scrollToLegalSection } from "@/lib/legal/animation";
import { SectionReveal } from "@/components/legal/SectionReveal";

const W = 760;
const H = 470;
const CX = 380;
const CY = 222;
const RING_BASE = 24;
const RING_STEP = 14;
const PLAZA_RADIUS = 80;

type DistrictKey = "signals" | "guilds" | "rooms" | "shelf" | "apps";

type Block = { x: number; y: number; w: number; h: number };
type Point = { x: number; y: number };

type PlanDistrict = {
  id: DistrictKey;
  label: string;
  description: string;
  angle: number;
  labelX: number;
  labelY: number;
  anchor: "start" | "end";
  underline: { x1: number; x2: number; y: number };
  leader: { x1: number; y1: number; x2: number; y2: number };
  hit: { x: number; y: number; w: number; h: number };
  sectionId: string;
  blocks: Block[];
};

function polar(angleDeg: number, radius: number): Point {
  const angle = (angleDeg * Math.PI) / 180;
  return {
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  };
}

function octagonPoints(radius: number): string {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI / 4) * index - Math.PI / 8;
    return `${(CX + radius * Math.cos(angle)).toFixed(2)},${(CY + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

function octagonPath(cx: number, cy: number, radius: number): string {
  const points = Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI / 4) * index - Math.PI / 8;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  return `${points.join(" ")} Z`;
}

function contourPath(cx: number, cy: number, radius: number, phase: number): string {
  const points = Array.from({ length: 14 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 14;
    const wobble =
      1 + 0.11 * Math.sin(angle * 3 + phase) + 0.05 * Math.cos(angle * 5 - phase);
    return {
      x: cx + radius * wobble * Math.cos(angle),
      y: cy + radius * wobble * Math.sin(angle),
    };
  });
  const mid = (a: Point, b: Point): Point => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });
  const first = mid(points[points.length - 1], points[0]);
  let d = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const next = mid(point, points[(index + 1) % points.length]);
    d += ` Q ${point.x.toFixed(2)} ${point.y.toFixed(2)} ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

const PLAZA_RINGS = [24, 38, 52, 66];
const OUTER_PLAZA_PATH = octagonPath(CX, CY, PLAZA_RADIUS);
const SECONDARY_AVENUES = [
  { angle: 270, end: 156 },
  { angle: 90, end: 156 },
  { angle: 180, end: 152 },
];

const CONTOUR_PATHS = [
  contourPath(14, 142, 24, 0.2),
  contourPath(14, 142, 38, 0.8),
  contourPath(14, 142, 54, 1.4),
  contourPath(14, 142, 70, 2.0),
  contourPath(14, 142, 86, 2.6),
];

const DISTRICTS: PlanDistrict[] = [
  {
    id: "signals",
    label: "01 Signals",
    description: "Votes, proposals, decisions.",
    angle: 225,
    labelX: 22,
    labelY: 54,
    anchor: "start",
    underline: { x1: 22, x2: 96, y: 70 },
    leader: { x1: 96, y1: 66, x2: 146, y2: 78 },
    hit: { x: 16, y: 38, w: 236, h: 104 },
    sectionId: "signals",
    blocks: [
      { x: 146, y: 48, w: 28, h: 20 },
      { x: 178, y: 48, w: 22, h: 28 },
      { x: 204, y: 48, w: 32, h: 18 },
      { x: 146, y: 72, w: 20, h: 26 },
      { x: 170, y: 80, w: 26, h: 24 },
      { x: 200, y: 70, w: 36, h: 22 },
      { x: 146, y: 102, w: 42, h: 28 },
      { x: 192, y: 96, w: 18, h: 16 },
      { x: 214, y: 100, w: 22, h: 30 },
    ],
  },
  {
    id: "guilds",
    label: "02 Guilds",
    description: "Organised communities.",
    angle: 315,
    labelX: 738,
    labelY: 54,
    anchor: "end",
    underline: { x1: 664, x2: 738, y: 70 },
    leader: { x1: 664, y1: 66, x2: 610, y2: 78 },
    hit: { x: 510, y: 38, w: 238, h: 104 },
    sectionId: "guilds-and-rooms",
    blocks: [
      { x: 524, y: 48, w: 24, h: 24 },
      { x: 552, y: 48, w: 34, h: 18 },
      { x: 590, y: 48, w: 20, h: 30 },
      { x: 524, y: 76, w: 18, h: 26 },
      { x: 546, y: 72, w: 26, h: 30 },
      { x: 578, y: 74, w: 32, h: 22 },
      { x: 524, y: 106, w: 36, h: 26 },
      { x: 564, y: 100, w: 20, h: 16 },
      { x: 588, y: 100, w: 22, h: 32 },
    ],
  },
  {
    id: "rooms",
    label: "03 Rooms",
    description: "Spaces to talk, build, share.",
    angle: 0,
    labelX: 738,
    labelY: 164,
    anchor: "end",
    underline: { x1: 640, x2: 738, y: 180 },
    leader: { x1: 640, y1: 180, x2: 640, y2: 190 },
    hit: { x: 576, y: 150, w: 172, h: 122 },
    sectionId: "guilds-and-rooms",
    blocks: [
      { x: 590, y: 188, w: 26, h: 20 },
      { x: 620, y: 188, w: 34, h: 24 },
      { x: 658, y: 188, w: 20, h: 30 },
      { x: 682, y: 188, w: 18, h: 24 },
      { x: 590, y: 212, w: 20, h: 26 },
      { x: 614, y: 216, w: 32, h: 22 },
      { x: 650, y: 222, w: 26, h: 18 },
      { x: 680, y: 218, w: 20, h: 22 },
      { x: 590, y: 242, w: 38, h: 20 },
      { x: 632, y: 244, w: 24, h: 18 },
      { x: 660, y: 244, w: 20, h: 18 },
      { x: 684, y: 244, w: 16, h: 18 },
    ],
  },
  {
    id: "shelf",
    label: "04 Shelf",
    description: "Your content, your library.",
    angle: 135,
    labelX: 22,
    labelY: 352,
    anchor: "start",
    underline: { x1: 22, x2: 96, y: 368 },
    leader: { x1: 96, y1: 364, x2: 146, y2: 350 },
    hit: { x: 16, y: 312, w: 236, h: 106 },
    sectionId: "shelf-and-apps",
    blocks: [
      { x: 146, y: 330, w: 26, h: 22 },
      { x: 176, y: 322, w: 24, h: 28 },
      { x: 204, y: 320, w: 32, h: 24 },
      { x: 146, y: 356, w: 20, h: 26 },
      { x: 170, y: 354, w: 28, h: 24 },
      { x: 202, y: 348, w: 34, h: 22 },
      { x: 146, y: 386, w: 38, h: 16 },
      { x: 188, y: 382, w: 20, h: 18 },
      { x: 212, y: 374, w: 24, h: 26 },
    ],
  },
  {
    id: "apps",
    label: "05 Apps",
    description: "Tools built by the network.",
    angle: 45,
    labelX: 738,
    labelY: 352,
    anchor: "end",
    underline: { x1: 658, x2: 738, y: 368 },
    leader: { x1: 658, y1: 364, x2: 612, y2: 350 },
    hit: { x: 510, y: 312, w: 238, h: 106 },
    sectionId: "shelf-and-apps",
    blocks: [
      { x: 524, y: 316, w: 26, h: 24 },
      { x: 554, y: 316, w: 30, h: 18 },
      { x: 588, y: 316, w: 24, h: 28 },
      { x: 524, y: 344, w: 20, h: 28 },
      { x: 548, y: 340, w: 30, h: 24 },
      { x: 582, y: 348, w: 30, h: 20 },
      { x: 524, y: 376, w: 36, h: 24 },
      { x: 564, y: 370, w: 22, h: 28 },
      { x: 590, y: 372, w: 22, h: 28 },
    ],
  },
];

const NEUTRAL_BLOCKS: Block[] = [
  { x: 286, y: 48, w: 28, h: 20 },
  { x: 318, y: 48, w: 24, h: 26 },
  { x: 342, y: 76, w: 22, h: 18 },
  { x: 404, y: 48, w: 26, h: 24 },
  { x: 434, y: 48, w: 30, h: 18 },
  { x: 468, y: 68, w: 20, h: 22 },
  { x: 246, y: 170, w: 26, h: 20 },
  { x: 216, y: 176, w: 22, h: 18 },
  { x: 250, y: 252, w: 24, h: 22 },
  { x: 216, y: 248, w: 20, h: 20 },
  { x: 488, y: 170, w: 24, h: 20 },
  { x: 512, y: 176, w: 20, h: 18 },
  { x: 492, y: 250, w: 24, h: 22 },
  { x: 520, y: 248, w: 22, h: 20 },
  { x: 286, y: 352, w: 26, h: 22 },
  { x: 316, y: 346, w: 30, h: 24 },
  { x: 350, y: 360, w: 22, h: 22 },
  { x: 408, y: 346, w: 28, h: 24 },
  { x: 440, y: 352, w: 26, h: 24 },
  { x: 470, y: 358, w: 20, h: 20 },
];

const DISTRICT_ICONS = {
  signals: Lightbulb,
  guilds: UsersRound,
  shelf: BookOpen,
  apps: LayoutGrid,
} as const;

const GRID_COLUMNS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const GRID_ROWS = [1, 2, 3, 4, 5, 6, 7, 8];
const SCALE_TICKS = [0, 25, 50, 100];

function findDistrict(id: DistrictKey) {
  return DISTRICTS.find((district) => district.id === id) ?? DISTRICTS[0];
}

export function AboutMasterplan() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const ringRefs = useRef<(SVGPolygonElement | null)[]>([]);
  const packetRefs = useRef<(SVGCircleElement | null)[]>([]);
  const [inView, setInView] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictKey | null>(null);
  const [hoveredDistrict, setHoveredDistrict] = useState<DistrictKey | null>(null);

  const activeDistrict = hoveredDistrict ?? selectedDistrict;
  const activeCardId =
    activeDistrict === "rooms" ? "guilds" : activeDistrict;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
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
      { threshold: 0.15 },
    );
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rings = ringRefs.current;
    const packets = packetRefs.current;

    const paint = (seconds: number) => {
      rings.forEach((ring, index) => {
        if (!ring) return;
        const radius =
          RING_BASE +
          index * RING_STEP +
          2 * Math.sin(seconds + index);
        ring.setAttribute("points", octagonPoints(radius));
        ring.style.opacity = (0.22 + 0.08 * Math.sin(seconds + index)).toFixed(3);
      });
      DISTRICTS.forEach((district, index) => {
        const packet = packets[index];
        if (!packet) return;
        const start = polar(district.angle, 84);
        const end = polar(district.angle, 190);
        const phase = ((seconds + index * 0.6) / 5) % 1;
        const u = phase < 0.5 ? phase * 2 : 2 - phase * 2;
        const x = start.x + (end.x - start.x) * u;
        const y = start.y + (end.y - start.y) * u;
        packet.setAttribute("cx", x.toFixed(2));
        packet.setAttribute("cy", y.toFixed(2));
      });
    };

    if (prefersReducedMotion()) {
      paint(0);
      return;
    }

    let frame = 0;
    let visible = true;
    let hidden = document.hidden;
    const start = performance.now();
    const loop = (now: number) => {
      frame = 0;
      if (!visible || hidden) return;
      paint((now - start) / 1000);
      frame = window.requestAnimationFrame(loop);
    };
    const resume = () => {
      if (frame || !visible || hidden) return;
      frame = window.requestAnimationFrame(loop);
    };
    const pause = () => {
      if (!frame) return;
      window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden) pause();
      else resume();
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) resume();
          else pause();
        },
        { threshold: 0.01 },
      );
      observer.observe(wrap);
    } else {
      resume();
    }
    document.addEventListener("visibilitychange", onVisibility);
    paint(0);
    resume();

    return () => {
      pause();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [inView]);

  const selectDistrict = (id: DistrictKey) => {
    setSelectedDistrict(id);
    setHoveredDistrict(null);
    const district = findDistrict(id);
    scrollToLegalSection(district.sectionId);
  };

  return (
    <section className="about-masterplan" aria-labelledby="about-masterplan-heading">
      <h2 id="about-masterplan-heading" className="sr-only">
        Network masterplan
      </h2>
      <div
        ref={wrapRef}
        className={`about-plan-card${inView ? " is-in-view" : ""}`}
        data-active-district={activeDistrict ?? "none"}
      >
        <figure className="about-plan-figure">
          <svg
            className="about-plan-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="group"
            aria-labelledby="about-plan-title about-plan-desc"
          >
            <title id="about-plan-title">
              FIG. 01 Network masterplan
            </title>
            <desc id="about-plan-desc">
              Top-down site plan with an octagonal central plaza and avenues
              leading to Signals, Guilds, Rooms, Shelf and Apps districts.
            </desc>
            <defs>
              <pattern
                id="about-plan-grid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="rgba(255,255,255,0.055)"
                  strokeWidth="0.8"
                />
              </pattern>
            </defs>

            <rect width={W} height={H} fill="url(#about-plan-grid)" />

            <g className="am-registration">
              <path d="M14 34V14H34M726 14H746V34M14 436V456H34M726 456H746V436" />
              <circle cx="380" cy="14" r="2.2" />
              <circle cx="380" cy="456" r="2.2" />
            </g>

            <g className="am-grid-refs">
              {GRID_COLUMNS.map((letter, index) => (
                <text
                  key={letter}
                  x={70 + index * 88}
                  y="34"
                  textAnchor="middle"
                  className="am-mono"
                >
                  {letter}
                </text>
              ))}
              {GRID_ROWS.map((row, index) => (
                <text
                  key={row}
                  x="8"
                  y={70 + index * 42}
                  textAnchor="middle"
                  className="am-mono"
                >
                  {row}
                </text>
              ))}
              {GRID_ROWS.map((row, index) => (
                <text
                  key={`right-${row}`}
                  x="752"
                  y={70 + index * 42}
                  textAnchor="middle"
                  className="am-mono"
                >
                  {row}
                </text>
              ))}
            </g>

            <g className="am-caption-row">
              <text x="18" y="20" className="am-caption">
                FIG. 01 — NETWORK MASTERPLAN
              </text>
              <text x="742" y="20" textAnchor="end" className="am-caption am-caption-soft">
                SCALE 1:5000
              </text>
            </g>

            <g className="am-contours" aria-hidden="true">
              {CONTOUR_PATHS.map((d, index) => (
                <path key={index} d={d} className="am-contour" />
              ))}
            </g>

            <g className="am-plaza">
              <path
                d={OUTER_PLAZA_PATH}
                pathLength={1}
                className="am-plaza-draw"
              />
              {PLAZA_RINGS.map((radius, index) => (
                <polygon
                  key={index}
                  ref={(node) => {
                    ringRefs.current[index] = node;
                  }}
                  points={octagonPoints(radius)}
                  className={index % 2 === 0 ? "am-plaza-ring" : "am-plaza-ring am-plaza-ring-soft"}
                  style={{ opacity: 0.22 }}
                />
              ))}
              <g className="am-plaza-spokes">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
                  const inner = polar(angle, 12);
                  const outer = polar(angle, 66);
                  return (
                    <line
                      key={angle}
                      x1={inner.x}
                      y1={inner.y}
                      x2={outer.x}
                      y2={outer.y}
                    />
                  );
                })}
              </g>
              <circle cx={CX} cy={CY} r="4" className="am-plaza-hub" />
              <line x1="300" y1="315" x2="460" y2="315" className="am-dim-line" />
              <line x1="300" y1="310" x2="300" y2="320" className="am-dim-tick" />
              <line x1="460" y1="310" x2="460" y2="320" className="am-dim-tick" />
              <text x="380" y="309" textAnchor="middle" className="am-dim-text">
                160.00 m
              </text>
              <text x="380" y="331" textAnchor="middle" className="am-plaza-caption">
                CENTRAL PLAZA
              </text>
              <text x="380" y="341" textAnchor="middle" className="am-plaza-sub">
                Community vote
              </text>
            </g>

            <g className="am-secondary-avenues">
              {SECONDARY_AVENUES.map((avenue, index) => {
                const start = polar(avenue.angle, 84);
                const end = polar(avenue.angle, avenue.end);
                return (
                  <line
                    key={avenue.angle}
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    pathLength={1}
                    className="am-avenue-line am-avenue-secondary"
                    style={{ transitionDelay: `${240 + index * 80}ms` }}
                  />
                );
              })}
            </g>

            <g className="am-neutral-blocks">
              {NEUTRAL_BLOCKS.map((block, index) => (
                <rect
                  key={`${block.x}-${block.y}-${index}`}
                  x={block.x}
                  y={block.y}
                  width={block.w}
                  height={block.h}
                  className="am-block am-neutral-block"
                  style={{ transitionDelay: `${760 + (index % 6) * 40}ms` }}
                />
              ))}
            </g>

            {DISTRICTS.map((district, index) => {
              const start = polar(district.angle, 84);
              const end = polar(district.angle, 190);
              const isActive = activeDistrict === district.id;
              return (
                <g
                  key={district.id}
                  className={`am-district am-district-${district.id}${isActive ? " is-active" : ""}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${district.label}. ${district.description} Go to section.`}
                  onClick={() => selectDistrict(district.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      selectDistrict(district.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredDistrict(district.id)}
                  onMouseLeave={() => setHoveredDistrict(null)}
                  onFocus={() => setHoveredDistrict(district.id)}
                  onBlur={() => setHoveredDistrict(null)}
                >
                  <line
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    pathLength={1}
                    className="am-avenue-line am-avenue-primary"
                    style={{ transitionDelay: `${300 + index * 80}ms` }}
                  />
                  <circle
                    ref={(node) => {
                      packetRefs.current[index] = node;
                    }}
                    cx={start.x}
                    cy={start.y}
                    r="2.3"
                    className="am-packet"
                  />
                  <g
                    className="am-district-blocks"
                    style={{ transitionDelay: `${760 + index * 80}ms` }}
                  >
                    {district.blocks.map((block, blockIndex) => (
                      <rect
                        key={`${district.id}-${blockIndex}`}
                        x={block.x}
                        y={block.y}
                        width={block.w}
                        height={block.h}
                        className="am-block"
                      />
                    ))}
                  </g>
                  <g
                    className="am-label"
                    style={{ transitionDelay: `${1180 + index * 40}ms` }}
                  >
                    <line
                      x1={district.leader.x1}
                      y1={district.leader.y1}
                      x2={district.leader.x2}
                      y2={district.leader.y2}
                      className="am-leader"
                    />
                    <text
                      x={district.labelX}
                      y={district.labelY}
                      textAnchor={district.anchor}
                      className="am-label-title"
                    >
                      {district.label}
                    </text>
                    <text
                      x={district.labelX}
                      y={district.labelY + 10}
                      textAnchor={district.anchor}
                      className="am-label-desc"
                    >
                      {district.description}
                    </text>
                    <line
                      x1={district.underline.x1}
                      y1={district.underline.y}
                      x2={district.underline.x2}
                      y2={district.underline.y}
                      className="am-label-underline"
                      style={{
                        transformOrigin: `${district.underline.x1}px ${district.underline.y}px`,
                      }}
                    />
                  </g>
                  <rect
                    x={district.hit.x}
                    y={district.hit.y}
                    width={district.hit.w}
                    height={district.hit.h}
                    className="am-district-hit"
                    fill="transparent"
                  />
                </g>
              );
            })}

            <g className="am-bottom-strip">
              <g className="am-north" aria-hidden="true">
                <path d="M46 446 L40 462 H52 Z" className="am-north-arrow" />
                <line x1="46" y1="432" x2="46" y2="462" className="am-north-line" />
                <text x="46" y="427" textAnchor="middle" className="am-mono">
                  N
                </text>
              </g>
              <g className="am-scale" aria-hidden="true">
                <line x1="556" y1="442" x2="706" y2="442" className="am-scale-line" />
                {SCALE_TICKS.map((tick) => {
                  const x = 556 + (tick / 100) * 150;
                  return (
                    <g key={tick}>
                      <line
                        x1={x}
                        y1="437"
                        x2={x}
                        y2="449"
                        className="am-scale-tick"
                      />
                      <text
                        x={x}
                        y="459"
                        textAnchor="middle"
                        className="am-mono"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}
                <text x="710" y="459" className="am-mono">
                  m
                </text>
              </g>
              <text x="90" y="460" className="am-mono">
                NETWORK / MASTERPLAN
              </text>
              <text x="380" y="460" textAnchor="middle" className="am-mono">
                SECTION PLAN — TOP VIEW
              </text>
              <text x="740" y="431" textAnchor="end" className="am-mono">
                DE&apos;SYSTEM // ABOUT
              </text>
            </g>
          </svg>
        </figure>
      </div>

      <div className="about-districts" role="group" aria-label="Masterplan districts">
        {aboutDistricts.map((card, index) => {
          const Icon = DISTRICT_ICONS[card.id];
          const active = activeCardId === card.id;
          return (
            <SectionReveal key={card.id} index={index} className="about-district-wrap">
              <button
                type="button"
                className={`about-district-card${active ? " is-active" : ""}`}
                aria-label={`${card.district} ${card.title}. ${card.description} Go to section.`}
                onClick={() => selectDistrict(card.id)}
                onMouseEnter={() => setHoveredDistrict(card.id)}
                onMouseLeave={() => setHoveredDistrict(null)}
                onFocus={() => setHoveredDistrict(card.id)}
                onBlur={() => setHoveredDistrict(null)}
              >
                <svg
                  className="about-district-border"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <rect
                    x="0.8"
                    y="0.8"
                    width="98.4"
                    height="98.4"
                    rx="3"
                    pathLength="1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                </svg>
                <span className="about-district-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48" width="34" height="34">
                    <polygon
                      points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                  </svg>
                  <Icon size={15} strokeWidth={1.7} />
                </span>
                <span className="about-district-copy">
                  <span className="about-district-kicker">{card.district}</span>
                  <span className="about-district-title">{card.title}</span>
                  <span className="about-district-desc">{card.description}</span>
                </span>
              </button>
            </SectionReveal>
          );
        })}
      </div>
    </section>
  );
}
