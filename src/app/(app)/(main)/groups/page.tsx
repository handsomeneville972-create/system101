import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, LockKeyhole, Users } from "lucide-react";
import { getUser } from "@/lib/auth";
import { leaveGroup } from "@/lib/actions/groups";
import { groupChatData } from "@/lib/data/group-chat";
import { groupChatSummaries } from "@/lib/data/direct-messages";
import { myGroups } from "@/lib/data/groups";
import { supabaseServer } from "@/lib/supabase-server";
import { GroupsList, type GroupListRow } from "@/components/messages/group/GroupsList";

const GroupChat = dynamic(
  () => import("@/components/messages/group/GroupChat").then((mod) => mod.GroupChat),
  {
    loading: () => (
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-5">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-16 w-full rounded-2xl" />
        <Skeleton className="min-h-0 flex-1 w-full rounded-2xl" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    ),
  },
);
import { Honeycomb, WebGraphic } from "@/components/messages/messages-ui";

export const instant = false;

export const metadata: Metadata = {
  title: "Group Chat",
};

export default async function GroupChatIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string; room?: string; room_request?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/groups");

  const { group: requestedGroup, room: requestedRoom } = await searchParams;
  const [memberships, groupsResult, summaries] = await Promise.all([
    myGroups(),
    (await supabaseServer())
      .from("groups")
      .select("id,slug,name,interest,active,group_members(count)")
      .order("active", { ascending: false })
      .order("name", { ascending: true }),
    groupChatSummaries(),
  ]);

  const joined = new Map(
    memberships
      .filter((entry) => entry.group)
      .map((entry) => [entry.group!.id, entry.role]),
  );
  const groups: GroupListRow[] = ((groupsResult.data ?? []) as {
    id: string;
    slug: string;
    name: string;
    interest: string;
    active: boolean;
    group_members?: { count?: number | string }[];
  }[]).map((group) => ({
    id: group.id,
    slug: group.slug,
    name: group.name,
    interest: group.interest,
    active: group.active,
    memberCount: Number(group.group_members?.[0]?.count ?? 0),
    role: joined.get(group.id) ?? null,
    lastRoomEmoji: summaries.get(group.slug)?.lastRoomEmoji ?? null,
    lastRoomName: summaries.get(group.slug)?.lastRoomName ?? null,
    lastBody: summaries.get(group.slug)?.lastBody ?? null,
    lastSender: summaries.get(group.slug)?.lastSender ?? null,
    totalUnread: summaries.get(group.slug)?.totalUnread ?? 0,
  }));

  const selected = requestedGroup
    ? groups.find((group) => group.slug === requestedGroup) ?? null
    : null;
  if (requestedGroup && !selected) notFound();

  const room = selected
    ? await groupChatData(selected.slug, requestedRoom ?? null)
    : null;

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 w-full min-w-0 overflow-hidden bg-black md:h-dvh">
      <GroupsList
        groups={groups}
        selectedSlug={selected?.slug ?? null}
        className={selected ? "hidden md:flex" : "flex"}
      />

      <section
        aria-label={selected ? `${selected.name} chat` : "Group chat"}
        className={`min-h-0 min-w-0 flex-1 flex-col ${
          selected ? "flex" : "hidden md:flex"
        }`}
      >
        {!selected ? (
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050505]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <Honeycomb
                cell={34}
                className="right-[-70px] top-[-20px] h-[250px] w-[280px] opacity-70"
              />
              <Honeycomb
                cell={34}
                className="bottom-[-30px] left-[-50px] h-[250px] w-[280px] opacity-70"
              />
            </div>
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
              <span className="inline-flex h-28 w-28 items-center justify-center rounded-full bg-black/60">
                <WebGraphic size={92} />
              </span>
              <h2 className="mt-5 text-[22px] font-bold tracking-tight text-white">
                Select group to chat
              </h2>
              <p className="mt-1.5 max-w-[280px] text-[14px] leading-relaxed text-zinc-400">
                Pick a group from the left to open its chat here.
              </p>
            </div>
          </div>
        ) : room?.status === "ok" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-black">
            <GroupChat
              key={room.conversationId}
              embedded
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
              initialRoomId={room.roomId}
              initialRooms={room.rooms}
              leaveAction={leaveGroup}
            />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center bg-[#050505] px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--line)] bg-white/[0.04]">
              <LockKeyhole className="h-5 w-5 text-zinc-400" aria-hidden />
            </div>
            <h2 className="mt-4 text-lg font-bold text-white">
              {selected.name}
            </h2>
            <p className="mt-1 max-w-[300px] text-[13px] leading-relaxed text-zinc-400">
              Chat is for group members. View the group to request a spot.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link
                href={`/groups/${selected.slug}`}
                className="rounded-full bg-white px-4 py-2 text-[12px] font-bold text-zinc-950 hover:bg-zinc-200"
              >
                <Users size={14} className="mr-1 inline" aria-hidden /> View group
              </Link>
              <Link
                href="/groups"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] px-4 py-2 text-[12px] font-bold text-zinc-200 hover:bg-white/[0.04]"
              >
                <ArrowLeft size={14} aria-hidden /> All groups
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
