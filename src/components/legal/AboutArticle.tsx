import Link from "next/link";
import { CalendarDays, Link as LinkIcon } from "lucide-react";
import { AboutMasterplan } from "@/components/legal/AboutMasterplan";
import { AboutOverview } from "@/components/legal/AboutOverview";
import { PassRuleVisual } from "@/components/legal/PassRuleVisual";
import { SectionReveal } from "@/components/legal/SectionReveal";
import { HeroSummary, SummaryCallout } from "@/components/legal/SummaryCallout";
import { SupportCard } from "@/components/legal/SupportCard";
import { TableOfContents } from "@/components/legal/TableOfContents";
import {
  aboutDocument,
  aboutToc,
  type AboutBlock,
} from "@/content/legal/about";

function SectionHeading({
  id,
  number,
  title,
}: {
  id: string;
  number: number;
  title: string;
}) {
  return (
    <div className="legal-section-heading-block">
      <div className="legal-section-heading-row">
        <span className="legal-octagon-marker" aria-hidden="true">
          <svg viewBox="0 0 48 48" className="legal-octagon-marker-shape">
            <polygon
              points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </svg>
          <span className="legal-octagon-marker-text">
            {String(number).padStart(2, "0")}
          </span>
        </span>
        <h2
          id={`${id}-heading`}
          data-legal-heading
          tabIndex={-1}
          className="legal-section-heading"
        >
          {title}{" "}
          <a
            href={`#${id}`}
            className="legal-anchor-link"
            aria-label={`Link to ${title}`}
          >
            <LinkIcon size={14} aria-hidden="true" />
          </a>
        </h2>
      </div>
      <div className="legal-heading-dimension" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}

function AboutBlockView({ block }: { block: AboutBlock }) {
  if (block.kind === "paragraph") {
    return <p className="legal-paragraph">{block.text}</p>;
  }
  if (block.kind === "subheading") {
    return <h3 className="legal-subheading">{block.text}</h3>;
  }
  if (block.kind === "list") {
    return (
      <ul className="legal-list">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  if (block.kind === "table") {
    return (
      <div className="legal-data-table-wrap about-table-wrap">
        <table className="legal-data-table about-plan-table">
          <caption>{block.caption}</caption>
          <thead>
            <tr>
              {block.headers.map((header) => (
                <th key={header} scope="col">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row[0]}>
                <th scope="row">{row[0]}</th>
                {row.slice(1).map((cell, index) => (
                  <td key={`${row[0]}-${index}`} data-label={block.headers[index + 1]}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (block.kind === "visual") {
    if (block.visual === "pass-rule") {
      return <PassRuleVisual />;
    }
  }
  if (block.kind === "links") {
    return (
      <div className="about-links">
        {block.items.map((item) => (
          <Link key={item.href} href={item.href} className="about-link-pill">
            {item.label}
          </Link>
        ))}
      </div>
    );
  }
  return null;
}

export function AboutArticle() {
  const doc = aboutDocument;
  return (
    <article className="legal-article about-article" aria-labelledby="legal-page-title">
      <nav aria-label="Breadcrumb" className="legal-breadcrumb">
        <Link href="/">De&apos;System</Link>
        <span aria-hidden="true">/</span>
        <span>Legal</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">About</span>
      </nav>

      <TableOfContents
        items={aboutToc}
        variant="mobile"
        lastUpdated={doc.lastUpdated}
        searchPlaceholder="Search about"
      />

      <header className="legal-header">
        <h1 id="legal-page-title" className="legal-title">
          {doc.title}
        </h1>
        <p className="legal-updated-pill">
          <CalendarDays size={14} strokeWidth={1.7} aria-hidden="true" />
          Last updated: {doc.lastUpdated}
        </p>
        <p className="legal-lede">{doc.intro}</p>
      </header>

      <HeroSummary icon="info">{doc.heroSummary}</HeroSummary>

      <AboutMasterplan />

      <AboutOverview />

      <div className="legal-sections about-sections">
        {doc.sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="legal-section"
            aria-labelledby={`${section.id}-heading`}
          >
            <SectionReveal index={Math.min(section.number, 6)}>
              <SectionHeading
                id={section.id}
                number={section.number}
                title={section.title}
              />
              <SummaryCallout>{section.summary}</SummaryCallout>
              <div className="legal-prose">
                {section.blocks.map((block, index) => (
                  <AboutBlockView key={`${section.id}-${index}`} block={block} />
                ))}
              </div>
            </SectionReveal>
          </section>
        ))}
      </div>

      <SupportCard
        title="Talk to us"
        copy="Questions about De'System? We will get back to you."
      />
    </article>
  );
}
