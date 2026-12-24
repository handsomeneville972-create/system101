import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, getUser } from "@/lib/auth";
import { profileHref } from "@/lib/urls";
import { HomeRoute } from "@/sections/home/HomeRoute";

export const instant = false;

export const metadata: Metadata = {
  title: "Home",
};

export default async function HomeRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/home");

  const profile = await getProfile();
  if (!profile?.interest) redirect("/onboarding");

  return (
    <HomeRoute
      myProfileHref={profileHref(profile.username, user.id) ?? "/settings"}
    />
  );
}
