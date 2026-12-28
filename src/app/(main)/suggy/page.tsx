import type { Metadata } from "next";
import { connection } from "next/server";
import { SuggyFeed } from "@/components/suggy/suggy-feed";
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

async function loadSuggy() {
  // Viewer votes, saves and the clock make this a per-request render.
  await connection();
  const [page, viewer, memberships] = await Promise.all([
    listSuggyPage(),
    suggyViewerProfile(),
    myGroups(),
  ]);
  const groups = memberships.flatMap(({ group }) =>
    group ? [{ id: group.id, name: group.name, slug: group.slug }] : []
  );
  return { page, viewer, groups, now: Date.now() };
}

export default async function Suggy() {
  const { page, viewer, groups, now } = await loadSuggy();

  return (
    <SuggyFeed
      initialItems={page.items}
      initialCursor={page.nextCursor}
      viewer={viewer}
      groups={groups}
      now={now}
    />
  );
}
