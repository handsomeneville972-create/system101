"use client";

import { useRouter } from "next/navigation";
import SettingsPage from "./SettingsPage";
import type { SettingsViewName } from "./settingsData";

export function SettingsRoute({
  myAppsCount = 0,
  userId,
  viewer,
  badges,
  accounts,
}: {
  myAppsCount?: number;
  userId?: string;
  viewer?: React.ComponentProps<typeof SettingsPage>["viewer"];
  badges?: React.ComponentProps<typeof SettingsPage>["badges"];
  accounts?: React.ComponentProps<typeof SettingsPage>["accounts"];
}) {
  const router = useRouter();

  const navigate = (view: SettingsViewName) => {
    const paths: Record<SettingsViewName, string> = {
      home: "/home",
      profile: "/profile",
      findem: "/findem",
      suggy: "/suggy",
      group: "/groups",
      messages: "/messages",
      notifications: "/notifications",
      ebooku: "/ebooku",
      apps: "/apps",
      bookmarks: "/bookmarks",
      settings: "/settings",
      dashboard: "/dashboard",
    };
    router.push(paths[view]);
  };

  return (
    <SettingsPage
      onNavigate={navigate}
      myAppsCount={myAppsCount}
      userId={userId}
      viewer={viewer}
      badges={badges}
      accounts={accounts}
    />
  );
}

export default SettingsRoute;
