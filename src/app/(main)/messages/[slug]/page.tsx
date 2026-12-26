import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { getUser } from "@/lib/auth";
import { leaveGroup } from "@/lib/actions/groups";
import { groupChatData } from "@/lib/data/group-chat";
import { GroupChat } from "@/components/messages/group/GroupChat";

export const instant = false;

type ChatPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ChatPage({ params }: ChatPageProps) {
  const { slug } = await params;
  const user = await getUser();
  if (!user) redirect(`/auth/sign-in?next=/messages/${encodeURIComponent(slug)}`);

  const room = await groupChatData(slug);
  if (room.status === "not_found") notFound();

  if (room.status === "not_member") {
    return (
      <div className="flex min-h-dvh w-full flex-col items-center justify-center bg-black px-4 py-16 text-center text-[#f5f5f4]">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(235,235,235,0.14)] bg-white/[0.04]">
          <LockKeyhole className="h-5 w-5 text-[#a3a3a3]" aria-hidden />
        </div>
        <h1 className="mt-4 text-xl font-semibold">{room.group.name}</h1>
        <p className="mt-2 text-sm text-[#a3a3a3]">
          Chat is for group members. View the group to request a spot.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/groups/${room.group.slug}`}
            className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition-transform active:scale-95"
          >
            View group
          </Link>
          <Link
            href="/messages"
            className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(235,235,235,0.14)] px-5 py-2.5 text-sm text-[#f5f5f4] transition-colors hover:bg-white/[0.04]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Messages
          </Link>
        </div>
      </div>
    );
  }

  return (
    <GroupChat
      key={room.conversationId}
      conversationId={room.conversationId}
      slug={room.group.slug}
      group={room.group}
      isLeader={room.isLeader}
      me={room.me}
      members={room.members}
      messages={room.messages}
      hasMore={room.hasMore}
      reads={room.reads}
      pinned={room.pinned}
      pinnedSignalId={room.pinnedSignalId}
      signals={room.signals}
      shelf={room.shelf}
      muted={room.muted}
      leaveAction={leaveGroup}
    />
  );
}
