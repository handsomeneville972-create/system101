"use client";

import { useRouter } from "next/navigation";
import SettingsPage from "./SettingsPage";
import type { SettingsViewName } from "./settingsData";

export function SettingsRoute({
  myAppsCount = 0,
  userId,
}: {
  myAppsCount?: number;
  userId?: string;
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
    />
  );
}

export default SettingsRoute;
