/**
 * Single source of truth for the public brand.
 * Keep the exact spelling of the name here. Do not add social URLs until the
 * profiles actually exist.
 */
const NAME = "De`System";
const LEGAL_NAME = "C. Levi Company";

export const SITE = {
  name: NAME,
  legalName: LEGAL_NAME,
  url: "https://system101.network",
  domain: "system101.network",
  title: `${NAME} – A members' network for builders who ship`,
  description:
    "Join small, member-run rooms for builders. Share your work, vote on decisions, publish ebooks and courses, and find the people who move your ideas forward.",
  shortDescription:
    "A members' network where builders find their people, join small rooms, and ship work together.",
  tagline: "For those who aspire. Build something great. Find your people.",
  email: "support@001system.dev",
  founded: "2026",
  logo: "/logo.png",
  icon: "/icon-512.png",
  ogImage: "/og-image.png",
  ogImageAlt: `${NAME} – A members' network for builders who ship`,
  alternateNames: ["DeSystem", "De System"],
} as const;

export function absoluteUrl(path = "/") {
  if (path === "/" || path === "") return SITE.url;
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}
