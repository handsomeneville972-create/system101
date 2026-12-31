"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

const OCTAGON = "15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15";

/**
 * Help signpost geometry: octagon centre, arrows at 45 degree octants and
 * degree marks. The arrow turns theta = activeSectionIndex * 45deg with a
 * spring (stiffness 90, damping 16), one octant per section while scrolling.
 */
export function HelpSignpost({ activeIndex }: { activeIndex: number }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(
        media.matches || document.documentElement.classList.contains("reduce-motion"),
      );
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const theta = Math.max(0, activeIndex) * 45;

  return (
    <svg
      viewBox="0 0 140 140"
      width="124"
      height="124"
      className="help-signpost"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor">
        {/* outer degree ring */}
        <circle cx="70" cy="70" r="58" strokeWidth="0.9" opacity="0.8" />
        <circle cx="70" cy="70" r="46" strokeWidth="0.7" opacity="0.5" strokeDasharray="2 4" />

        {/* degree marks, one every 22.5 degrees; long ones every 90 */}
        {Array.from({ length: 16 }).map((_, index) => {
          const angle = (index * 22.5 * Math.PI) / 180;
          const long = index % 4 === 0;
          const inner = long ? 50 : 54;
          return (
            <line
              key={index}
              x1={70 + Math.cos(angle) * inner}
              y1={70 + Math.sin(angle) * inner}
              x2={70 + Math.cos(angle) * 58}
              y2={70 + Math.sin(angle) * 58}
              strokeWidth={long ? 1 : 0.7}
              opacity={long ? 0.85 : 0.5}
            />
          );
        })}

        {/* octagon centre */}
        <g transform="translate(46 46) scale(2)">
          <polygon points={OCTAGON} strokeWidth="0.65" />
        </g>

        {/* sign arms at the four diagonal octants */}
        {[45, 135, 225, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={70 + Math.cos(rad) * 20}
              y1={70 + Math.sin(rad) * 20}
              x2={70 + Math.cos(rad) * 38}
              y2={70 + Math.sin(rad) * 38}
              strokeWidth="1"
              opacity="0.75"
            />
          );
        })}

        {/* needle group: theta = activeIndex * 45deg */}
        <motion.g
          animate={{ rotate: theta }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 90, damping: 16, mass: 1 }
          }
          style={{ transformOrigin: "70px 70px" }}
        >
          <line x1="70" y1="70" x2="70" y2="22" strokeWidth="1.2" />
          <polygon points="70,16 75,27 65,27" fill="currentColor" stroke="none" />
          <circle cx="70" cy="70" r="3" fill="currentColor" stroke="none" />
        </motion.g>
      </g>

      {/* centre question mark */}
      <text x="70" y="76" textAnchor="middle" className="help-signpost-mark">
        ?
      </text>

      {/* degree labels */}
      <text x="70" y="122" textAnchor="middle" className="help-signpost-degree">
        0°
      </text>
      <text x="122" y="40" textAnchor="middle" className="help-signpost-degree">
        45°
      </text>
    </svg>
  );
}
