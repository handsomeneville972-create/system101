import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { AuthSkeleton } from "@/components/ui/route-skeletons";
import { getUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

const AuthExperience = dynamic(
  () => import("@/components/auth/AuthExperience").then((mod) => mod.AuthExperience),
  { loading: () => <AuthSkeleton label="Loading sign up…" /> },
);

export const instant = false;

export const metadata: Metadata = {
  title: "Create your account",
  description: `Create a free ${SITE.name} account. Pick an interest, request a room, and publish ebooks, courses or apps when you are ready.`,
  robots: { index: false, follow: true },
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const user = await getUser();
  if (user) redirect("/home");

  return <AuthExperience initialMode="signup" authError={error} next={next} />;
}
