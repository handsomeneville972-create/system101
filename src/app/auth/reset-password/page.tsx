import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { AuthSkeleton } from "@/components/ui/route-skeletons";
import { getUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

const ResetPasswordForm = dynamic(
  () => import("@/components/auth/ResetPasswordForm").then((mod) => mod.ResetPasswordForm),
  { loading: () => <AuthSkeleton label="Loading password reset…" /> },
);

export const instant = false;

export const metadata: Metadata = {
  title: `Reset password · ${SITE.name}`,
  description: `Choose a new password for your ${SITE.name} account.`,
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?error=auth");

  return <ResetPasswordForm email={user.email} />;
}
