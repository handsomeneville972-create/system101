import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/LegalShell";
import { PrivacyArticle } from "@/components/legal/PrivacyArticle";
import { privacyDocument, privacyToc } from "@/content/legal/privacy";
import { pageMetadata } from "@/lib/seo";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: privacyDocument.title,
  description: privacyDocument.description,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalShell
      activeId="privacy"
      toc={privacyToc}
      lastUpdated={privacyDocument.lastUpdated}
      version={privacyDocument.version}
      searchPlaceholder="Search privacy"
    >
      <PrivacyArticle />
    </LegalShell>
  );
}
