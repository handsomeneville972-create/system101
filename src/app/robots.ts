import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin",
          "/dashboard",
          "/messages",
          "/notifications",
          "/onboarding",
          "/settings",
          "/groups/new",
          "/ebooku/upload",
          "/decourse/upload",
          "/apps/publish",
          "/auth/",
          "/octagon-preview",
        ],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.domain,
  };
}
