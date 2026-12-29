import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/LegalShell";
import { AboutArticle } from "@/components/legal/AboutArticle";
import { aboutDocument, aboutToc } from "@/content/legal/about";
import { pageMetadata } from "@/lib/seo";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: aboutDocument.title,
  description: aboutDocument.description,
  path: "/about",
});

export default function AboutPage() {
  return (
    <LegalShell
      activeId="about"
      toc={aboutToc}
      lastUpdated={aboutDocument.lastUpdated}
      version={aboutDocument.version}
      searchPlaceholder="Search about"
    >
      <AboutArticle />
    </LegalShell>
  );
}
