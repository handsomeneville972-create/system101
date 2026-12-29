import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { groupBySlug } from "@/lib/data/groups";
import { groupSignals, type GroupSignal } from "@/lib/data/suggy";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/lib/auth";
import { interestLabel } from "@/lib/domain";
import { clampDescription, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { JoinRequestForm } from "@/components/groups/JoinRequestForm";
import { JoinRequestsPanel } from "@/components/groups/JoinRequestsPanel";
import { AddGroupMember } from "@/components/groups/AddGroupMember";
import { InviteLinks } from "@/components/groups/InviteLinks";
import { UsernameInvites } from "@/components/groups/UsernameInvites";
import { InviteResponse } from "@/components/groups/InviteResponse";
import { GroupSettings } from "@/components/groups/GroupSettings";
import { getViewerEntitlements } from "@/lib/entitlements";
import { GroupMembers } from "@/components/groups/GroupMembers";
import { LeaveGroup } from "@/components/groups/LeaveGroup";
import { CancelJoinRequest } from "@/components/groups/CancelJoinRequest";
import { CreateSuggyForm } from "@/components/suggy/CreateSuggyForm";
import { SuggyVotePanel } from "@/components/suggy/SuggyVotePanel";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const group = await groupBySlug(slug);
  if (!group) return {};

  const interest = interestLabel(group.interest) ?? "interest";
  return pageMetadata({
    title: group.name,
    description: clampDescription(
      group.rules,
      `A member-run ${interest} room on ${SITE.name}. Request entry with a reason; the founder and admins review requests.`,
    ),
    path: `/groups/${group.slug}`,
  });
}

async function SignalsList({
  slug,
  signals,
}: {
  slug: string;
  signals: Promise<GroupSignal[]>;
}) {
  return <SuggyVotePanel slug={slug} signals={await signals} />;
}

function SignalsListSkeleton() {
  return (
    <LoadingRegion label="Loading signals…" className="space-y-4">
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="rounded-lg border hairline p-4" aria-hidden="true">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-2 h-3 w-4/5" />
          <Skeleton className="mt-3 h-7 w-32 rounded-full" />
        </div>
      ))}
    </LoadingRegion>
  );
}

export default async function GroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { slug } = await params;
  const { created } = await searchParams;
  const group = await groupBySlug(slug);
  if (!group) notFound();

  const user = await getUser();
  const memberCount = group.members.length;
  const signals = group.isMember ? groupSignals(group.id) : Promise.resolve([]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{group.name}</h1>
        <div className="flex items-center gap-2">
          {group.isMember && (
            <Link
              href={`/groups?group=${encodeURIComponent(group.slug)}`}
              className="btn-pill inline-flex items-center gap-1.5 bg-white px-3.5 py-1.5 text-xs font-medium text-black transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden />
              Open chat
            </Link>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              group.active ? "bg-white/10 text-zinc-200" : "border hairline text-zinc-400"
            }`}
          >
            {group.active ? "active" : "forming"}
          </span>
        </div>
      </div>
      <p className="mt-1 text-sm text-zinc-400">
        {interestLabel(group.interest) ?? "Interest"} · {memberCount}{" "}
        {memberCount === 1 ? "member" : "members"} · Enter with reason. Founder and admins review requests.
      </p>

      {group.rules && (
        <div className="card mt-6 p-6">
          <h2 className="text-sm font-medium">Rules</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-400">{group.rules}</p>
        </div>
      )}

      {group.isMember ? (
        <div className="mt-6 space-y-6">
          {group.isLeader && !group.active && (
            <UsernameInvites
              groupId={group.id}
              slug={group.slug}
              interest={group.interest}
              invitees={group.invitees}
              justCreated={created === "1"}
            />
          )}
          {group.isLeader && group.invites.length > 0 && (
            <details className="card p-6">
              <summary className="cursor-pointer text-sm font-medium">
                Legacy invite links
              </summary>
              <p className="mt-2 text-xs text-zinc-500">
                Older email invites still work until they expire.
              </p>
              <div className="mt-3">
                <InviteLinks
                  invites={group.invites}
                  groupId={group.id}
                  slug={group.slug}
                />
              </div>
            </details>
          )}
          {group.isLeader && (
            <div className="card p-6">
              <h2 className="text-sm font-medium">Group settings</h2>
              <div className="mt-3">
                <GroupSettings
                  groupId={group.id}
                  slug={group.slug}
                  name={group.name}
                  rules={group.rules}
                  membersCanAdd={group.members_can_add_members}
                  isPrivate={group.is_private}
                  priceCents={group.price_cents}
                  canUsePrivatePaid={Boolean((await getViewerEntitlements((await getUser())?.id)).values.private_paid_guilds)}
                />
              </div>
            </div>
          )}
          {group.active &&
            (group.isAdmin || group.members_can_add_members) && (
              <AddGroupMember groupId={group.id} slug={group.slug} />
            )}
          <div className="card p-6">
            <h2 className="text-sm font-medium">Join requests</h2>
            <div className="mt-3">
              {group.isAdmin ? (
                <JoinRequestsPanel
                  slug={group.slug}
                  requests={group.openRequests}
                />
              ) : (
                <p className="text-sm text-zinc-500">
                  Only the founder and admins can review join requests.
                </p>
              )}
            </div>
          </div>
          <div className="card p-6">
            <h2 className="text-sm font-medium">Signals</h2>
            <div className="mt-3 space-y-4">
              {group.isLeader && group.active && (
                <CreateSuggyForm
                  groupId={group.id}
                  slug={group.slug}
                  userId={user?.id ?? ""}
                />
              )}
              {group.isLeader && !group.active && (
                <p className="text-sm text-zinc-500">Activate the group to post signals.</p>
              )}
              <Suspense fallback={<SignalsListSkeleton />}>
                <SignalsList slug={group.slug} signals={signals} />
              </Suspense>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="text-sm font-medium">Members</h2>
            <div className="mt-3">
              <GroupMembers
                groupId={group.id}
                slug={group.slug}
                members={group.members}
                leaderId={group.leader_id}
                isLeader={group.isLeader}
                currentUserId={user?.id ?? ""}
              />
            </div>
            {!group.isLeader && (
              <div className="mt-4 border-t hairline pt-4">
                <LeaveGroup groupId={group.id} />
              </div>
            )}
          </div>
        </div>
      ) : group.myInvite ? (
        <InviteResponse
          inviteId={group.myInvite.id}
          slug={group.slug}
          groupName={group.name}
        />
      ) : group.pendingRequest ? (
        <div className="card mt-6 p-6 text-sm text-zinc-300">
          Your request is pending. The founder or an admin will review it.
          <CancelJoinRequest requestId={group.pendingRequest.id} slug={group.slug} />
        </div>
      ) : group.lastDenied ? (
        <div className="mt-6 space-y-4">
          <div className="card p-6">
            <h2 className="text-sm font-medium">Last application</h2>
            <p className="mt-2 text-sm text-zinc-400">
              {group.lastDenied.reason ?? "Declined by group leadership."}
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              {new Date(group.lastDenied.retry_at) > new Date()
                ? `You can request again on ${new Date(group.lastDenied.retry_at).toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric", year: "numeric" }
                  )}.`
                : "You can request again now."}
            </p>
          </div>
          {new Date(group.lastDenied.retry_at) <= new Date() && user && (
            <JoinRequestForm groupId={group.id} slug={group.slug} />
          )}
        </div>
      ) : user && group.active ? (
        <JoinRequestForm groupId={group.id} slug={group.slug} />
      ) : user ? (
        <div className="card mt-6 p-6 text-sm text-zinc-400">
          This group is still forming. Invites activate it.
        </div>
      ) : (
        <div className="card mt-6 p-6">
          <p className="text-sm text-zinc-400">Sign in to request to join.</p>
          <Link
            href={`/auth/sign-in?next=/groups/${group.slug}`}
            className="btn-pill mt-4 inline-block bg-white px-5 py-2.5 text-sm font-medium text-black"
          >
            Sign in
          </Link>
        </div>
      )}
    </div>
  );
}
