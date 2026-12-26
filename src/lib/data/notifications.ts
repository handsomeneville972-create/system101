import { cache } from "react";
import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { signedAvatar } from "@/lib/data/profiles";
import { myGroups, type MyGroup } from "@/lib/data/groups";
import type { InboxItem } from "@/lib/inbox";

type GroupJoin =
  | { name: string; slug: string }
  | { name: string; slug: string }[]
  | null;

type RequestRow = { group_id: string; groups: GroupJoin };
type SignalRow = { id: string; group_id: string; groups: GroupJoin };

export type InboxGroup = {
  slug: string;
  name: string;
  count: number;
};

export type HomeInbox = {
  unread: number;
  requests: InboxGroup[];
  signals: InboxGroup[];
};

function groupOf(value: GroupJoin): { name: string; slug: string } | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function addGroup(
  map: Map<string, InboxGroup>,
  groupId: string,
  group: GroupJoin
) {
  const value = groupOf(group);
  if (!value) return;
  const current = map.get(groupId) ?? {
    slug: value.slug,
    name: value.name,
    count: 0,
  };
  current.count += 1;
  map.set(groupId, current);
}

function sorted(map: Map<string, InboxGroup>): InboxGroup[] {
  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
}

export const unreadCount = cache(async (): Promise<number> => {
  const user = await getUser();
  if (!user) return 0;

  const sb = await supabaseServer();
  const { count } = await sb
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", user.id)
    .is("read_at", null);

  return count ?? 0;
});

/**
 * Opening Notifications counts as viewing the whole inbox, so every unread
 * notification is marked read and the sidebar badge clears.
 */
export async function markAllNotificationsRead(): Promise<void> {
  const user = await getUser();
  if (!user) return;

  const sb = await supabaseServer();
  await sb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", user.id)
    .is("read_at", null);
}

type NotificationRow = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string;
  read_at: string | null;
  created_at: string;
  actor_id: string | null;
  group_id: string | null;
  dedupe_key: string | null;
  entity_type: string | null;
  entity_id: string | null;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

/**
 * One read of the inbox with the related profiles, groups, join reasons and
 * review ratings attached. Counts are derived from this list, so every count
 * on the page and the notification cards agree.
 */
export async function listInbox(limit = 100): Promise<InboxItem[]> {
  const user = await getUser();
  if (!user) return [];

  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("notifications")
    .select(
      "id,kind,title,body,href,read_at,created_at,actor_id,group_id,dedupe_key,entity_type,entity_id"
    )
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  const rows = (data ?? []) as NotificationRow[];
  if (rows.length === 0) return [];

  const actorIds = Array.from(
    new Set(rows.map((row) => row.actor_id).filter((id): id is string => !!id))
  );
  const groupIds = Array.from(
    new Set(rows.map((row) => row.group_id).filter((id): id is string => !!id))
  );
  const requestIds = Array.from(
    new Set(
      rows
        .filter((row) => row.kind === "join_request" && row.entity_type === "join_request")
        .map((row) => row.entity_id)
        .filter((id): id is string => !!id)
    )
  );
  const reviewIds = Array.from(
    new Set(
      rows
        .filter((row) => row.kind === "review")
        .map((row) => {
          const match = /^review:([0-9a-f-]{36})$/i.exec(row.dedupe_key ?? "");
          return match?.[1] ?? null;
        })
        .filter((id): id is string => !!id)
    )
  );

  const [profilesResult, groupsResult, requestsResult, reviewsResult, rolesResult] =
    await Promise.all([
      actorIds.length
        ? sb
            .from("profiles")
            .select("id,display_name,username,avatar_url")
            .in("id", actorIds)
        : Promise.resolve({ data: [] as ProfileRow[] }),
      groupIds.length
        ? sb
            .from("groups")
            .select("id,name,slug,leader_id")
            .in("id", groupIds)
        : Promise.resolve({
            data: [] as { id: string; name: string; slug: string; leader_id: string | null }[],
          }),
      requestIds.length
        ? sb
            .from("join_requests")
            .select("id,reason,status")
            .in("id", requestIds)
        : Promise.resolve({ data: [] as { id: string; reason: string; status: string }[] }),
      reviewIds.length
        ? sb.from("reviews").select("id,rating").in("id", reviewIds)
        : Promise.resolve({ data: [] as { id: string; rating: number }[] }),
      groupIds.length
        ? sb
            .from("group_members")
            .select("group_id,role")
            .eq("user_id", user.id)
            .in("group_id", groupIds)
        : Promise.resolve({ data: [] as { group_id: string; role: string }[] }),
    ]);

  const profiles = new Map(
    ((profilesResult.data ?? []) as ProfileRow[]).map((profile) => [profile.id, profile])
  );
  const groupRows = (groupsResult.data ?? []) as {
    id: string;
    name: string;
    slug: string;
    leader_id: string | null;
  }[];
  const groups = new Map(groupRows.map((group) => [group.id, group]));
  const adminGroupIds = new Set<string>();
  for (const group of groups.values()) {
    if (group.leader_id === user.id) adminGroupIds.add(group.id);
  }
  for (const membership of (rolesResult.data ?? []) as {
    group_id: string;
    role: string;
  }[]) {
    if (membership.role === "leader" || membership.role === "admin") {
      adminGroupIds.add(membership.group_id);
    }
  }
  const requests = new Map(
    (
      (requestsResult.data ?? []) as {
        id: string;
        reason: string;
        status: string;
      }[]
    ).map((request) => [request.id, request])
  );
  const ratings = new Map(
    ((reviewsResult.data ?? []) as { id: string; rating: number }[]).map((review) => [
      review.id,
      review.rating,
    ])
  );

  // Signed avatar URLs are per path. Sign each unique path once.
  const avatarPaths = Array.from(
    new Set(
      Array.from(profiles.values())
        .map((profile) => profile.avatar_url)
        .filter((path): path is string => !!path)
    )
  );
  const signed = new Map(
    await Promise.all(
      avatarPaths.map(async (path) => [path, await signedAvatar(path)] as const)
    )
  );

  return rows.map((row) => {
    const profile = row.actor_id ? profiles.get(row.actor_id) ?? null : null;
    const group = row.group_id ? groups.get(row.group_id) ?? null : null;
    const request =
      row.kind === "join_request" && row.entity_id
        ? requests.get(row.entity_id) ?? null
        : null;
    const reviewId = row.kind === "review"
      ? /^review:([0-9a-f-]{36})$/i.exec(row.dedupe_key ?? "")?.[1] ?? null
      : null;

    return {
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
      href: row.href,
      read_at: row.read_at,
      created_at: row.created_at,
      actor: profile
        ? {
            id: profile.id,
            name: profile.display_name?.trim() || profile.username || "Member",
            username: profile.username,
            avatarUrl: profile.avatar_url
              ? signed.get(profile.avatar_url) ?? null
              : null,
          }
        : null,
      group: group ? { id: group.id, name: group.name, slug: group.slug } : null,
      joinRequest: request
        ? { id: request.id, reason: request.reason, status: request.status }
        : null,
      canDecide: Boolean(
        row.kind === "join_request" &&
          request?.status === "pending" &&
          row.group_id &&
          adminGroupIds.has(row.group_id),
      ),
      rating: reviewId ? ratings.get(reviewId) ?? null : null,
    } satisfies InboxItem;
  });
}

export async function purgeMyNotifications(): Promise<void> {
  const user = await getUser();
  if (!user) return;

  const sb = await supabaseServer();
  await sb.rpc("purge_my_notifications");
}

export async function homeInbox(groupsArg?: MyGroup[]): Promise<HomeInbox> {
  const user = await getUser();
  if (!user) return { unread: 0, requests: [], signals: [] };

  // Home already loads memberships. Accepting them avoids a duplicate query
  // (and a duplicate auth lookup) on the most common signed-in page.
  const groups = groupsArg ?? (await myGroups());
  const groupIds = groups
    .map((item) => item.group?.id)
    .filter((id): id is string => !!id);
  const leaderIds = groups
    .filter(
      (item) =>
        (item.role === "leader" || item.role === "admin") && item.group,
    )
    .map((item) => item.group!.id);

  const sb = await supabaseServer();

  if (groupIds.length === 0) {
    const { count } = await sb
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .is("read_at", null);

    return { unread: count ?? 0, requests: [], signals: [] };
  }

  await Promise.all(
    groupIds.map((id) => sb.rpc("settle_due_suggies", { p_group: id }))
  );

  const { count } = await sb
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", user.id)
    .is("read_at", null);

  const requestMap = new Map<string, InboxGroup>();
  if (leaderIds.length > 0) {
    // Founder + admins only. Members still see join requests in notifications.
    const { data } = await sb
      .from("join_requests")
      .select("group_id, groups(name,slug)")
      .in("group_id", leaderIds)
      .eq("status", "pending");

    for (const row of (data ?? []) as RequestRow[]) {
      addGroup(requestMap, row.group_id, row.groups);
    }
  }

  const signalMap = new Map<string, InboxGroup>();
  const { data: signalData } = await sb
    .from("suggies")
    .select("id, group_id, groups(name,slug)")
    .in("group_id", groupIds)
    .eq("status", "voting");

  const signals = (signalData ?? []) as SignalRow[];
  if (signals.length > 0) {
    const { data: votes } = await sb
      .from("suggy_votes")
      .select("suggy_id")
      .eq("voter_id", user.id)
      .in(
        "suggy_id",
        signals.map((signal) => signal.id)
      );

    const voted = new Set((votes ?? []).map((vote) => vote.suggy_id));
    for (const signal of signals) {
      if (voted.has(signal.id)) continue;
      addGroup(signalMap, signal.group_id, signal.groups);
    }
  }

  return {
    unread: count ?? 0,
    requests: sorted(requestMap),
    signals: sorted(signalMap),
  };
}
