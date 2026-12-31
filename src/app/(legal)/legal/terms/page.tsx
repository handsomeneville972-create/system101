import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { LegalPageSkeleton } from "@/components/ui/route-skeletons";
import { TermsArticle } from "@/components/legal/TermsArticle";
import { termsDocument, termsToc } from "@/content/legal/terms";
import { pageMetadata } from "@/lib/seo";

const LegalShell = dynamic(
  () => import("@/components/legal/LegalShell").then((mod) => mod.LegalShell),
  { loading: () => <LegalPageSkeleton label="Loading Terms…" /> },
);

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
