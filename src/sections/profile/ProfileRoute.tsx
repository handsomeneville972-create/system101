"use client";

import { useRouter } from "next/navigation";
import { ProfilePage, type ProfilePageProps } from "./ProfilePage";

export function ProfileRoute(
  props: Omit<ProfilePageProps, "onNavigate">,
) {
  const router = useRouter();

  const navigate = (section: ProfilePageProps["onNavigate"] extends (s: infer S) => void ? S : never) => {
    const paths: Record<string, string> = {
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
    router.push(paths[section] ?? "/home");
  };

  return (
    <ProfilePage {...props} onNavigate={navigate} />
  );
}

export default ProfileRoute;
