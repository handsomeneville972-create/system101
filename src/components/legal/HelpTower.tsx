"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { easeOutCubic, prefersReducedMotion } from "@/lib/legal/animation";
import { helpLayers } from "@/content/legal/help";

/* Geometry: flat axonometric octagonal slabs separated along a central axis. */
const VIEW_W = 860;
const VIEW_H = 430;
const CX = 430;
const BASE_Y = 372;
const GAP = 46;
const RX = 132;
const RY = 31;
const THICKNESS = 9;
const AXIS_TOP = 26;
const AXIS_BOTTOM = 398;
const EXPLODE_MS = 800;

type HoverTarget = number | "beacon" | null;

function octagon(cx: number, cy: number, rx: number, ry: number): [number, number][] {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = ((22.5 + index * 45) * Math.PI) / 180;
    return [
      Number((cx + Math.cos(angle) * rx).toFixed(2)),
      Number((cy + Math.sin(angle) * ry).toFixed(2)),
    ];
  });
}

function pointsString(points: [number, number][]): string {
  return points.map(([x, y]) => `${x},${y}`).join(" ");
}

const TOP = octagon(0, 0, RX, RY);
const INNER = octagon(0, 0, RX * 0.62, RY * 0.62);

/* Front band connects the four front vertices of the top and bottom faces. */
const FRONT = [0, 1, 2, 3];
const SIDE_POINTS: [number, number][] = [
  ...FRONT.map((index) => TOP[index]),
  ...[...FRONT].reverse().map((index) => [TOP[index][0], TOP[index][1] + THICKNESS] as [number, number]),
];

/* Spiral staircase path wrapping the tower from the base to the beacon. */
const SPIRAL_STEPS = 120;
const SPIRAL: { x: number; y: number; theta: number }[] = Array.from(
  { length: SPIRAL_STEPS + 1 },
  (_, index) => {
    const t = index / SPIRAL_STEPS;
    const theta = t * Math.PI * 2 * 3.2;
    const y = BASE_Y - t * 252;
    return {
      x: CX + Math.cos(theta) * 142,
      y: y + Math.sin(theta) * 34,
      theta,
    };
  },
);
const SPIRAL_D = SPIRAL.map(
  (point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
).join(" ");
const SPIRAL_TREADS = SPIRAL.filter((_, index) => index % 10 === 0 && index > 0).map((point) => ({
  x1: Number(point.x.toFixed(1)),
  y1: Number((point.y - 2).toFixed(1)),
  x2: Number((CX + Math.cos(point.theta) * 170).toFixed(1)),
  y2: Number((point.y + Math.sin(point.theta) * 6 - 6).toFixed(1)),
}));

function yFinal(index: number) {
  return BASE_Y - index * GAP;
}

export function HelpTower({
  onPick,
  activeSection,
}: {
  onPick: (sectionId: string) => void;
  activeSection: string;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const layerRefs = useRef<(SVGGElement | null)[]>([]);
  const clipRef = useRef<SVGRectElement | null>(null);
  const ringRefs = useRef<(SVGCircleElement | null)[]>([]);
  const [settled, setSettled] = useState(false);
  const [hovered, setHovered] = useState<HoverTarget>(null);

  const applyExplosion = useCallback((p: number) => {
    const eased = easeOutCubic(p);
    layerRefs.current.forEach((element, index) => {
      if (!element) return;
      const offset = -index * GAP * (1 - eased);
      element.setAttribute("transform", `translate(${CX} ${(yFinal(index) + offset).toFixed(2)})`);
    });
    if (clipRef.current) {
      clipRef.current.setAttribute(
        "height",
        (eased * (AXIS_BOTTOM - AXIS_TOP)).toFixed(2),
      );
    }
  }, []);

  /* Explosion: y_i = i * GAP * easeOutCubic(p), p 0 to 1 over 800ms. */
  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;

    let frame = 0;
    let started = false;

    const finish = () => {
      applyExplosion(1);
      setSettled(true);
    };

    const start = () => {
      if (started) return;
      started = true;
      if (prefersReducedMotion()) {
        finish();
        return;
      }
      const startTime = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - startTime) / EXPLODE_MS);
        applyExplosion(p);
        if (p < 1) frame = window.requestAnimationFrame(step);
        else setSettled(true);
      };
      frame = window.requestAnimationFrame(step);
    };

    if (prefersReducedMotion()) {
      finish();
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      start();
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          start();
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [applyExplosion]);

  /* Beacon rings pulse while in view: r_i = r0 + i*12 + 2*sin(t+i), opacity 0.24 + 0.08*sin(t+i). */
  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;

    let frame = 0;
    let visible = false;
    const startTime = performance.now();

    const paint = (time: number) => {
      ringRefs.current.forEach((circle, index) => {
        if (!circle) return;
        const r = 30 + index * 12 + 2 * Math.sin(time + index);
        circle.setAttribute("r", r.toFixed(2));
        circle.setAttribute("opacity", (0.24 + 0.08 * Math.sin(time + index)).toFixed(3));
      });
    };

    const staticRings = () => {
      ringRefs.current.forEach((circle, index) => {
        if (!circle) return;
        circle.setAttribute("r", String(30 + index * 12));
        circle.setAttribute("opacity", "0.24");
      });
    };

    const tick = (now: number) => {
      if (!visible) return;
      paint((now - startTime) / 1000);
      frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (prefersReducedMotion()) {
        staticRings();
        return;
      }
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(tick);
    };

    if (prefersReducedMotion()) {
      staticRings();
      return;
    }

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
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, []);

  const pick = (sectionId: string) => onPick(sectionId);
  const onLayerKey = (event: React.KeyboardEvent, sectionId: string) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(sectionId);
    }
  };

  const sectionFor = (sectionId: string) =>
    sectionId.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className={`help-tower${settled ? " is-settled" : ""}`}
      role="group"
      aria-label="Exploded help tower. Choose a layer to jump to its help section."
    >
      <defs>
        <clipPath id="help-tower-axis-clip">
          <rect
            ref={clipRef}
            x={CX - 2}
            y={AXIS_TOP}
            width={4}
            height={0}
          />
        </clipPath>
      </defs>

      {/* blueprint labels */}
      <g className="help-tower-label" fill="#A8A8A8">
        <text x="20" y="24">
          FIG. 01 — HELP TOWER
        </text>
        <text x="676" y="24" textAnchor="end">
          EXPLODED AXONOMETRIC
        </text>
        <text x="20" y="420">
          SCALE 1:200
        </text>
        <text x="676" y="420" textAnchor="end">
          DE&apos;SYSTEM, HELP SECTION
        </text>
      </g>

      {/* corner registration marks */}
      <g stroke="#555555" strokeWidth="1" fill="none">
        <path d="M10 18h10M10 18v10" />
        <path d="M686 18h-10M686 18v10" />
        <path d="M10 414h10M10 414v-10" />
        <path d="M686 414h-10M686 414v-10" />
      </g>

      {/* central assembly axis, drawn by clip height = p * axis length */}
      <g clipPath="url(#help-tower-axis-clip)">
        <line
          x1={CX}
          y1={AXIS_TOP}
          x2={CX}
          y2={AXIS_BOTTOM}
          stroke="#8A8A8A"
          strokeWidth="1"
          strokeDasharray="5 5"
        />
      </g>

      {/* spiral staircase, draws after the layers settle */}
      <g className="help-stair-spiral" fill="none" stroke="#9A9A9A" strokeWidth="1">
        <path d={SPIRAL_D} pathLength={1} className="help-tower-stair" />
        <g strokeWidth="0.8" opacity="0.8">
          {SPIRAL_TREADS.map((tread) => (
            <line key={`${tread.x1}-${tread.y1}`} {...tread} />
          ))}
        </g>
      </g>

      {/* tower layers, bottom (01) to top (06) */}
      {helpLayers.map((layer, index) => {
        const active = activeSection === layer.sectionId;
        const dim = hovered !== null && hovered !== index;
        return (
          <g
            key={layer.number}
            ref={(element) => {
              layerRefs.current[index] = element;
            }}
            transform={`translate(${CX} ${yFinal(index) - index * GAP})`}
            className={`help-layer-wrap${active ? " is-active" : ""}`}
          >
            <g
              className={`help-tower-layer${hovered === index ? " is-lit" : ""}${dim ? " is-dim" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`${layer.label} layer. Go to ${sectionFor(layer.sectionId)}.`}
              onClick={() => pick(layer.sectionId)}
              onKeyDown={(event) => onLayerKey(event, layer.sectionId)}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
            >
              <polygon points={pointsString(SIDE_POINTS)} className="help-tower-slab-side" />
              <polygon points={pointsString(TOP)} className="help-tower-slab-top" />
              <polygon
                points={pointsString(TOP)}
                transform={`translate(0 ${THICKNESS})`}
                className="help-tower-slab-bottom"
              />
              <polygon points={pointsString(INNER)} className="help-tower-slab-inner" />
              {FRONT.map((vertex) => (
                <line
                  key={vertex}
                  x1={TOP[vertex][0]}
                  y1={TOP[vertex][1]}
                  x2={TOP[vertex][0]}
                  y2={TOP[vertex][1] + THICKNESS}
                  className="help-tower-slab-edge"
                />
              ))}
              <line x1={-RX} y1={0} x2={RX} y2={0} className="help-tower-slab-axis" />
              <line x1={0} y1={-RY} x2={0} y2={RY} className="help-tower-slab-axis" />
              <text x={-RX + 16} y={4} className="help-tower-layer-num">
                {String(layer.number).padStart(2, "0")}
              </text>
            </g>
          </g>
        );
      })}

      {/* leader lines and labels */}
      {helpLayers.map((layer, index) => {
        const y = yFinal(index);
        const isLeft = index % 2 === 1;
        const labelX = isLeft ? 250 : 610;
        const anchor = isLeft ? "end" : "start";
        const lineStart = isLeft ? 258 : 602;
        const lineEnd = isLeft ? CX - RX - 8 : CX + RX + 8;
        const dim = hovered !== null && hovered !== index;
        const underlineX = isLeft ? labelX - 86 : labelX;
        return (
          <g
            key={layer.number}
            className="help-leader-reveal"
            style={{ transitionDelay: `${index * 80}ms` }}
          >
            <g
              className={`help-leader${hovered === index ? " is-lit" : ""}${dim ? " is-dim" : ""}${isLeft ? " is-left" : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`${layer.label}: ${layer.sub}`}
              onClick={() => pick(layer.sectionId)}
              onKeyDown={(event) => onLayerKey(event, layer.sectionId)}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
            >
              <line
                x1={lineStart}
                y1={y - 6}
                x2={lineEnd}
                y2={y}
                stroke="#8A8A8A"
                strokeWidth="1"
              />
              <circle cx={lineEnd} cy={y} r="2" fill="#EDEDED" />
              <text x={labelX} y={y - 12} textAnchor={anchor} className="help-leader-num">
                {String(layer.number).padStart(2, "0")}
              </text>
              <text x={labelX} y={y + 3} textAnchor={anchor} className="help-leader-title">
                {layer.label}
              </text>
              <rect
                x={underlineX}
                y={y + 7}
                width="86"
                height="1"
                className="help-leader-underline"
              />
              <text x={labelX} y={y + 18} textAnchor={anchor} className="help-leader-sub">
                {layer.sub}
              </text>
            </g>
          </g>
        );
      })}

      {/* dimension marks for the layer gap */}
      <g className="help-tower-dim" stroke="#7E7E7E" strokeWidth="0.8" fill="none">
        <line x1="702" y1={yFinal(0)} x2="702" y2={yFinal(5)} />
        {helpLayers.map((layer, index) => (
          <line
            key={layer.number}
            x1="696"
            y1={yFinal(index)}
            x2="708"
            y2={yFinal(index)}
          />
        ))}
        <text x="712" y={yFinal(0) - 8} className="help-tower-label" fill="#A8A8A8">
          GAP
        </text>
      </g>

      {/* help beacon at the top: octagon with question mark and radiating rings */}
      <g
        className={`help-beacon${hovered === "beacon" ? " is-lit" : ""}${hovered !== null && hovered !== "beacon" ? " is-dim" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Help beacon. Go to the first help section."
        onClick={() => pick(helpLayers[0].sectionId)}
        onKeyDown={(event) => onLayerKey(event, helpLayers[0].sectionId)}
        onMouseEnter={() => setHovered("beacon")}
        onMouseLeave={() => setHovered(null)}
        onFocus={() => setHovered("beacon")}
        onBlur={() => setHovered(null)}
      >
        <g fill="none" stroke="#EDEDED">
          {[0, 1, 2].map((index) => (
            <circle
              key={index}
              ref={(element) => {
                ringRefs.current[index] = element;
              }}
              cx={CX}
              cy={58}
              r={30 + index * 12}
              opacity="0.24"
              strokeWidth="0.8"
            />
          ))}
          <polygon
            points={pointsString(octagon(CX, 58, 24, 24))}
            className="help-beacon-octagon"
            strokeWidth="1.2"
          />
          <text x={CX} y={66} textAnchor="middle" className="help-beacon-mark">
            ?
          </text>
        </g>
      </g>
    </svg>
  );
}
