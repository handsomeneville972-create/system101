import Link from "next/link";
import { CalendarDays, Link as LinkIcon } from "lucide-react";
import { HeroSummary, SummaryCallout } from "@/components/legal/SummaryCallout";
import { LocalFirstFlow } from "@/components/legal/LocalFirstFlow";
import { PrivacyOverview } from "@/components/legal/PrivacyOverview";
import { PrivacySectionDiagram } from "@/components/legal/PrivacySectionDiagram";
import { RetentionRuler } from "@/components/legal/RetentionRuler";
import { RightsArches } from "@/components/legal/RightsArches";
import { SectionReveal } from "@/components/legal/SectionReveal";
import { SupportCard } from "@/components/legal/SupportCard";
import { TableOfContents } from "@/components/legal/TableOfContents";
import { privacyDocument, privacyToc } from "@/content/legal/privacy";

function SectionHeading({
  id,
  number,
  title,
}: {
  id: string;
  number?: number;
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
            {typeof number === "number" ? String(number).padStart(2, "0") : "§"}
          </span>
        </span>
        <h2
          id={`${id}-heading`}
          data-legal-heading
          tabIndex={-1}
          className="legal-section-heading"
        >
          {title}{" "}
          <a href={`#${id}`} className="legal-anchor-link" aria-label={`Link to ${title}`}>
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

export function PrivacyArticle() {
  const doc = privacyDocument;
  return (
    <article className="legal-article" aria-labelledby="legal-page-title">
      <nav aria-label="Breadcrumb" className="legal-breadcrumb">
        <Link href="/">De&apos;System</Link>
        <span aria-hidden="true">/</span>
        <span>Legal</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Privacy</span>
      </nav>

      <TableOfContents
        items={privacyToc}
        variant="mobile"
        lastUpdated={doc.lastUpdated}
        searchPlaceholder="Search privacy"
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

      <HeroSummary>{doc.heroSummary}</HeroSummary>

      <div className="privacy-diagram-block">
        <PrivacySectionDiagram />
      </div>

      <LocalFirstFlow />

      <PrivacyOverview />

      <div className="legal-sections legal-sections--privacy">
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
                {section.blocks.map((block, index) => {
                  if (block.kind === "paragraph") {
                    return (
                      <p key={index} className="legal-paragraph">
                        {block.text}
                      </p>
                    );
                  }
                  if (block.kind === "subheading") {
                    return (
                      <h3 key={index} className="legal-subheading">
                        {block.text}
                      </h3>
                    );
                  }
                  if (block.kind === "list") {
                    return (
                      <ul key={index} className="legal-list">
                        {block.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    );
                  }
                  if (block.kind === "table") {
                    return (
                      <div key={index} className="legal-table-wrap legal-data-table-wrap">
                        <table className="legal-data-table">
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
                                <td data-label={block.headers[1]}>{row[1]}</td>
                                <td data-label={block.headers[2]}>{row[2]}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  if (block.kind === "visual") {
                    if (block.visual === "retention-ruler") {
                      return <RetentionRuler key={index} />;
                    }
                    if (block.visual === "rights-arches") {
                      return <RightsArches key={index} />;
                    }
                  }
                  return null;
                })}
              </div>
            </SectionReveal>
          </section>
        ))}
      </div>

      <section
        id="privacy-version-history"
        className="legal-section legal-version-history"
        aria-labelledby="privacy-version-history-heading"
      >
        <SectionReveal index={0}>
          <SectionHeading
            id="privacy-version-history"
            title="Version history"
          />
          <div className="legal-table-wrap">
            <table className="legal-version-table">
              <caption className="sr-only">
                Version history for the De&apos;System Privacy page
              </caption>
              <thead>
                <tr>
                  <th scope="col">Version</th>
                  <th scope="col">Date</th>
                  <th scope="col">Summary</th>
                </tr>
              </thead>
              <tbody>
                {doc.versionHistory.map((entry) => (
                  <tr key={`${entry.version}-${entry.date}`}>
                    <td data-label="Version">
                      <span className="legal-version-pill">{entry.version}</span>
                    </td>
                    <td data-label="Date">{entry.date}</td>
                    <td data-label="Summary">{entry.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionReveal>
      </section>

      <SupportCard
        title="Questions about privacy?"
        copy="Contact us about access, correction, deletion, export or any privacy question."
      />
    </article>
  );
}
