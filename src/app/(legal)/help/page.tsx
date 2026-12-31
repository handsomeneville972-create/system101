import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { connection } from "next/server";
import { LegalPageSkeleton } from "@/components/ui/route-skeletons";
import { helpDocument } from "@/content/legal/help";
import { pageMetadata } from "@/lib/seo";

const HelpExperience = dynamic(
  () => import("@/components/legal/HelpExperience").then((mod) => mod.HelpExperience),
  { loading: () => <LegalPageSkeleton label="Loading Help…" /> },
);

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Help",
  description: helpDocument.description,
  path: "/help",
});

export default async function HelpPage() {
  await connection();
  const year = new Date().getFullYear();
  return <HelpExperience year={year} />;
}
