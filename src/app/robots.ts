import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Private product and account areas. No crawler gets these. */
const PRIVATE = [
  "/api/",
  "/admin",
  "/dashboard",
  "/messages",
  "/notifications",
  "/onboarding",
  "/settings",
  "/home",
  "/groups/new",
  "/ebooku/upload",
  "/decourse/upload",
  "/apps/publish",
  "/auth/",
  "/octagon-preview",
];

/**
 * Search engines and AI agents that fetch public pages for answers and
 * citations. They get the same public pages as everyone else: no cloaking.
 */
const AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Googlebot",
  "Bingbot",
  "Google-Extended",
  "Applebot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      ...AGENTS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: PRIVATE,
      })),
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.domain,
  };
}
