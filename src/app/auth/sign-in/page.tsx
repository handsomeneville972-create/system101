import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthExperience } from "@/components/auth/AuthExperience";
import { getUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in to your ${SITE.name} account to reach your rooms, messages, drafts and payouts. Use your password or a one-time email link.`,
  robots: { index: false, follow: true },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const user = await getUser();
  if (user) redirect("/home");

  return <AuthExperience initialMode="signin" authError={error} next={next} />;
}
