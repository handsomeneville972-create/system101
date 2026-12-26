import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { directMessageCandidates, directThreadByUsername } from "@/lib/data/direct-messages";
import { markAllConversationsRead } from "@/lib/data/messages";
import { inboxThreads } from "@/lib/data/direct-messages";
import { myGroups } from "@/lib/data/groups";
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

  await markAllConversationsRead();

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/messages");

  const { dm, to } = await searchParams;
  const [candidates, { threads }, memberships] = await Promise.all([
    directMessageCandidates(),
    inboxThreads(),
    myGroups(),
  ]);

  const groups = memberships.flatMap(({ group }) =>
    group ? [{ id: group.id, name: group.name, slug: group.slug }] : []
  );

  const directThreads = await Promise.all(
    threads
      .filter((thread) => thread.kind === "direct" && thread.username)
      .map(async (thread) => {
        const result = await directThreadByUsername(thread.username as string);
        if (result.status !== "ok") return null;
        const key = `real:${result.peer.username ?? result.peer.id}`;
        const payload: RealThreadPayload = {
          key,
          conversationId: result.conversationId,
          peer: result.peer,
          me: { ...result.me, avatarUrl: viewer.avatarUrl ?? null },
          messages: result.messages,
        };
        return payload;
      }),
  );

  const initialRealThreads: RealThreadPayload[] = directThreads.filter(
    (thread): thread is RealThreadPayload => thread !== null,
  );

  let initialKey: string | null = null;
  const wantedDm = dm?.replace(/^@+/, "").toLowerCase();
  if (wantedDm) {
    initialKey =
      initialRealThreads.find(
        (thread) => (thread.peer.username ?? "").toLowerCase() === wantedDm,
      )?.key ?? null;
  }
  if (!initialKey && to) {
    initialKey =
      initialRealThreads.find(
        (thread) =>
          thread.peer.id === to ||
          (thread.peer.username ?? "").toLowerCase() === to.replace(/^@+/, "").toLowerCase(),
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
    />
  );
}
