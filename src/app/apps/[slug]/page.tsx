import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Eye, Pencil, BarChart3, Rocket } from "lucide-react";
import { AppProfile } from "@/components/apps/AppProfile";
import { ViewBeacon } from "@/components/apps/ViewBeacon";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { SubmitButton } from "@/components/ui/submit-button";
import { getUser } from "@/lib/auth";
import { appDetail, relatedApps } from "@/lib/data/apps";
import { removeApp } from "@/lib/actions/apps";
import { categoryLabel } from "@/lib/app-fields";
import { clampDescription, pageMetadata } from "@/lib/seo";
import { softwareApplicationGraph } from "@/lib/structured-data";
import { SITE } from "@/lib/site";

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
  if (!app || app.status === "removed") notFound();
  if (app.status !== "published") {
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
  const { slug } = await params;
  const query = await searchParams;
  const [app, user] = await Promise.all([appDetail(slug), getUser()]);
  if (!app) notFound();
  if (app.status === "removed") notFound();

  const isOwner = !!user && app.uploader_id === user.id;
  if (app.status !== "published" && !isOwner) notFound();

  const canonical = app.slug ?? app.id;
  if (slug !== canonical) {
    const paramsNext = new URLSearchParams();
    for (const [key, raw] of Object.entries(query)) {
      const first = Array.isArray(raw) ? raw[0] : raw;
      if (typeof first === "string" && first) paramsNext.set(key, first);
    }
    const suffix = paramsNext.toString();
    permanentRedirect(`/apps/${canonical}${suffix ? `?${suffix}` : ""}`);
  }

  const wantsPreview = query.preview === "1";
  const preview = isOwner && (wantsPreview || app.status !== "published");
  const category = categoryLabel(app.category);
  const related = await relatedApps(app.category, app.id, 4);

  const forwarded = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
    const raw = query[key];
    const first = Array.isArray(raw) ? raw[0] : raw;
    if (typeof first === "string" && first.trim()) {
      forwarded.set(key, first.trim().slice(0, 80));
    }
  }
  const trackedHref = (target: "website" | "repo") => {
    if (preview) {
      return target === "website" ? app.website_url : app.repo_url;
    }
    const link = new URLSearchParams(forwarded);
    link.set("target", target);
    return `/apps/${canonical}/click?${link.toString()}`;
  };

  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Apps", href: "/apps" },
    ...(category && app.category
      ? [{ name: category, href: `/apps?category=${app.category}` }]
      : []),
    { name: app.title, href: `/apps/${canonical}` },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      {app.status === "published" && !preview ? <ViewBeacon appId={app.id} /> : null}
      {app.status === "published" ? (
        <JsonLd data={softwareApplicationGraph(app)} />
      ) : null}

      <Breadcrumbs path={`/apps/${canonical}`} items={crumbs} />

      {isOwner ? (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-white/[0.1] bg-[#0a0a0a] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            {preview ? (
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
            ) : (
              <Rocket className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
            )}
            <div>
              <p className="text-sm font-medium text-zinc-200">
                {app.status !== "published"
                  ? "Draft preview — only you can see this."
                  : preview
                    ? "Preview — this is how visitors see your listing."
                    : "Your listing is live."}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-zinc-400">
                {app.status !== "published"
                  ? "Check every detail, then publish. Nothing is public and nothing is charged until payment."
                  : preview
                    ? "Links are live but clicks are not tracked in preview."
                    : "Edits keep the listing published. You are never charged twice."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            {app.status !== "published" ? (
              <Link
                href={`/apps/publish/checkout/${app.id}`}
                className="btn-pill bg-white px-4 py-2 text-xs font-medium text-black hover:bg-zinc-200"
              >
                Publish for {formatFee()}
              </Link>
            ) : null}
            {app.status === "published" ? (
              preview ? (
                <Link
                  href={`/apps/${canonical}`}
                  className="btn-pill border border-white/[0.14] px-3 py-2 text-xs text-zinc-200 hover:bg-white/[0.04]"
                >
                  View live
                </Link>
              ) : (
                <Link
                  href={`/apps/${canonical}?preview=1`}
                  className="btn-pill border border-white/[0.14] px-3 py-2 text-xs text-zinc-200 hover:bg-white/[0.04]"
                >
                  Preview
                </Link>
              )
            ) : null}
            <Link
              href={`/apps/publish/edit/${app.id}`}
              className="btn-pill inline-flex items-center gap-1.5 border border-white/[0.14] px-3 py-2 text-xs text-zinc-200 hover:bg-white/[0.04]"
            >
              <Pencil className="h-3 w-3" aria-hidden />
              Edit
            </Link>
            {app.status === "published" ? (
              <Link
                href={`/dashboard/apps?app=${app.id}`}
                className="btn-pill inline-flex items-center gap-1.5 border border-white/[0.14] px-3 py-2 text-xs text-zinc-200 hover:bg-white/[0.04]"
              >
                <BarChart3 className="h-3 w-3" aria-hidden />
                Stats
              </Link>
            ) : null}
            <form action={removeApp} className="inline-flex">
              <input type="hidden" name="app_id" value={app.id} />
              <SubmitButton
                pendingText="Removing…"
                className="btn-pill px-2 py-2 text-xs text-zinc-400 hover:text-red-400"
              >
                Remove
              </SubmitButton>
            </form>
          </div>
        </div>
      ) : null}

      <AppProfile
        app={{
          id: app.id,
          slug: app.slug,
          title: app.title,
          tagline: app.tagline,
          description: app.description,
          category: app.category,
          tags: app.tags,
          pricing: app.pricing,
          platforms: app.platforms,
          icon_url: app.icon_url,
          screenshots: app.screenshot_urls,
          key_features: app.key_features,
          built_for: app.built_for,
          alternatives: app.alternatives,
          license: app.license,
          website_url: app.website_url,
          repo_url: app.repo_url,
          docs_url: app.docs_url,
          developer_bio: app.developer_bio,
          contact_email: app.contact_email,
          author: app.author,
          author_username: app.author_username,
          uploader_id: app.uploader_id,
          created_at: app.created_at,
          updated_at: app.updated_at,
          repo_stars: app.repo_stars,
          repo_language: app.repo_language,
          repo_pushed_at: app.repo_pushed_at,
          repo_synced_at: app.repo_synced_at,
        }}
        websiteHref={trackedHref("website")}
        repoHref={trackedHref("repo")}
        docsHref={app.docs_url}
        related={related.map((item) => ({
          id: item.id,
          slug: item.slug,
          title: item.title,
          tagline: item.tagline,
          icon_url: item.icon_url,
          pricing: item.pricing,
        }))}
        preview={preview}
        sharePath={`/apps/${canonical}`}
      />
    </div>
  );
}

function formatFee() {
  const cents = Number(process.env.APP_LISTING_FEE_CENTS ?? 499);
  return `$${(cents / 100).toFixed(2)}`;
}
