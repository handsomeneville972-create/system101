import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, getUser } from "@/lib/auth";
import { ProfileRoute } from "@/sections/profile/ProfileRoute";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfileRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/profile");

  const profile = await getProfile();
  if (!profile?.interest) redirect("/onboarding");

  return <ProfileRoute userId={user.id} />;
}
