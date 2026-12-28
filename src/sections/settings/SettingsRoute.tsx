"use client";

import { useRouter } from "next/navigation";
import SettingsPage, { type SettingsPageProps } from "./SettingsPage";
import type { SettingsViewName } from "./settingsData";

export function SettingsRoute(props: SettingsPageProps) {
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

  return <SettingsPage {...props} onNavigate={navigate} />;
}

export default SettingsRoute;
