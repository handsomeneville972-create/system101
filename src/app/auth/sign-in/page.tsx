import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { AuthSkeleton } from "@/components/ui/route-skeletons";
import { getUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

const AuthExperience = dynamic(
  () => import("@/components/auth/AuthExperience").then((mod) => mod.AuthExperience),
  { loading: () => <AuthSkeleton label="Loading sign in…" /> },
);

export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in to your ${SITE.name} account to reach your rooms, messages, drafts and payouts. Use your password or a one-time email link.`,
  robots: { index: false, follow: true },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; add?: string }>;
}) {
  const { error, next, add } = await searchParams;
  const user = await getUser();
  if (user) redirect("/home");

  return (
    <AuthExperience
      initialMode="signin"
      authError={error}
      next={next}
      adding={add === "1"}
    />
  );
}
