"use client";

import { ArrowUpRight } from "lucide-react";
import { aboutOverviewCards } from "@/content/legal/about";
import { scrollToLegalSection } from "@/lib/legal/animation";
import { SectionReveal } from "@/components/legal/SectionReveal";

export function AboutOverview() {
  return (
    <section className="legal-overview about-overview" aria-labelledby="about-overview-heading">
      <div className="legal-overview-head">
        <p className="legal-blueprint-kicker">SECTION OVERVIEW</p>
        <h2 id="about-overview-heading" className="legal-overview-title">
          About at a glance
        </h2>
        <p className="legal-overview-sub">
          Six starting points. Each card links to the full section below.
        </p>
      </div>
      <div className="legal-overview-grid about-overview-grid">
        {aboutOverviewCards.map((card, index) => (
          <SectionReveal key={card.number} index={index} className="legal-overview-item">
            <a
              href={`#${card.sectionId}`}
              className="overview-card about-overview-card"
              onClick={(event) => {
                event.preventDefault();
                scrollToLegalSection(card.sectionId);
              }}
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
            </a>
          </SectionReveal>
        ))}
      </div>
    </section>
  );
}
