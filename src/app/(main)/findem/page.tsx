import type { Metadata } from "next";
import { connection } from "next/server";
import { findemGraph } from "@/lib/data/findem";
import { FindemBrowser } from "@/components/findem/findem-browser";
import { pageMetadata } from "@/lib/seo";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Guilds",
  description:
    "Find your people, build together. Browse twelve member-run interests and find a small room of builders to join. Founders and admins review requests; signals settle at 80% in 48 hours.",
  path: "/findem",
});

export default async function FindEm() {
  // Activity labels read the clock, so render per request, never at build time.
  await connection();
  const graph = await findemGraph();
  return <FindemBrowser interests={graph} />;
}
