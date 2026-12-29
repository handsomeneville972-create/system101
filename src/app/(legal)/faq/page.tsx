import type { Metadata } from "next";
import { connection } from "next/server";
import { FaqExperience } from "@/components/legal/FaqExperience";
import { faqDocument } from "@/content/legal/faq";
import { pageMetadata } from "@/lib/seo";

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
