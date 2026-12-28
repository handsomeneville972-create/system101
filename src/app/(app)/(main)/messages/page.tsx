import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { directMessageCandidates, directThreadByUsername } from "@/lib/data/direct-messages";
import { inboxThreads } from "@/lib/data/direct-messages";
import { listBlockedPeerIds, listConversationPreferences } from "@/lib/data/conversation-prefs";
import { myGroups } from "@/lib/data/groups";
import { MessagesClient } from "@/components/messages/inbox/MessagesClient";
import type { RealThreadPayload } from "@/components/messages/inbox/types";

export const instant = false;

export const metadata: Metadata = {
  title: "Messages",
};

type MessagesPageProps = {
  searchParams: Promise<{ dm?: string; to?: string; room?: string }>;
};

export default async function MessagesPage({ searchParams }: MessagesPageProps) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/messages");

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/messages");

  const { dm, to, room: requestedRoom } = await searchParams;
  const [candidates, { threads }, memberships, preferences, blockedPeers] = await Promise.all([
    directMessageCandidates(),
    inboxThreads(),
    myGroups(),
    listConversationPreferences(user.id),
    listBlockedPeerIds(user.id),
  ]);

  const groups = memberships.flatMap(({ group }) =>
    group ? [{ id: group.id, name: group.name, slug: group.slug }] : []
  );

  const wantedDm = dm?.replace(/^@+/, "").toLowerCase();
  const directThreads = threads.filter((thread) => thread.kind === "direct" && thread.username);
  const initialThread =
    directThreads.find(
      (thread) =>
        (wantedDm && (thread.username ?? "").toLowerCase() === wantedDm) ||
        (to &&
          (thread.username ?? "").toLowerCase() === to.replace(/^@+/, "").toLowerCase()),
    ) ?? null;

  const payloads = await Promise.all(
    directThreads.map(async (thread) => {
      const isInitial = initialThread?.id === thread.id;
      const result = await directThreadByUsername(
        thread.username as string,
        isInitial ? requestedRoom ?? null : null,
      );
      if (result.status !== "ok") return null;
      const key = `real:${result.peer.username ?? result.peer.id}`;
      const payload: RealThreadPayload = {
        key,
        conversationId: result.conversationId,
        peer: result.peer,
        me: { ...result.me, avatarUrl: viewer.avatarUrl ?? null },
        messages: result.messages,
        hasMore: result.hasMore,
        pinned: result.pinned,
        roomId: result.roomId,
        rooms: result.rooms,
        lastRoomEmoji: thread.lastRoomEmoji,
        lastRoomName: thread.lastRoomName,
        lastRoomId: thread.lastRoomId,
        totalUnread: thread.totalUnread,
        peerLastReadAt: result.peerLastReadAt,
      };
      return payload;
    }),
  );

  const initialRealThreads: RealThreadPayload[] = payloads.filter(
    (thread): thread is RealThreadPayload => thread !== null,
  );

  let initialKey: string | null = null;
  if (initialThread) {
    initialKey =
      initialRealThreads.find(
        (thread) => thread.peer.username === initialThread.username,
      )?.key ?? null;
  }

  return (
    <MessagesClient
      me={{
        id: user.id,
        name: viewer.name,
        avatarUrl: viewer.avatarUrl,
      }}
      initialRealThreads={initialRealThreads}
      initialKey={initialKey}
      candidates={candidates}
      groups={groups}
      initialPreferences={preferences}
      initialBlockedPeers={blockedPeers}
    />
  );
}
