"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LEGAL_SUPPORT_EMAIL } from "@/lib/legal/legal-nav";
import { SITE } from "@/lib/site";
import { BackToTopButton } from "@/components/legal/BackToTopButton";
import { TopographicContours } from "@/components/legal/TopographicContours";

type FooterLink = { href: string; label: string; delay: number };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Legal",
    links: [
      { href: "/legal/terms", label: "Terms", delay: 0 },
      { href: "/privacy", label: "Privacy", delay: 40 },
    ],
  },
  {
    title: "Explore",
    links: [
      { href: "/about", label: "About", delay: 80 },
      { href: "/how-it-works", label: "Help", delay: 120 },
      { href: "/faq", label: "FAQ", delay: 160 },
    ],
  },
  {
    title: "Support",
    links: [
      { href: `mailto:${LEGAL_SUPPORT_EMAIL}`, label: LEGAL_SUPPORT_EMAIL, delay: 200 },
      { href: "/how-it-works#help", label: "Help center", delay: 240 },
    ],
  },
];

export function LegalFooter({
  version,
  lastUpdated,
  year,
  documentLabel = "Terms",
}: {
  version: string;
  lastUpdated: string;
  year: number;
  variant?: "terms" | "privacy" | "about";
  documentLabel?: string;
}) {
  const footerRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      ref={footerRef}
      className={`legal-footer${visible ? " is-visible" : ""}`}
      aria-label="Legal footer"
    >
      <div className="legal-footer-dimension" aria-hidden="true">
        <svg viewBox="0 0 1000 24" preserveAspectRatio="none">
          <line
            x1="8"
            y1="12"
            x2="992"
            y2="12"
            pathLength="1"
            className="legal-footer-dimension-line"
          />
          <line x1="8" y1="3" x2="8" y2="21" pathLength="1" className="legal-footer-dimension-tick" />
          <line x1="992" y1="3" x2="992" y2="21" pathLength="1" className="legal-footer-dimension-tick" />
          <line x1="250" y1="8" x2="250" y2="16" pathLength="1" className="legal-footer-dimension-tick" />
          <line x1="500" y1="8" x2="500" y2="16" pathLength="1" className="legal-footer-dimension-tick" />
          <line x1="750" y1="8" x2="750" y2="16" pathLength="1" className="legal-footer-dimension-tick" />
        </svg>
        <span className="legal-footer-dimension-label">
          DE&apos;SYSTEM // NETWORK STRUCTURE
        </span>
      </div>

      <div className="legal-footer-grid">
        <div className="legal-footer-brand">
          <div className="legal-footer-geometry" aria-hidden="true">
            <TopographicContours />
          </div>
          <Link href="/" className="legal-footer-brand-link" aria-label={`${SITE.name} home`}>
            <Image
              src={SITE.logo}
              alt={SITE.name}
              width={406}
              height={396}
              className="legal-footer-logo"
            />
            <span className="legal-footer-wordmark">{SITE.name}</span>
          </Link>
          <p className="legal-footer-tagline">
            Fair votes. Organised guilds. Your network.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title} className="legal-footer-column">
            <h2 className="legal-footer-heading">{column.title}</h2>
            <ul className="legal-footer-links">
              {column.links.map((link) => (
                <li
                  key={`${column.title}-${link.label}`}
                  className="legal-footer-link-wrap"
                  style={{ transitionDelay: `${link.delay}ms` }}
                >
                  {link.href.startsWith("mailto:") ? (
                    <a href={link.href} className="legal-footer-link">
                      <span>{link.label}</span>
                    </a>
                  ) : (
                    <Link href={link.href} className="legal-footer-link">
                      <span>{link.label}</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="legal-footer-bottom">
        <p className="legal-footer-copy">
          © {year} {SITE.name}
        </p>
        <p className="legal-footer-meta">
          {documentLabel} version {version} {"\u00b7"} Last updated {lastUpdated}
        </p>
        <div className="legal-footer-top">
          <BackToTopButton />
        </div>
      </div>
    </footer>
  );
}
