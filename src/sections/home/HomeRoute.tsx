"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/actions/auth";
import { HomePage, type HomePageProps } from "./HomePage";

export function HomeRoute({
  myProfileHref,
  ...props
}: Omit<HomePageProps, "onNavigate" | "onOpenSheet"> & {
  myProfileHref: string;
}) {
  const router = useRouter();

  const navigate = (section: HomePageProps["onNavigate"] extends (s: infer S) => void ? S : never) => {
    const paths: Record<string, string> = {
      home: "/home",
      profile: myProfileHref,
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

  const openSheet = (kind: HomePageProps["onOpenSheet"] extends (k: infer K) => void ? K : never) => {
    if (kind === "signout") {
      void signOut();
      return;
    }
    const paths: Record<string, string> = {
      createSuggy: "/suggy",
      network: "/findem",
      apps: "/apps",
      books: "/ebooku",
      groups: "/groups",
      createGroup: "/groups/new",
      uploadApp: "/apps/publish",
      editProfile: myProfileHref,
    };
    router.push(paths[kind] ?? "/home");
  };

  return (
    <HomePage
      {...props}
      onNavigate={navigate}
      onOpenSheet={openSheet}
    />
  );
}
