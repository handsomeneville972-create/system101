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
        "@type": "WebApplication",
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
