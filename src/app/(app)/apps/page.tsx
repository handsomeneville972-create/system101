import type { Metadata } from "next";
import Link from "next/link";
import { AppCard } from "@/components/apps/AppCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { listApps } from "@/lib/data/apps";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Community apps",
  description: `Browse apps built by ${SITE.name} members: what each one does, who it is for, and where to find it. List your own app for a one-time fee.`,
  path: "/apps",
});

export default async function Apps() {
  const apps = await listApps();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs
        path="/apps"
        items={[
          { name: "Home", href: "/" },
          { name: "Apps", href: "/apps" },
        ]}
      />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Community Apps</h1>
          <p className="text-sm text-zinc-400">Apps built by members. Yours could be next.</p>
        </div>
        <Link
          href="/apps/publish"
          className="btn-pill bg-white px-6 py-2.5 text-sm font-medium text-black"
        >
          Share your app
        </Link>
      </div>

      {apps.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-sm text-zinc-500">No apps yet. Yours could be the first.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      )}

    </div>
  );
}
