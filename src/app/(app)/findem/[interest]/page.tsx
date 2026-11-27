import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { INTERESTS } from "@/lib/domain";
import { groupsByInterest, type GroupRow } from "@/lib/data/groups";
import { LoadingRegion } from "@/components/ui/skeleton";
import { GroupCardSkeleton } from "@/components/ui/skeletons";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ interest: string }>;
}): Promise<Metadata> {
  const { interest } = await params;
  const meta = INTERESTS.find((item) => item.slug === interest);
  if (!meta) return {};

  return pageMetadata({
    title: `${meta.label} groups`,
    description: `${meta.blurb} Join a member-run ${meta.label} room, request entry with a reason, and vote on what the room does next. 80% yes in 48 hours.`,
    path: `/findem/${meta.slug}`,
  });
}

async function GroupGrid({ groups }: { groups: Promise<GroupRow[]> }) {
  const list = await groups;

  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {list.length === 0 && (
        <div className="card p-6 text-sm text-zinc-400">
          No groups yet. Be first. Invite 2 to activate. Join requests need 80% yes in 48h.
        </div>
      )}
      {list.map((g) => (
        <Link key={g.id} href={`/groups/${g.slug}`} className="card p-6 hover:bg-white/[0.02]">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">{g.name}</h2>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                g.active ? "bg-white/10 text-zinc-200" : "border hairline text-zinc-400"
              }`}
            >
              {g.active ? "active" : "forming"}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            {g.member_count} {g.member_count === 1 ? "member" : "members"}
          </p>
        </Link>
      ))}
    </div>
  );
}

function GroupGridSkeleton() {
  return (
    <LoadingRegion label="Loading groups…" className="mt-6 grid gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <GroupCardSkeleton key={index} />
      ))}
    </LoadingRegion>
  );
}

export default async function InterestPage({
  params,
}: {
  params: Promise<{ interest: string }>;
}) {
  const { interest } = await params;
  const meta = INTERESTS.find((p) => p.slug === interest);
  if (!meta) notFound();
  const groups = groupsByInterest(interest);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs
        path={`/findem/${interest}`}
        items={[
          { name: "Home", href: "/" },
          { name: "Find'em", href: "/findem" },
          { name: meta.label, href: `/findem/${interest}` },
        ]}
      />
      <h1 className="text-2xl font-semibold">{meta.label}</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Groups · Enter with reason + vote · Or create (needs 2 members).
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href={`/groups/new?interest=${interest}`}
          className="btn-pill bg-white px-5 py-2.5 text-sm text-black"
        >
          Create group
        </Link>
        <Link href="/home" className="btn-pill border hairline px-5 py-2.5 text-sm">
          My groups
        </Link>
      </div>

      <Suspense fallback={<GroupGridSkeleton />}>
        <GroupGrid groups={groups} />
      </Suspense>
    </div>
  );
}
