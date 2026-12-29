"use client";

import { ArrowUpRight } from "lucide-react";
import { privacyOverviewCards } from "@/content/legal/privacy";
import { scrollToLegalSection } from "@/lib/legal/animation";
import { SectionReveal } from "@/components/legal/SectionReveal";

export function PrivacyOverview() {
  return (
    <section className="legal-overview" aria-labelledby="privacy-overview-heading">
      <div className="legal-overview-head">
        <p className="legal-blueprint-kicker">FIG. 02 — PRIVACY OVERVIEW</p>
        <h2 id="privacy-overview-heading" className="legal-overview-title">
          Privacy at a glance
        </h2>
        <p className="legal-overview-sub">
          Six starting points. Each card links to the full clause below.
        </p>
      </div>
      <div className="legal-overview-grid">
        {privacyOverviewCards.map((card, index) => (
          <SectionReveal key={card.number} index={index} className="legal-overview-item">
            <button
              type="button"
              className="overview-card"
              onClick={() => scrollToLegalSection(card.sectionId)}
              aria-label={`Read ${card.title} in full`}
            >
              <svg
                className="overview-card-border"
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
              <span className="overview-card-number" aria-hidden="true">
                {card.number}
              </span>
              <span className="overview-card-copy">
                <span className="overview-card-title">{card.title}</span>
                <span className="overview-card-desc">{card.description}</span>
              </span>
              <ArrowUpRight
                size={16}
                className="overview-card-arrow"
                aria-hidden="true"
              />
            </button>
          </SectionReveal>
        ))}
      </div>
    </section>
  );
}
