"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/legal/animation";

const NODES = [
  { id: "you", label: "YOU", x: 86, y: 54 },
  { id: "device", label: "DEVICE", x: 292, y: 54 },
  { id: "system", label: "DE'SYSTEM", x: 526, y: 54 },
  { id: "processors", label: "PROCESSORS", x: 764, y: 54 },
  { id: "local", label: "LOCAL AI", x: 292, y: 132, small: true },
];

const MAIN_PATH = "M 124 54 H 216 V 40 H 430 V 66 H 640 V 54 H 726";
const LOCAL_PATH = "M 264 82 V 112 H 320 V 82";

function octagon(cx: number, cy: number, r: number): string {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI / 4) * index - Math.PI / 8;
    return `${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

export function LocalFirstFlow() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const mainPathRef = useRef<SVGPathElement | null>(null);
  const localPathRef = useRef<SVGPathElement | null>(null);
  const mainPacketRef = useRef<SVGGElement | null>(null);
  const localPacketRef = useRef<SVGGElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      return;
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
    if (!inView) return;
    const mainPath = mainPathRef.current;
    const localPath = localPathRef.current;
    const mainPacket = mainPacketRef.current;
    const localPacket = localPacketRef.current;
    if (!mainPath || !localPath || !mainPacket || !localPacket) return;

    if (prefersReducedMotion()) {
      return;
    }

    const mainLength = mainPath.getTotalLength();
    const localLength = localPath.getTotalLength();
    const period = 4000;
    let frame = 0;
    let visible = true;
    let hidden = document.hidden;
    const start = performance.now();

    const paint = (now: number) => {
      const t = (((now - start) % period) + period) % period / period;
      const mainPoint = mainPath.getPointAtLength(t * mainLength);
      const localPoint = localPath.getPointAtLength(t * localLength);
      mainPacket.setAttribute(
        "transform",
        `translate(${mainPoint.x.toFixed(2)} ${mainPoint.y.toFixed(2)})`,
      );
      localPacket.setAttribute(
        "transform",
        `translate(${localPoint.x.toFixed(2)} ${localPoint.y.toFixed(2)})`,
      );
    };

    const loop = (now: number) => {
      frame = 0;
      if (!visible || hidden) return;
      paint(now);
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
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) resume();
        else pause();
      },
      { threshold: 0.01 },
    );
    observer.observe(wrapRef.current as HTMLElement);
    document.addEventListener("visibilitychange", onVisibility);
    mainPacket.style.opacity = "1";
    localPacket.style.opacity = "1";
    paint(performance.now());
    resume();

    return () => {
      pause();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [inView]);

  return (
    <section
      ref={wrapRef}
      className={`local-flow-card${inView ? " is-in-view" : ""}`}
      aria-labelledby="local-flow-caption"
    >
      <div className="local-flow-head">
        <p className="pv-mono pv-caption">LOCAL-FIRST FLOW</p>
        <span className="local-flow-note">Local AI stays on your device</span>
      </div>
      <svg
        className="local-flow-svg"
        viewBox="0 0 880 164"
        role="img"
        aria-labelledby="local-flow-caption"
      >
        <defs>
          <pattern id="lf-grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M22 0H0V22" fill="none" stroke="currentColor" strokeWidth="0.35" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="880" height="164" fill="url(#lf-grid)" className="pv-grid-bg" />
        <g className="pv-reg" aria-hidden="true">
          <path d="M12 26V12H26M854 12H868V26M12 138V152H26M854 152H868V138" />
        </g>

        <path ref={mainPathRef} d={MAIN_PATH} pathLength="1" className="lf-path lf-path-main" />
        <path ref={localPathRef} d={LOCAL_PATH} pathLength="1" className="lf-path lf-path-local" />

        {NODES.map((node) => (
          <g key={node.id} className={`lf-node lf-node-${node.id}`}>
            <polygon
              points={octagon(node.x, node.y, node.small ? 26 : 30)}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <text
              x={node.x}
              y={node.y + 3}
              textAnchor="middle"
              className="pv-mono lf-node-label"
            >
              {node.label === "DE'SYSTEM" ? "DE'SYSTEM" : node.label}
            </text>
          </g>
        ))}
        <text x="338" y="100" textAnchor="start" className="pv-mono lf-branch-label">
          LOCAL AI BRANCH · ON DEVICE
        </text>

        <g ref={mainPacketRef} className="lf-packet lf-packet-main" style={{ opacity: 0 }}>
          <circle r="4.2" />
        </g>
        <g ref={localPacketRef} className="lf-packet lf-packet-local" style={{ opacity: 0 }}>
          <circle r="4.2" />
        </g>
      </svg>
      <span id="local-flow-caption" className="sr-only">
        Local-first flow: You to Device to De&apos;System to Processors, with a
        Local AI branch that loops between Device and Local AI only.
      </span>
    </section>
  );
}
