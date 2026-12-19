import { SITE, absoluteUrl } from "@/lib/site";

const IDS = {
  website: `${SITE.url}/#website`,
  organization: `${SITE.url}/#organization`,
  logo: `${SITE.url}/#logo`,
  webApp: `${SITE.url}/#webapp`,
} as const;

/**
 * One @graph for the home page. The three nodes describe the site, the
 * company behind it, and the web product. No ratings, reviews or social
 * profiles are invented.
 */
export function homeGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": IDS.website,
        url: SITE.url,
        name: SITE.name,
        alternateName: [...SITE.alternateNames],
        description: SITE.shortDescription,
        inLanguage: "en",
        publisher: { "@id": IDS.organization },
      },
      {
        "@type": "Organization",
        "@id": IDS.organization,
        name: SITE.name,
        legalName: SITE.legalName,
        url: SITE.url,
        description: SITE.shortDescription,
        foundingDate: SITE.founded,
        logo: {
          "@type": "ImageObject",
          "@id": IDS.logo,
          url: absoluteUrl(SITE.icon),
          contentUrl: absoluteUrl(SITE.icon),
          width: 512,
          height: 512,
          caption: SITE.name,
        },
        email: SITE.email,
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: SITE.email,
            url: absoluteUrl("/contact"),
            availableLanguage: "English",
          },
        ],
      },
      {
        "@type": ["WebApplication", "SoftwareApplication"],
        "@id": IDS.webApp,
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "Web",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        publisher: { "@id": IDS.organization },
        isPartOf: { "@id": IDS.website },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          description: "Free to join",
        },
      },
    ],
  };
}

export type BreadcrumbItem = {
  name: string;
  href: string;
};

/** BreadcrumbList for a page with a visible Home / … / Page trail. */
export function breadcrumbList(path: string, items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(path)}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

/**
 * Person JSON-LD for a public profile. Only the display name, handle, bio and
 * join date are emitted. No email, phone, ratings or counts.
 */
export function profileGraph(profile: {
  username: string;
  display_name: string | null;
  bio: string | null;
  goals: string | null;
  created_at: string;
}) {
  const path = `/@${profile.username.toLowerCase()}`;
  const url = absoluteUrl(path);
  const description = (profile.bio ?? profile.goals ?? "")
    .replace(/\s+/g, " ")
    .slice(0, 300);

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${url}#profile`,
    url,
    name: profile.display_name ?? `@${profile.username}`,
    mainEntity: {
      "@type": "Person",
      name: profile.display_name ?? `@${profile.username}`,
      alternateName: `@${profile.username}`,
      url,
      description: description || undefined,
      dateCreated: profile.created_at,
    },
  };
}

const SCHEMA_CATEGORY: Record<string, string> = {
  business: "BusinessApplication",
  trading: "FinanceApplication",
  marketing: "BusinessApplication",
  tech: "DeveloperApplication",
  design: "DesignApplication",
  books: "EducationalApplication",
  gaming: "GameApplication",
  fitness: "HealthApplication",
  music: "MultimediaApplication",
  content: "MultimediaApplication",
  mindset: "LifestyleApplication",
  faith: "LifestyleApplication",
};

/**
 * SoftwareApplication JSON-LD for a published listing. Only facts present in
 * the listing are emitted: no ratings, review counts or invented prices.
 */
export function softwareApplicationGraph(app: {
  id: string;
  slug?: string | null;
  title: string;
  tagline: string | null;
  description: string | null;
  category: string | null;
  platforms: string[] | null;
  pricing: string | null;
  website_url: string | null;
  repo_url: string | null;
  author: string | null;
  created_at: string;
  updated_at: string;
}) {
  const path = `/apps/${app.slug ?? app.id}`;
  const url = absoluteUrl(path);
  const sameAs = [app.website_url, app.repo_url].filter(
    (entry): entry is string => !!entry
  );
  const description = (app.description ?? app.tagline ?? "").replace(/\s+/g, " ").slice(0, 500);

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${url}#app`,
    name: app.title,
    description: description || undefined,
    url,
    applicationCategory: SCHEMA_CATEGORY[app.category ?? ""] ?? "WebApplication",
    operatingSystem:
      app.platforms && app.platforms.length > 0 ? app.platforms.join(", ") : "Web",
    isAccessibleForFree: app.pricing === "free" || app.pricing === "freemium",
    ...(app.pricing === "free"
      ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }
      : {}),
    ...(app.author ? { author: { "@type": "Person", name: app.author } } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    datePublished: app.created_at,
    dateModified: app.updated_at,
  };
}
