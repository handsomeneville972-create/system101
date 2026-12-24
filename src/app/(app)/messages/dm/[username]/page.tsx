import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { directThreadByUsername } from "@/lib/data/direct-messages";
import { DirectChat } from "@/components/messages/direct/DirectChat";

export const instant = false;

type DirectPageProps = {
  params: Promise<{ username: string }>;
};

export default async function DirectMessagePage({ params }: DirectPageProps) {
  const { username } = await params;
  const user = await getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=/messages/dm/${encodeURIComponent(username)}`);
  }

  const thread = await directThreadByUsername(username);
  if (thread.status === "not_found") notFound();
  if (thread.status === "self") redirect("/messages");

  return (
    <DirectChat
      key={thread.peer.id}
      conversationId={thread.conversationId}
      peer={thread.peer}
      me={thread.me}
      initialMessages={thread.messages}
      initialHasMore={thread.hasMore}
      initialPinned={thread.pinned}
      initialLastReadAt={thread.lastReadAt}
      peerLastReadAt={thread.peerLastReadAt}
    />
  );
}
