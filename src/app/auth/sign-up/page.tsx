import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthExperience } from "@/components/auth/AuthExperience";
import { getUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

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
