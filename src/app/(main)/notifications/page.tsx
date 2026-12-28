import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getUser } from "@/lib/auth";
import {
  listInbox,
  markAllNotificationsRead,
  purgeMyNotifications,
} from "@/lib/data/notifications";
import { InboxBrowser } from "@/components/inbox/inbox-browser";

export const instant = false;

export const metadata: Metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/notifications");

  await connection();
  await purgeMyNotifications();
  await markAllNotificationsRead();

  const items = await listInbox();

  // eslint-disable-next-line react-hooks/purity
  return <InboxBrowser items={items} now={Date.now()} userId={user.id} />;
}
