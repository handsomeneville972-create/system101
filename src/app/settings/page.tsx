import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { listAccountMenuOptions } from "@/lib/account-switcher";
import { unreadMessageCount } from "@/lib/data/messages";
import { unreadCount } from "@/lib/data/notifications";
import { SettingsRoute } from "@/sections/settings/SettingsRoute";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/settings");

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/settings");

  const [messages, notifications, accounts] = await Promise.all([
    unreadMessageCount(),
    unreadCount(),
    listAccountMenuOptions(user.id),
  ]);

  return (
    <SettingsRoute
      myAppsCount={0}
      userId={user.id}
      accounts={accounts}
      badges={{ messages, notifications }}
      viewer={{
        id: viewer.id,
        email: viewer.email,
        name: viewer.name,
        username: viewer.username,
        handle: viewer.handle,
        avatarUrl: viewer.avatarUrl,
        bannerUrl: viewer.bannerUrl,
        bio: viewer.bio,
        category: viewer.category,
        genderDisplay: viewer.genderDisplay,
      }}
    />
  );
}
