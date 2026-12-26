"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/actions/auth";
import { HomePage } from "./HomePage";
import {
  people,
  type Group,
  type HomeProfileDetail,
  type HomeSection,
  type HomeSheetKind,
  type Post,
} from "./homeData";

export function HomeRoute({
  myProfileHref,
  userId,
  myName,
  myHandle,
  myAvatar,
  initialMyPosts,
}: {
  myProfileHref: string;
  userId?: string;
  myName?: string;
  myHandle?: string;
  myAvatar?: string;
  initialMyPosts?: Post[];
}) {
  const router = useRouter();

  const navigate = (section: HomeSection) => {
    const paths: Record<HomeSection, string> = {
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
    router.push(paths[section]);
  };

  const openSheet = (kind: HomeSheetKind) => {
    if (kind === "signout") {
      void signOut();
      return;
    }
    const paths: Record<Exclude<HomeSheetKind, "signout">, string> = {
      createSuggy: "/suggy",
      network: "/network",
      apps: "/apps",
      books: "/ebooku",
      groups: "/groups",
      createGroup: "/groups/new",
      uploadApp: "/apps/publish",
      editProfile: myProfileHref,
    };
    router.push(paths[kind]);
  };

  const openProfile = (detail: HomeProfileDetail) => {
    const isOwn =
      detail.name === "Captain Levi" ||
      detail.handle?.toLowerCase() === "@captainlevi";
    if (isOwn) {
      router.push(myProfileHref);
      return;
    }
    // Reference people map to their Messages threads while profiles are not
    // part of this Home-only pass.
    const person = Object.values(people).find(
      (entry) =>
        entry.name === detail.name ||
        (detail.handle &&
          entry.handle.toLowerCase() === detail.handle.toLowerCase())
    );
    if (person) router.push(`/messages?to=${encodeURIComponent(person.id)}`);
  };

  const openApp = () => {
    router.push("/apps");
  };

  const openBook = () => {
    router.push("/ebooku");
  };

  const openGroup = () => {
    router.push("/groups");
  };

  const groupAction = (_group: Group, action: string) => {
    if (
      [
        "View group",
        "Open chat",
        "Group settings",
        "Join requests",
        "Edit group profile",
        "Manage members",
        "Assign new owner",
        "Leave group",
        "Delete group",
      ].some((label) => action.startsWith(label))
    ) {
      router.push("/groups");
    }
  };

  return (
    <HomePage
      onNavigate={navigate}
      onOpenSheet={openSheet}
      onOpenApp={openApp}
      onOpenBook={openBook}
      onOpenGroup={openGroup}
      onGroupAction={groupAction}
      onOpenProfile={openProfile}
      onMessagePerson={(personId) =>
        router.push(`/messages?to=${encodeURIComponent(personId)}`)
      }
      userId={userId}
      myName={myName}
      myHandle={myHandle}
      myAvatar={myAvatar}
      initialMyPosts={initialMyPosts}
    />
  );
}
