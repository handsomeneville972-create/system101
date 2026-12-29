import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/LegalShell";
import { TermsArticle } from "@/components/legal/TermsArticle";
import { termsDocument, termsToc } from "@/content/legal/terms";
import { pageMetadata } from "@/lib/seo";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: termsDocument.title,
  description: termsDocument.description,
  path: "/legal/terms",
});

export default function TermsPage() {
  return (
    <LegalShell
      activeId="terms"
      toc={termsToc}
      lastUpdated={termsDocument.lastUpdated}
      version={termsDocument.version}
      searchPlaceholder="Search terms..."
    >
      <TermsArticle />
    </LegalShell>
  );
}
