"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { prefersReducedMotion } from "@/lib/legal/animation";

const CX = 60;
const CY = 60;

function octagonPoints(radius: number): string {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI / 4) * index - Math.PI / 8;
    return `${(CX + radius * Math.cos(angle)).toFixed(2)},${(CY + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

const OCTAGON_OUTER = octagonPoints(54);
const OCTAGON_INNER = octagonPoints(43);
const DEGREE_TICKS = Array.from({ length: 8 }, (_, index) => {
  const angle = (Math.PI / 4) * index - Math.PI / 2;
  return {
    x1: CX + 46 * Math.cos(angle),
    y1: CY + 46 * Math.sin(angle),
    x2: CX + 54 * Math.cos(angle),
    y2: CY + 54 * Math.sin(angle),
  };
});

/**
 * About right-rail compass rose.
 * The needle turns one octant (45deg) per active section with a spring
 * (stiffness 90, damping 16). Degree ticks and cardinals stay fixed.
 * Reduced motion keeps the needle pointing north.
 */
export function CompassRose({ activeIndex = 0 }: { activeIndex?: number }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(
        media.matches ||
          document.documentElement.classList.contains("reduce-motion") ||
          prefersReducedMotion(),
      );
    };
    sync();
    media.addEventListener("change", sync);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => {
      media.removeEventListener("change", sync);
      observer.disconnect();
    };
  }, []);

  const target = reduced ? 0 : Math.max(0, activeIndex) * 45;

  return (
    <svg
      viewBox="0 0 120 120"
      className="legal-compass-rose"
      aria-hidden="true"
      focusable="false"
      data-compass-rose="true"
    >
      <g className="legal-compass-fixed">
        <line x1={CX} y1="2" x2={CX} y2="118" />
        <line x1="2" y1={CY} x2="118" y2={CY} />
        <line x1="18" y1="18" x2="102" y2="102" />
        <line x1="102" y1="18" x2="18" y2="102" />
        <polygon points={OCTAGON_OUTER} className="legal-compass-octagon" />
        <polygon points={OCTAGON_INNER} className="legal-compass-octagon-soft" />
        <circle cx={CX} cy={CY} r="31" />
        <circle cx={CX} cy={CY} r="7" />
        {DEGREE_TICKS.map((tick, index) => (
          <line key={index} {...tick} className="legal-compass-tick" />
        ))}
        <text x={CX} y="12" textAnchor="middle" className="legal-compass-cardinal">
          N
        </text>
        <text x="109" y={CY + 3} textAnchor="middle" className="legal-compass-cardinal">
          E
        </text>
        <text x={CX} y="113" textAnchor="middle" className="legal-compass-cardinal">
          S
        </text>
        <text x="11" y={CY + 3} textAnchor="middle" className="legal-compass-cardinal">
          W
        </text>
        <text x="98" y="20" className="legal-compass-degree">
          45°
        </text>
        <text x="99" y="103" className="legal-compass-degree">
          135°
        </text>
        <text x="8" y="103" className="legal-compass-degree">
          225°
        </text>
        <text x="8" y="20" className="legal-compass-degree">
          315°
        </text>
      </g>
      <motion.g
        className="legal-compass-needle-wrap"
        style={{ transformOrigin: `${CX}px ${CY}px` }}
        initial={{ rotate: 0 }}
        animate={{ rotate: target }}
        transition={
          reduced
            ? { duration: 0 }
            : { type: "spring", stiffness: 90, damping: 16, mass: 1 }
        }
        data-compass-needle="true"
      >
        <rect x="0" y="0" width="120" height="120" fill="none" />
        <path
          d={`M ${CX} ${CY - 35} L ${CX + 4.5} ${CY} L ${CX} ${CY + 22} L ${CX - 4.5} ${CY} Z`}
          className="legal-compass-needle"
        />
        <path
          d={`M ${CX} ${CY - 35} L ${CX + 4.5} ${CY} L ${CX - 4.5} ${CY} Z`}
          className="legal-compass-needle-north"
        />
        <circle cx={CX} cy={CY} r="2.4" className="legal-compass-hub" />
      </motion.g>
    </svg>
  );
}
