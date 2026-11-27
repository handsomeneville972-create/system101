import type { Metadata } from "next";
import { SITE } from "@/lib/site";

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
};

/**
 * Shared metadata for a public page. The root layout owns the title template,
 * so `title` is the page-level label only.
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
}: PageMetadataInput): Metadata {
  const socialTitle = `${title} – ${SITE.name}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: socialTitle,
      description,
      url: path,
      siteName: SITE.name,
      type: "website",
      locale: "en_US",
      images: [
        {
          url: SITE.ogImage,
          width: 1200,
          height: 630,
          alt: SITE.ogImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [SITE.ogImage],
    },
    ...(noindex
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

/** JSON.stringify with `<` scrubbed, as recommended by the Next.js JSON-LD guide. */
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Collapse user-supplied text to one line and keep meta descriptions inside
 * the range search engines actually show. Falls back to a real page summary
 * when the author left the field empty.
 */
export function clampDescription(
  text: string | null | undefined,
  fallback: string,
  max = 160,
) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  const value = clean ? `${clean} ${fallback}` : fallback;

  if (value.length <= max) return value;

  const cut = value.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${trimmed.trimEnd()}…`;
}
