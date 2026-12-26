import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser, getProfile } from "@/lib/auth";
import {
  directMessageCandidates,
  directPeerIdsByUsername,
  directThreadByUsername,
} from "@/lib/data/direct-messages";
import { myGroups } from "@/lib/data/groups";
import { markAllConversationsRead } from "@/lib/data/messages";
import {
  REFERENCE_PEOPLE,
  referencePersonByUsername,
} from "@/lib/messages-reference";
import { MessagesClient } from "@/components/messages/inbox/MessagesClient";
import type { RealThreadPayload } from "@/components/messages/inbox/types";

export const instant = false;

export const metadata: Metadata = {
  title: "Messages",
};

type MessagesPageProps = {
  searchParams: Promise<{ dm?: string; to?: string }>;
};

export default async function MessagesPage({ searchParams }: MessagesPageProps) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/messages");

  // Visiting Messages clears the unread sidebar badge and marks every
  // conversation read so the count stays gone after a reload.
  await markAllConversationsRead();

  const { dm, to } = await searchParams;
  const referenceUsernames = Object.values(REFERENCE_PEOPLE).map(
    (person) => person.username
  );
  const [profile, candidates, referencePeerIds, memberships, realThread] =
    await Promise.all([
      getProfile(),
      directMessageCandidates(),
      directPeerIdsByUsername(referenceUsernames),
      myGroups(),
      dm && !referencePersonByUsername(dm)
        ? directThreadByUsername(dm)
        : Promise.resolve(null),
    ]);

  const groups = memberships.flatMap(({ group }) =>
    group ? [{ id: group.id, name: group.name, slug: group.slug }] : []
  );

  const referenceTarget = to
    ? Object.values(REFERENCE_PEOPLE).find(
        (person) =>
          person.id === to ||
          person.username === to.replace(/^@+/, "").toLowerCase() ||
          person.handle === to.toLowerCase()
      ) ?? null
    : null;

  let initialRealThread: RealThreadPayload | null = null;
  if (realThread && realThread.status === "ok") {
    const key = `real:${realThread.peer.username ?? realThread.peer.id}`;
    initialRealThread = {
      key,
      conversationId: realThread.conversationId,
      peer: realThread.peer,
      me: realThread.me,
      messages: realThread.messages,
    };
  }

  return (
    <MessagesClient
      me={{
        id: user.id,
        name: profile?.display_name?.trim() || profile?.username || "Captain Levi",
      }}
      initialRealThread={initialRealThread}
      initialReferenceId={initialRealThread ? null : referenceTarget?.id ?? null}
      candidates={candidates}
      referencePeerIds={referencePeerIds}
      groups={groups}
    />
  );
}
