"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ExternalLink,
  Github,
  Globe,
  Layers,
  Mail,
  MonitorSmartphone,
  Star,
  Tag,
  Users,
} from "lucide-react";
import { AppGallery } from "@/components/apps/AppGallery";
import { ShareButton } from "@/components/ui/share-button";
import {
  appPath,
  categoryLabel,
  formatCompactCount,
  formatDate,
  isOsiLicense,
  platformLabel,
  pricingLabel,
} from "@/lib/app-fields";
import { profileHref } from "@/lib/urls";

export type AppProfileData = {
  id: string;
  slug?: string | null;
  title: string;
  tagline: string | null;
  description: string | null;
  category: string | null;
  tags: string[] | null;
  pricing: string | null;
  platforms: string[] | null;
  icon_url: string | null;
  screenshots: string[];
  key_features: string[] | null;
  built_for: string | null;
  alternatives: string[] | null;
  license: string | null;
  website_url: string | null;
  repo_url: string | null;
  docs_url: string | null;
  developer_bio: string | null;
  contact_email: string | null;
  author: string | null;
  author_username: string | null;
  uploader_id: string | null;
  created_at: string;
  updated_at: string;
  repo_stars: number | null;
  repo_language: string | null;
  repo_pushed_at: string | null;
  repo_synced_at: string | null;
};

export type AppRelatedItem = {
  id: string;
  slug: string | null;
  title: string;
  tagline: string | null;
  icon_url: string | null;
  pricing: string | null;
};

export function AppProfile({
  app,
  websiteHref,
  repoHref,
  docsHref,
  related = [],
  preview = false,
  sharePath,
}: {
  app: AppProfileData;
  websiteHref?: string | null;
  repoHref?: string | null;
  docsHref?: string | null;
  related?: AppRelatedItem[];
  preview?: boolean;
  sharePath?: string;
}) {
  const visitHref = websiteHref ?? app.website_url;
  const sourceHref = repoHref ?? app.repo_url;
  const documentationHref = docsHref ?? app.docs_url;
  const contactHref = app.contact_email
    ? `mailto:${encodeURIComponent(app.contact_email)}`
    : null;
  const pricing = pricingLabel(app.pricing);
  const category = categoryLabel(app.category);
  const platforms = (app.platforms ?? []).map(platformLabel);
  const openSource = isOsiLicense(app.license);
  const updated = formatDate(app.updated_at);
  const repoDate = formatDate(app.repo_pushed_at);
  const synced = formatDate(app.repo_synced_at);
  const makerHref = profileHref(app.author_username, app.uploader_id);
  const makerInitial = (app.author ?? app.author_username ?? "M").charAt(0).toUpperCase();

  return (
    <div className={preview ? "pointer-events-auto" : undefined}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0a0a0a] sm:h-28 sm:w-28">
          {app.icon_url ? (
            <Image
              src={app.icon_url}
              alt={`${app.title} icon`}
              fill
              unoptimized
              sizes="112px"
              className="object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl font-semibold text-zinc-400">
              {app.title.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {category ? (
              <span className="rounded-full border border-white/[0.12] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300">
                {category}
              </span>
            ) : null}
            {pricing ? (
              <span className="rounded-full border border-white/[0.12] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300">
                {pricing}
              </span>
            ) : null}
            {openSource ? (
              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2.5 py-1 text-[11px] text-emerald-300/90">
                Open source
              </span>
            ) : null}
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-balance sm:text-4xl">
            {app.title}
          </h1>
          {app.tagline ? (
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">{app.tagline}</p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {visitHref ? (
              <a
                href={visitHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill inline-flex min-h-11 items-center gap-2 bg-white px-5 text-sm font-medium text-black transition-colors hover:bg-zinc-200"
              >
                <Globe className="h-4 w-4" aria-hidden />
                Visit website
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            ) : sourceHref ? (
              <a
                href={sourceHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill inline-flex min-h-11 items-center gap-2 bg-white px-5 text-sm font-medium text-black transition-colors hover:bg-zinc-200"
              >
                <Github className="h-4 w-4" aria-hidden />
                View repository
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            ) : null}
            {sourceHref && visitHref ? (
              <a
                href={sourceHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill inline-flex min-h-11 items-center gap-2 border border-white/[0.14] px-4 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04]"
              >
                <Github className="h-4 w-4" aria-hidden />
                Source
              </a>
            ) : null}
            {documentationHref ? (
              <a
                href={documentationHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill inline-flex min-h-11 items-center gap-2 border border-white/[0.14] px-4 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04]"
              >
                <BookOpen className="h-4 w-4" aria-hidden />
                Docs
              </a>
            ) : null}
            {sharePath && !preview ? (
              <ShareButton path={sharePath} title={app.title} text={app.tagline} />
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {app.screenshots.length > 0 ? (
            <AppGallery title={app.title} screenshots={app.screenshots} />
          ) : (
            <div className="flex aspect-[16/10] items-center justify-center rounded-xl border border-white/[0.08] bg-[#070707]">
              <div className="text-center">
                <Layers className="mx-auto h-8 w-8 text-zinc-700" aria-hidden />
                <p className="mt-2 text-xs text-zinc-400">No screenshots yet.</p>
              </div>
            </div>
          )}

          <section className="mt-10 border-t border-white/[0.08] pt-8">
            <h2 className="text-lg font-medium tracking-[-0.02em]">About {app.title}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-zinc-400">
              {app.description ?? "No description yet."}
            </p>
          </section>

          {app.built_for ? (
            <section className="mt-8 border-t border-white/[0.08] pt-8">
              <h2 className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                <Users className="h-4 w-4 text-zinc-400" aria-hidden />
                Built for
              </h2>
              <p className="mt-2 text-sm leading-7 text-zinc-400">{app.built_for}</p>
            </section>
          ) : null}

          {app.key_features && app.key_features.length > 0 ? (
            <section className="mt-8 border-t border-white/[0.08] pt-8">
              <h2 className="text-lg font-medium tracking-[-0.02em]">Key features</h2>
              <ul className="mt-4 space-y-2.5">
                {app.key_features.map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm leading-6 text-zinc-300">
                    <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {app.alternatives && app.alternatives.length > 0 ? (
            <section className="mt-8 border-t border-white/[0.08] pt-8">
              <h2 className="text-sm font-medium text-zinc-200">Open alternative to</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {app.alternatives.map((alternative) => (
                  <span
                    key={alternative}
                    className="rounded-full border border-white/[0.1] px-3 py-1 text-xs text-zinc-300"
                  >
                    {alternative}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {app.developer_bio ? (
            <section className="mt-8 border-t border-white/[0.08] pt-8">
              <h2 className="text-sm font-medium text-zinc-200">About the maker</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-zinc-400">
                {app.developer_bio}
              </p>
            </section>
          ) : null}

          {makerHref && app.author ? (
            <section className="mt-8 border-t border-white/[0.08] pt-8">
              <h2 className="text-sm font-medium text-zinc-200">Made by</h2>
              <Link
                href={makerHref}
                className="mt-3 inline-flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-3 pr-5 transition-colors hover:bg-white/[0.03]"
              >
                <span className="avatar-octagon-clip grid h-11 w-11 place-items-center bg-white/[0.08] text-sm font-semibold text-zinc-200">
                  {makerInitial}
                </span>
                <span>
                  <span className="block text-sm font-medium text-zinc-100">{app.author}</span>
                  {app.author_username ? (
                    <span className="block text-xs text-zinc-400">@{app.author_username}</span>
                  ) : null}
                </span>
              </Link>
            </section>
          ) : null}

          {related.length > 0 ? (
            <section className="mt-10 border-t border-white/[0.08] pt-8">
              <h2 className="text-lg font-medium tracking-[-0.02em]">
                {app.category ? "More in this category" : "More apps"}
              </h2>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={appPath(item)}
                    className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-3 transition-colors hover:bg-white/[0.03]"
                  >
                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-white/5">
                      {item.icon_url ? (
                        <Image
                          src={item.icon_url}
                          alt=""
                          fill
                          unoptimized
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                          {item.title.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-zinc-200">
                        {item.title}
                      </span>
                      {item.tagline ? (
                        <span className="mt-0.5 block line-clamp-2 text-xs leading-5 text-zinc-400">
                          {item.tagline}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-5">
            <h2 className="text-sm font-medium text-zinc-200">At a glance</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {pricing ? (
                <Fact icon={Tag} label="Pricing" value={pricing} />
              ) : null}
              {platforms.length > 0 ? (
                <Fact
                  icon={MonitorSmartphone}
                  label="Platforms"
                  value={platforms.join(" · ")}
                />
              ) : null}
              {category ? <Fact icon={Layers} label="Category" value={category} /> : null}
              {app.license ? (
                <Fact
                  icon={BookOpen}
                  label="License"
                  value={
                    openSource || app.license.toLowerCase() === "proprietary"
                      ? app.license
                      : `${app.license} (not OSI)`
                  }
                />
              ) : null}
              {updated ? <Fact icon={CalendarDays} label="Updated" value={updated} /> : null}
            </dl>

            {(visitHref || sourceHref || documentationHref || contactHref) && (
              <div className="mt-5 space-y-2 border-t border-white/[0.08] pt-4">
                {visitHref ? (
                  <SidebarLink href={visitHref} icon={Globe} label="Website" />
                ) : null}
                {sourceHref ? (
                  <SidebarLink href={sourceHref} icon={Github} label="Repository" />
                ) : null}
                {documentationHref ? (
                  <SidebarLink href={documentationHref} icon={BookOpen} label="Documentation" />
                ) : null}
                {contactHref ? (
                  <SidebarLink href={contactHref} icon={Mail} label="Contact" />
                ) : null}
              </div>
            )}
          </div>

          {app.repo_synced_at ? (
            <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-5">
              <h2 className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                <Github className="h-4 w-4 text-zinc-400" aria-hidden />
                Repository
              </h2>
              <div className="mt-3 flex items-center gap-2 text-sm text-zinc-300">
                <Star className="h-4 w-4 text-zinc-400" aria-hidden />
                <span className="tabular-nums">
                  {formatCompactCount(app.repo_stars ?? 0)}
                </span>
                <span className="text-zinc-400">stars</span>
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                {app.repo_language ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-400">Language</dt>
                    <dd className="text-zinc-300">{app.repo_language}</dd>
                  </div>
                ) : null}
                {repoDate ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-400">Last push</dt>
                    <dd className="text-zinc-300">{repoDate}</dd>
                  </div>
                ) : null}
                {synced ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-400">Synced</dt>
                    <dd className="text-zinc-300">{synced}</dd>
                  </div>
                ) : null}
              </dl>
              <p className="mt-3 text-[10px] leading-4 text-zinc-400">
                Stats are read from GitHub when the listing is saved.
              </p>
            </div>
          ) : null}

          {app.tags && app.tags.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {app.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[11px] text-zinc-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Tag;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="flex items-center gap-2 text-zinc-400">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="text-right text-zinc-300">{value}</dd>
    </div>
  );
}

function SidebarLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof Globe;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-2 rounded-lg px-1 py-1 text-sm text-zinc-400 transition-colors hover:text-white"
    >
      <span className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </span>
      <ExternalLink className="h-3 w-3" aria-hidden />
    </a>
  );
}
