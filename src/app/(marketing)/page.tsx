import type { Metadata } from "next";
import { AppShowcase } from "@/components/marketing/landing/AppShowcase";
import { FinalCta } from "@/components/marketing/landing/FinalCta";
import { Hero } from "@/components/marketing/landing/Hero";
import { HowItWorks } from "@/components/marketing/landing/HowItWorks";
import { Pillars } from "@/components/marketing/landing/Pillars";
import { TrustPanel } from "@/components/marketing/landing/TrustPanel";
import { JsonLd } from "@/components/seo/JsonLd";
import { listApps } from "@/lib/data/apps";
import { homeGraph } from "@/lib/structured-data";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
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
    title: SITE.title,
    description: SITE.description,
    images: [SITE.ogImage],
  },
};

export default async function HomePage() {
  const apps = await listApps(6);

  return (
    <>
      <JsonLd data={homeGraph()} />
      <Hero apps={apps} />
      <Pillars />
      <HowItWorks />
      <AppShowcase apps={apps} />
      <TrustPanel />
      <FinalCta />
    </>
  );
}
