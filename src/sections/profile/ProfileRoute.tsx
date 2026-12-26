"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/actions/auth";
import { ProfilePage } from "./ProfilePage";
import type { ProfileSection, ProfileSheetKind } from "./profileData";

export function ProfileRoute({ userId }: { userId?: string }) {
  const router = useRouter();

  const navigate = (section: ProfileSection) => {
    const paths: Record<ProfileSection, string> = {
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
    router.push(paths[section]);
  };

  const openSheet = (kind: ProfileSheetKind) => {
    if (kind === "signout") {
      void signOut();
      return;
    }
    if (kind === "uploadApp") {
      router.push("/apps/publish");
      return;
    }
    // editProfile and network open locally inside ProfilePage.
  };

  const openApp = () => {
    router.push("/apps");
  };

  const openBook = () => {
    router.push("/ebooku");
  };

  return (
    <ProfilePage
      onNavigate={navigate}
      onOpenSheet={openSheet}
      onOpenApp={openApp}
      onOpenBook={openBook}
      onMessagePerson={(personId) =>
        router.push(`/messages?to=${encodeURIComponent(personId)}`)
      }
      userId={userId}
    />
  );
}

export default ProfileRoute;
