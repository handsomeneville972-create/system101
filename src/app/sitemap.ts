import type { MetadataRoute } from "next";
import { appsForSitemap } from "@/lib/data/apps";
import { listCourses } from "@/lib/data/courses";
import { listEbooks } from "@/lib/data/ebooks";
import { profilesForSitemap } from "@/lib/data/profiles";
import { INTERESTS } from "@/lib/domain";
import { absoluteUrl } from "@/lib/site";
import { coursePath, ebookPath, profilePath } from "@/lib/urls";

const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/how-it-works", priority: 0.9, changeFrequency: "monthly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/findem", priority: 0.8, changeFrequency: "weekly" },
  { path: "/ebooku", priority: 0.8, changeFrequency: "daily" },
  { path: "/decourse", priority: 0.8, changeFrequency: "weekly" },
  { path: "/apps", priority: 0.8, changeFrequency: "weekly" },
  { path: "/suggy", priority: 0.7, changeFrequency: "daily" },
  { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/legal/terms", priority: 0.3, changeFrequency: "yearly" },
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

  const [profiles, ebooks, courses] = await Promise.all([
    profilesForSitemap(),
    listEbooks("all", 500),
    listCourses(500),
  ]);

  const profilePages = profiles.flatMap((profile) => {
    const path = profilePath(profile.username);
    return path
      ? [
          {
            url: absoluteUrl(path),
            changeFrequency: "monthly" as const,
            priority: 0.5,
          },
        ]
      : [];
  });

  const ebookPages = ebooks.map((ebook) => ({
    url: absoluteUrl(ebookPath(ebook.id)),
    lastModified: new Date(ebook.created_at),
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  const coursePages = courses.map((course) => ({
    url: absoluteUrl(coursePath(course.id)),
    lastModified: new Date(course.created_at),
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  return [
    ...PAGES.map((page) => ({
      url: absoluteUrl(page.path),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...interestPages,
    ...appPages,
    ...profilePages,
    ...ebookPages,
    ...coursePages,
  ];
}
