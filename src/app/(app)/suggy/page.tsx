import type { Metadata } from "next";
import Link from "next/link";
import { SuggyCard } from "@/components/suggy/SuggyCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { publishedFeed } from "@/lib/data/suggy";
import { getProfile } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Suggy signals",
  description: `See the signals ${SITE.name} rooms have published: what members proposed, how the room voted, and what passed at 80% inside 48 hours.`,
  path: "/suggy",
});

export default async function Suggy() {
  const [feed, profile] = await Promise.all([publishedFeed(), getProfile()]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Breadcrumbs
        path="/suggy"
        items={[
          { name: "Home", href: "/" },
          { name: "Suggy", href: "/suggy" },
        ]}
      />
      <h1 className="text-2xl font-semibold">Suggy</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Group signals. Up or down only. 80% to pass in-group.
      </p>

      {!profile && (
        <div className="card mt-6 flex items-center justify-between p-4">
          <p className="text-sm text-zinc-400">Sign in to up/down signals.</p>
          <Link
            href="/auth/sign-in?next=/suggy"
            className="btn-pill bg-white px-4 py-2 text-sm font-medium text-black"
          >
            Sign in
          </Link>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {feed.length === 0 && (
          <div className="card p-6 text-sm text-zinc-400">
            No signals yet. Join a group to post one.
          </div>
        )}
        {feed.map((s) => (
          <SuggyCard key={s.id} signal={s} />
        ))}
      </div>

    </div>
  );
}
