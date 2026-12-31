import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { AuthSkeleton } from "@/components/ui/route-skeletons";
import { JsonLd } from "@/components/seo/JsonLd";

const AuthExperience = dynamic(
  () => import("@/components/auth/AuthExperience").then((mod) => mod.AuthExperience),
  { loading: () => <AuthSkeleton label="Loading sign in…" /> },
);
import { getUser } from "@/lib/auth";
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

/**
 * Login-first home. The existing auth card is the only content on the page.
 * Signed-in members go straight to their rooms.
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const user = await getUser();
  if (user) redirect("/home");

  return (
    <>
      <JsonLd data={homeGraph()} />
      <AuthExperience initialMode="signin" authError={error} next={next} />
    </>
  );
}
