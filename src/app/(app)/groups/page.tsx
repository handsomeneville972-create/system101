import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, getUser } from "@/lib/auth";
import { profilePath } from "@/lib/urls";
import { GroupChatPage } from "@/components/groupchat/GroupChatPage";

export const instant = false;

export const metadata: Metadata = {
  title: "Group Chat",
};

export default async function GroupChatIndexPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/groups");

  const profile = await getProfile();
  const meName =
    profile?.display_name?.trim() || profile?.username || "Captain Levi";
  const myProfileHref = profilePath(profile?.username) ?? "/settings";

  return (
    <GroupChatPage
      userId={user.id}
      meName={meName}
      myProfileHref={myProfileHref}
    />
  );
}
