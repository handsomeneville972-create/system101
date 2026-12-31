import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { connection } from "next/server";
import { LegalPageSkeleton } from "@/components/ui/route-skeletons";
import { faqDocument } from "@/content/legal/faq";
import { pageMetadata } from "@/lib/seo";

const FaqExperience = dynamic(
  () => import("@/components/legal/FaqExperience").then((mod) => mod.FaqExperience),
  { loading: () => <LegalPageSkeleton label="Loading FAQ…" /> },
);

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "FAQ",
  description: faqDocument.description,
  path: "/faq",
});

export default async function FaqPage() {
  await connection();
  const year = new Date().getFullYear();
  return <FaqExperience year={year} />;
}
