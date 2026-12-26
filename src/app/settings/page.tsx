import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, getUser } from "@/lib/auth";
import { SettingsRoute } from "@/sections/settings/SettingsRoute";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/settings");

  const profile = await getProfile();
  if (!profile?.interest) redirect("/onboarding");

  return <SettingsRoute myAppsCount={0} userId={user.id} />;
}
