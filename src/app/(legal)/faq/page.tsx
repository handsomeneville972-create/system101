import type { Metadata } from "next";
import { connection } from "next/server";
import { LegalNav } from "@/components/legal/LegalNav";
import { LegalFooter } from "@/components/legal/LegalFooter";
import { FaqExperience } from "@/components/legal/FaqExperience";
import { faqDocument } from "@/content/legal/faq";
import { pageMetadata } from "@/lib/seo";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: faqDocument.title,
  description: faqDocument.description,
  path: "/faq",
});

export default async function FaqPage() {
  await connection();
  const year = new Date().getFullYear();

  return (
    <div className="legal-shell faq-shell">
      <div className="legal-frame faq-frame">
        <aside className="legal-sidebar-left legal-mobile-header">
          <LegalNav activeId="faq" geometry="polyhedron" />
        </aside>
        <div className="legal-body faq-body">
          <FaqExperience />
          <div className="legal-footer-wrap faq-footer-wrap">
            <LegalFooter
              version={faqDocument.version}
              lastUpdated={faqDocument.lastUpdated}
              year={year}
              documentLabel="FAQ"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
