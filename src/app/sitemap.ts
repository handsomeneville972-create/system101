import type { MetadataRoute } from "next";
import { appsForSitemap } from "@/lib/data/apps";
import { INTERESTS } from "@/lib/domain";
import { absoluteUrl } from "@/lib/site";

const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/how-it-works", priority: 0.9, changeFrequency: "monthly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/findem", priority: 0.8, changeFrequency: "weekly" },
  { path: "/ebooku", priority: 0.8, changeFrequency: "daily" },
  { path: "/decourse", priority: 0.8, changeFrequency: "weekly" },
  { path: "/apps", priority: 0.8, changeFrequency: "weekly" },
  { path: "/suggy", priority: 0.7, changeFrequency: "daily" },
  { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const interestPages = INTERESTS.map((interest) => ({
    url: absoluteUrl(`/findem/${interest.slug}`),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  const apps = await appsForSitemap();
  const appPages = apps.map((app) => ({
    url: absoluteUrl(`/apps/${app.slug ?? app.id}`),
    lastModified: new Date(app.updated_at),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [
    ...PAGES.map((page) => ({
      url: absoluteUrl(page.path),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...interestPages,
    ...appPages,
  ];
}
