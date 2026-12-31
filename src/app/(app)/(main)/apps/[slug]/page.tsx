import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { connection } from "next/server";
import { AppDetailSkeleton } from "@/components/ui/route-skeletons";
import { ViewBeacon } from "@/components/apps/ViewBeacon";
import { JsonLd } from "@/components/seo/JsonLd";
import { getUser } from "@/lib/auth";
import { appDetail, relatedApps } from "@/lib/data/apps";
import { clampDescription, pageMetadata } from "@/lib/seo";
import { softwareApplicationGraph } from "@/lib/structured-data";
import { SITE } from "@/lib/site";

const AppDetailView = dynamic(
  () => import("@/components/apps/AppDetailView").then((mod) => mod.AppDetailView),
  { loading: () => <AppDetailSkeleton /> },
);

export const instant = false;

type Params = { slug: string };
type Query = Record<string, string | string[] | undefined>;

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const app = await appDetail(slug);
  if (!app || app.removed_at) notFound();
  if (app.status === "unpaid") {
    return { title: app.title, robots: { index: false, follow: false } };
  }
  return pageMetadata({
    title: app.title,
    description: clampDescription(
      app.tagline ?? app.description,
      `Built by ${app.author ?? "a member"} and listed in the ${SITE.name} app directory.`,
    ),
    path: `/apps/${app.slug ?? app.id}`,
  });
}

export default async function AppPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Query>;
}) {
  await connection();
  const { slug } = await params;
  const query = await searchParams;
  const [app, user] = await Promise.all([appDetail(slug), getUser()]);
  if (!user) redirect(`/auth/sign-in?next=${encodeURIComponent(`/apps/${slug}`)}`);
  if (!app || app.removed_at) notFound();

  const isOwner = app.uploader_id === user.id;
  if (app.status === "unpaid" && !isOwner) notFound();

  const canonical = app.slug ?? app.id;
  if (slug !== canonical) {
    const next = new URLSearchParams();
    for (const [key, raw] of Object.entries(query)) {
      const first = Array.isArray(raw) ? raw[0] : raw;
      if (typeof first === "string" && first) next.set(key, first);
    }
    const suffix = next.toString();
    permanentRedirect(`/apps/${canonical}${suffix ? `?${suffix}` : ""}`);
  }

  const related = await relatedApps(app.category, app.id, 4);

  return (
    <div className="w-full">
      {app.status === "approved" ? <ViewBeacon appId={app.id} /> : null}
      {app.status === "approved" ? <JsonLd data={softwareApplicationGraph(app)} /> : null}
      {app.status === "unpaid" ? (
        <div className="mx-auto max-w-5xl px-3 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200/30 bg-amber-200/10 px-4 py-3 text-[13px] text-amber-100">
            <span className="font-bold">Draft listing.</span>
            Only you can see this app until you edit and save it. App listings are free.
            <Link
              href={`/apps/publish/edit/${app.id}`}
              className="ml-auto rounded-full bg-white px-4 py-1.5 text-[12px] font-bold text-zinc-950"
            >
              Edit and publish
            </Link>
          </div>
        </div>
      ) : null}
      <AppDetailView app={app} related={related} canonical={canonical} />
    </div>
  );
}
