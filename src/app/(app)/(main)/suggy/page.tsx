import type { Metadata } from "next";
import { connection } from "next/server";
import { SignalsFeed } from "@/components/signals/SignalsFeed";
import { myGroups } from "@/lib/data/groups";
import { listSuggyPage, suggyViewerProfile } from "@/lib/data/suggy";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Signals",
  description: `Ideas that deserve to travel further. See the signals ${SITE.name} groups have passed at 80%: what members suggested, how the group voted, and the ideas that made it through.`,
  path: "/suggy",
});

type SuggyPageProps = {
  searchParams: Promise<{ tag?: string }>;
};

async function loadSuggy(searchParams: SuggyPageProps["searchParams"]) {
  // Viewer votes, saves and the clock make this a per-request render.
  await connection();
  const [page, viewer, memberships, query] = await Promise.all([
    listSuggyPage(),
    suggyViewerProfile(),
    myGroups(),
    searchParams,
  ]);
  const groups = memberships.flatMap(({ group }) =>
    group ? [{ id: group.id, name: group.name, slug: group.slug }] : []
  );
  const tag = String(query.tag ?? "").trim().replace(/^#+/, "");
  const initialQuery = tag ? `#${tag}` : "";
  return { page, viewer, groups, initialQuery, now: Date.now() };
}

export default async function Suggy({ searchParams }: SuggyPageProps) {
  const { page, viewer, groups, initialQuery, now } = await loadSuggy(
    searchParams
  );

  return (
    <SignalsFeed
      initialItems={page.items}
      initialCursor={page.nextCursor}
      viewer={viewer}
      groups={groups}
      now={now}
      initialQuery={initialQuery}
    />
  );
}
