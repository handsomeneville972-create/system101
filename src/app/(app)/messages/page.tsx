import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { directMessageCandidates, inboxThreads } from "@/lib/data/direct-messages";
import { InboxClient } from "@/components/messages/inbox/InboxClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Messages",
};

export default async function MessagesPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/messages");

  const [{ threads, directMessagesReady }, candidates] = await Promise.all([
    inboxThreads(),
    directMessageCandidates(),
  ]);

  return (
    <InboxClient
      threads={threads}
      candidates={directMessagesReady ? candidates : []}
      directMessagesReady={directMessagesReady}
    />
  );
}
