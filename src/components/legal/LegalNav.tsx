"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { UserRound } from "lucide-react";
import { LEGAL_MOTION, prefersReducedMotion, staggerDelay } from "@/lib/legal/animation";
import { LEGAL_NAV_ITEMS, type LegalNavItem } from "@/lib/legal/legal-nav";
import { SITE } from "@/lib/site";
import { PolyhedronGeometry } from "@/components/legal/PolyhedronGeometry";
import { ConcentricOctagons } from "@/components/legal/ConcentricOctagons";
import { TopographicContours } from "@/components/legal/TopographicContours";
import { TraceryWindow } from "@/components/legal/TraceryWindow";

const OCTAGON_POINTS = "15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15";

function OctagonIcon({
  item,
  hovered,
  reduced,
}: {
  item: LegalNavItem;
  hovered: boolean;
  reduced: boolean;
}) {
  const Icon = item.icon;
  const rotate = hovered ? LEGAL_MOTION.octagonStepDeg : 0;
  return (
    <span className="legal-nav-octagon" aria-hidden="true">
      <motion.svg
        viewBox="0 0 48 48"
        className="legal-nav-octagon-shape"
        animate={{ rotate }}
        transition={
          reduced
            ? { duration: 0 }
            : { type: "spring", stiffness: 260, damping: 24, mass: 0.8 }
        }
      >
        <polygon
          points={OCTAGON_POINTS}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
        />
      </motion.svg>
      {item.id === "about" ? (
        <svg
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          className="legal-nav-icon legal-nav-icon-about"
          aria-hidden="true"
        >
          <path d="M8 7.1v4.5" />
          <circle cx="8" cy="4.55" r="0.95" fill="currentColor" stroke="none" />
        </svg>
      ) : item.id === "faq" ? (
        <svg
          viewBox="0 0 16 16"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="legal-nav-icon legal-nav-icon-faq"
          aria-hidden="true"
        >
          <path d="M2.4 4.1h5.2M2.4 8h4.3M2.4 11.9h5.2" />
          <path d="M10.7 5.1a1.8 1.8 0 1 1 2.4 2.4c-.9.4-1.1.8-1.1 1.5" />
          <circle cx="12" cy="11.8" r="0.72" fill="currentColor" stroke="none" />
        </svg>
      ) : (
        <Icon size={16} strokeWidth={1.65} className="legal-nav-icon" />
      )}
    </span>
  );
}

function NavRow({
  item,
  active,
  reduced,
  index,
}: {
  item: LegalNavItem;
  active: boolean;
  reduced: boolean;
  index: number;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <li style={{ animationDelay: `${staggerDelay(index)}ms` }}>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`legal-nav-link${active ? " is-active" : ""}`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
      >
        <OctagonIcon item={item} hovered={hovered} reduced={reduced} />
        <span className="legal-nav-copy">
          <span className="legal-nav-label">{item.label}</span>
        </span>
      </Link>
    </li>
  );
}

export function LegalNav({
  activeId,
  geometry = "polyhedron",
}: {
  activeId?: LegalNavItem["id"];
  geometry?: "polyhedron" | "octagons" | "contours" | "tracery";
}) {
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
    return () => media.removeEventListener("change", sync);
  }, []);

  return (
    <nav className="legal-nav" aria-label="Legal and help pages">
      <div className="legal-nav-inner">
        <Link
          href="/"
          className="legal-brand"
          aria-label={`${SITE.name} home`}
        >
          <Image
            src={SITE.logo}
            alt={SITE.name}
            width={406}
            height={396}
            className="legal-brand-logo"
            priority
          />
          <span className="legal-brand-wordmark">{SITE.name}</span>
        </Link>

        <ul className="legal-nav-list">
          {LEGAL_NAV_ITEMS.map((item, index) => (
            <NavRow
              key={item.id}
              item={item}
              active={item.id === activeId}
              reduced={reduced}
              index={index}
            />
          ))}
        </ul>

        <div className="legal-nav-footer-space" aria-hidden="true" />
        <div className="legal-nav-bottom">
          <Link href="/settings" className="legal-account-compact" aria-label="Account and settings">
            <UserRound size={14} strokeWidth={1.7} aria-hidden="true" />
            <span>Account</span>
          </Link>
          <div className="legal-nav-polyhedron" aria-hidden="true">
            {geometry === "octagons" ? (
              <ConcentricOctagons />
            ) : geometry === "contours" ? (
              <TopographicContours />
            ) : geometry === "tracery" ? (
              <TraceryWindow />
            ) : (
              <PolyhedronGeometry />
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
