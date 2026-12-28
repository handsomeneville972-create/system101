import "server-only";

import { cache } from "react";
import { cachedSignedUrls } from "@/lib/media-signing";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  CHAT_ROOM_LIMIT,
  CHAT_ROOM_RESTORE_WINDOW_DAYS,
  type ChatMainStats,
  type ChatRoom,
  type ChatRoomMemberOption,
  type ChatRoomRequest,
  type RoomNotificationLevel,
  type RoomParentType,
  type RoomRequestStatus,
  type RoomSection,
  type RoomStatus,
  type RoomViewerRole,
  type RoomVoiceParticipant,
  type RoomsBundle,
} from "@/lib/chat-rooms";

export type RoomParentAccess = {
  parentType: RoomParentType;
  parentId: string;
  conversationId: string;
  parentName: string;
  parentHandle: string;
  parentAvatarPath: string | null;
  viewerId: string;
  viewerRole: RoomViewerRole;
  canManage: boolean;
  isGroupCreator: boolean;
  isMember: boolean;
  isGroup: boolean;
  groupSlug: string | null;
  groupLeaderId: string | null;
  directA: string | null;
  directB: string | null;
  peerId: string | null;
};

type RoomRow = {
  id: string;
  parent_type: RoomParentType;
  parent_id: string;
  section: RoomSection;
  emoji: string;
  name: string;
  purpose: string | null;
  position: number;
  created_by: string;
  status: RoomStatus;
  is_main: boolean;
  visibility: "public" | "private";
  allowed_member_ids: string[] | null;
  paused_by: string | null;
  paused_at: string | null;
  deleted_by: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

type StateRow = {
  room_id: string;
  user_id: string;
  unread_count: number;
  last_read_at: string | null;
  notification_level: RoomNotificationLevel;
  hidden: boolean;
  new_badge: boolean;
};

type RequestRow = {
  id: string;
  group_id: string;
  requester_id: string;
  emoji: string;
  name: string;
  section: RoomSection;
  purpose: string | null;
  status: RoomRequestStatus;
  decline_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_room_id: string | null;
  created_at: string;
  updated_at: string;
};

type PresenceRow = {
  room_id: string;
  user_id: string;
  mic_on: boolean;
  camera_on: boolean;
  screen_sharing: boolean;
  joined_at: string;
};

type ProfileLite = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

function displayName(profile: ProfileLite | null | undefined): string {
  return profile?.display_name?.trim() || profile?.username || "Member";
}

export function isGroupAdminRole(role: string | null | undefined): boolean {
  return role === "leader" || role === "admin";
}

export function canGroupMemberSeeRoom(
  row: Pick<RoomRow, "visibility" | "created_by" | "allowed_member_ids" | "status">,
  userId: string,
  isAdmin: boolean,
): boolean {
  if (row.visibility === "public") return true;
  return isAdmin || row.created_by === userId || (row.allowed_member_ids ?? []).includes(userId);
}

/**
 * Verify the viewer belongs to the parent conversation/group and resolve their
 * role and the parent's metadata. Returns null for non-members/non-direct chats.
 */
async function getRoomParentAccessUncached(
  parentType: RoomParentType,
  parentId: string,
  viewerId: string,
): Promise<RoomParentAccess | null> {
  if (!parentId || !viewerId) return null;
  const admin = supabaseAdmin();

  if (parentType === "conversation") {
    const { data: conv } = await admin
      .from("conversations")
      .select("id, kind, direct_a, direct_b")
      .eq("id", parentId)
      .maybeSingle();
    if (!conv || conv.kind !== "direct") return null;
    if (conv.direct_a !== viewerId && conv.direct_b !== viewerId) return null;
    const peerId = conv.direct_a === viewerId ? conv.direct_b : conv.direct_a;
    const { data: peerRows } = await admin
      .from("profiles")
      .select("id, display_name, username, avatar_url")
      .in("id", [viewerId, peerId].filter(Boolean));
    const profiles = (peerRows ?? []) as ProfileLite[];
    const peer = profiles.find((p) => p.id === peerId) ?? null;
    return {
      parentType,
      parentId,
      conversationId: conv.id as string,
      parentName: displayName(peer),
      parentHandle: peer?.username ? `@${peer.username}` : "Direct message",
      parentAvatarPath: peer?.avatar_url ?? null,
      viewerId,
      viewerRole: "peer",
      canManage: true,
      isGroupCreator: false,
      isMember: true,
      isGroup: false,
      groupSlug: null,
      groupLeaderId: null,
      directA: conv.direct_a as string | null,
      directB: conv.direct_b as string | null,
      peerId,
    };
  }

  const [{ data: group }, { data: membership }] = await Promise.all([
    admin
      .from("groups")
      .select("id, name, slug, leader_id")
      .eq("id", parentId)
      .maybeSingle(),
    admin
      .from("group_members")
      .select("user_id, role")
      .eq("group_id", parentId)
      .eq("user_id", viewerId)
      .maybeSingle(),
  ]);
  if (!group || !membership) return null;
  const { data: conv } = await admin
    .from("conversations")
    .select("id")
    .eq("group_id", parentId)
    .maybeSingle();
  if (!conv) return null;
  const role = String(membership.role || "member");
  const isGroupCreator = group.leader_id === viewerId;
  const isAdmin = isGroupAdminRole(role);
  const viewerRole: RoomViewerRole = isGroupCreator
    ? "creator"
    : role === "admin"
      ? "admin"
      : "member";
  return {
    parentType,
    parentId,
    conversationId: conv.id as string,
    parentName: group.name as string,
    parentHandle: "",
    parentAvatarPath: null,
    viewerId,
    viewerRole,
    canManage: isAdmin,
    isGroupCreator,
    isMember: true,
    isGroup: true,
    groupSlug: (group.slug as string | null) ?? null,
    groupLeaderId: (group.leader_id as string | null) ?? null,
    directA: null,
    directB: null,
    peerId: null,
  };
}

/** Request-scoped memoized parent access lookup. */
export const getRoomParentAccess = cache(getRoomParentAccessUncached);

/** Parent lookup from a room's own ids (used by voice token and room actions). */
export async function getParentAccessByRoom(
  roomId: string,
  viewerId: string,
): Promise<{ access: RoomParentAccess; room: RoomRow } | null> {
  const admin = supabaseAdmin();
  const { data: room } = await admin
    .from("chat_rooms")
    .select("*")
    .eq("id", roomId)
    .maybeSingle();
  if (!room) return null;
  const row = room as RoomRow;
  const access = await getRoomParentAccess(row.parent_type, row.parent_id, viewerId);
  if (!access) return null;
  return { access, room: row };
}

export function roomVisibleToAccess(
  room: Pick<RoomRow, "status" | "visibility" | "created_by" | "allowed_member_ids">,
  access: Pick<RoomParentAccess, "isGroup" | "viewerId" | "viewerRole" | "canManage">,
): boolean {
  if (room.status === "deleted") {
    if (access.isGroup) {
      return access.canManage || room.created_by === access.viewerId;
    }
    return true;
  }
  if (!access.isGroup) return true;
  return canGroupMemberSeeRoom(room, access.viewerId, access.canManage);
}

/** True if the viewer can see the room in the panel (not deleted/hidden). */
export function roomIsOpenable(
  room: Pick<RoomRow, "status" | "visibility" | "created_by" | "allowed_member_ids">,
  access: Pick<RoomParentAccess, "isGroup" | "viewerId" | "viewerRole" | "canManage">,
): boolean {
  return room.status !== "deleted" && roomVisibleToAccess(room, access);
}

/**
 * Resolve the next openable room for a parent: requested -> last opened ->
 * Main. Inaccessible/deleted/private rooms always fall back to Main.
 */
export function resolveRoomId(
  allRooms: RoomRow[],
  access: RoomParentAccess,
  stateByRoom: Map<string, StateRow>,
  opts: { requestedRoomId?: string | null; lastOpenedRoomId?: string | null; ignoreHidden?: boolean } = {},
): { activeRoomId: string; mainRoomId: string } {
  const openable = allRooms.filter((room) => roomIsOpenable(room, access));
  const main = openable.find((room) => room.is_main) ?? allRooms.find((room) => room.is_main);
  const mainRoomId = main?.id ?? "";
  const usable = (id: string | null | undefined): boolean => {
    if (!id) return false;
    const room = openable.find((entry) => entry.id === id);
    if (!room) return false;
    if (!opts.ignoreHidden && stateByRoom.get(id)?.hidden) return false;
    return true;
  };
  if (usable(opts.requestedRoomId)) return { activeRoomId: opts.requestedRoomId as string, mainRoomId };
  if (usable(opts.lastOpenedRoomId)) return { activeRoomId: opts.lastOpenedRoomId as string, mainRoomId };
  return { activeRoomId: mainRoomId, mainRoomId };
}

export type LoadedRooms = {
  bundle: RoomsBundle;
  access: RoomParentAccess;
  activeRoomRow: RoomRow | null;
  mainRoomRow: RoomRow | null;
  stateByRoom: Map<string, StateRow>;
  allRooms: RoomRow[];
};

/**
 * Load the complete Rooms panel state for one parent conversation/group.
 * Runs server-side with service role after verifying parent membership.
 */
export async function loadRoomsBundle(
  parentType: RoomParentType,
  parentId: string,
  viewerId: string,
  requestedRoomId?: string | null,
): Promise<LoadedRooms | null> {
  const access = await getRoomParentAccess(parentType, parentId, viewerId);
  if (!access) return null;
  const admin = supabaseAdmin();

  // Ensure Main exists for conversations created before the migration.
  if (parentType === "conversation") {
    await admin.rpc("ensure_main_chat_room", { p_conversation: access.conversationId });
  }

  const [roomsRes, statesRes, parentStateRes, viewerRes] = await Promise.all([
    admin
      .from("chat_rooms")
      .select("*")
      .eq("parent_type", parentType)
      .eq("parent_id", parentId)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }),
    admin
      .from("chat_room_state")
      .select("room_id, user_id, unread_count, last_read_at, notification_level, hidden, new_badge")
      .eq("user_id", viewerId),
    admin
      .from("chat_room_parent_state")
      .select("last_room_id")
      .eq("parent_type", parentType)
      .eq("parent_id", parentId)
      .eq("user_id", viewerId)
      .maybeSingle(),
    admin.from("profiles").select("id, display_name, username, avatar_url").eq("id", viewerId).maybeSingle(),
  ]);

  const allRooms = ((roomsRes.data ?? []) as RoomRow[]).filter(
    (room) => room.parent_type === parentType && room.parent_id === parentId,
  );
  const stateByRoom = new Map<string, StateRow>();
  for (const row of (statesRes.data ?? []) as StateRow[]) stateByRoom.set(row.room_id, row);

  const lastOpenedRoomId = (parentStateRes.data?.last_room_id as string | null) ?? null;

  const visibleActive = allRooms.filter(
    (room) =>
      room.status !== "deleted" &&
      roomIsOpenable(room, access) &&
      !stateByRoom.get(room.id)?.hidden,
  );
  const hiddenRoomsRaw = allRooms.filter(
    (room) =>
      room.status !== "deleted" &&
      roomIsOpenable(room, access) &&
      Boolean(stateByRoom.get(room.id)?.hidden),
  );
  const recentlyDeletedRaw = allRooms
    .filter((room) => {
      if (room.status !== "deleted" || !room.deleted_at) return false;
      const age = Date.now() - Date.parse(room.deleted_at);
      if (age > CHAT_ROOM_RESTORE_WINDOW_DAYS * 86_400_000) return false;
      if (access.isGroup) {
        return access.canManage || room.created_by === viewerId;
      }
      return room.created_by === viewerId || Boolean(access.canManage);
    })
    .sort((a, b) => Date.parse(b.deleted_at ?? "") - Date.parse(a.deleted_at ?? ""))
    .slice(0, 6);

  const resolved = resolveRoomId(allRooms, access, stateByRoom, {
    requestedRoomId,
    lastOpenedRoomId,
  });
  const activeRoomRow =
    allRooms.find((room) => room.id === resolved.activeRoomId) ??
    allRooms.find((room) => room.is_main) ??
    null;
  const mainRoomRow = allRooms.find((room) => room.is_main) ?? null;
  const activeRoomId = activeRoomRow?.id ?? resolved.activeRoomId;

  // Group members + viewer/creator/paused-by profiles.
  const memberIds = new Set<string>([viewerId]);
  if (access.peerId) memberIds.add(access.peerId);
  for (const room of allRooms) {
    memberIds.add(room.created_by);
    if (room.paused_by) memberIds.add(room.paused_by);
    if (room.deleted_by) memberIds.add(room.deleted_by);
  }

  const memberOptions: ChatRoomMemberOption[] = [];
  let memberRows: { user_id: string; role: string }[] = [];
  if (access.isGroup) {
    const { data } = await admin
      .from("group_members")
      .select("user_id, role")
      .eq("group_id", parentId);
    memberRows = (data ?? []) as { user_id: string; role: string }[];
    for (const row of memberRows) memberIds.add(row.user_id);
  }

  const profileIds = Array.from(memberIds).filter(Boolean);
  const { data: profileRows } = profileIds.length
    ? await admin
        .from("profiles")
        .select("id, display_name, username, avatar_url")
        .in("id", profileIds)
    : { data: [] as ProfileLite[] };
  const profiles = (profileRows ?? []) as ProfileLite[];
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const avatarPaths = profiles.map((p) => p.avatar_url).filter((p): p is string => !!p);
  const avatarUrls = avatarPaths.length ? await cachedSignedUrls("avatars", avatarPaths) : {};
  const avatarFor = (path: string | null | undefined): string | null =>
    path ? avatarUrls[path] ?? null : null;

  if (access.isGroup) {
    for (const row of memberRows) {
      const profile = profileMap.get(row.user_id);
      if (!profile) continue;
      memberOptions.push({
        id: profile.id,
        name: displayName(profile),
        handle: profile.username ? `@${profile.username}` : "Member",
        avatarUrl: avatarFor(profile.avatar_url),
        role: row.role,
      });
    }
    memberOptions.sort((a, b) => {
      if (a.role === "leader" && b.role !== "leader") return -1;
      if (b.role === "leader" && a.role !== "leader") return 1;
      if (a.role === "admin" && b.role !== "admin") return -1;
      if (b.role === "admin" && a.role !== "admin") return 1;
      return a.name.localeCompare(b.name);
    });
  }

  // Voice presence rows for visible rooms.
  const visibleIds = [...visibleActive.map((r) => r.id), ...recentlyDeletedRaw.map((r) => r.id)];
  const presenceByRoom = new Map<string, RoomVoiceParticipant[]>();
  if (visibleIds.length) {
    const { data: presenceRows } = await admin
      .from("chat_room_voice_presence")
      .select("room_id, user_id, mic_on, camera_on, screen_sharing, joined_at")
      .in("room_id", visibleIds);
    const presenceUserIds = new Set<string>();
    for (const row of (presenceRows ?? []) as PresenceRow[]) presenceUserIds.add(row.user_id);
    const missingIds = Array.from(presenceUserIds).filter((id) => !profileMap.has(id));
    if (missingIds.length) {
      const { data: extraProfiles } = await admin
        .from("profiles")
        .select("id, display_name, username, avatar_url")
        .in("id", missingIds);
      const extra = (extraProfiles ?? []) as ProfileLite[];
      const extraAvatars = extra.map((p) => p.avatar_url).filter((p): p is string => !!p);
      const extraUrls = extraAvatars.length ? await cachedSignedUrls("avatars", extraAvatars) : {};
      for (const profile of extra) {
        profileMap.set(profile.id, profile);
        if (profile.avatar_url && extraUrls[profile.avatar_url]) {
          avatarUrls[profile.avatar_url] = extraUrls[profile.avatar_url];
        }
      }
    }
    for (const row of (presenceRows ?? []) as PresenceRow[]) {
      const list = presenceByRoom.get(row.room_id) ?? [];
      list.push({
        userId: row.user_id,
        name: displayName(profileMap.get(row.user_id)),
        avatarUrl: avatarFor(profileMap.get(row.user_id)?.avatar_url),
        micOn: row.mic_on,
        cameraOn: row.camera_on,
        screenSharing: row.screen_sharing,
        joinedAt: row.joined_at,
      });
      presenceByRoom.set(row.room_id, list);
    }
    for (const list of presenceByRoom.values()) list.sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
  }

  // Recent messages for room last activity, previews + counts.
  const recentRooms = visibleActive.map((r) => r.id);
  const activity = new Map<
    string,
    {
      lastAt: string;
      count: number;
      body: string | null;
      senderId: string | null;
      hasAttachment: boolean;
    }
  >();
  if (recentRooms.length) {
    const { data: msgRows } = await admin
      .from("messages")
      .select("room_id, created_at, body, sender_id, attachment_path, kind")
      .in("room_id", recentRooms)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1500);
    for (const row of (msgRows ?? []) as {
      room_id: string;
      created_at: string;
      body: string | null;
      sender_id: string | null;
      attachment_path: string | null;
      kind: string | null;
    }[]) {
      const current = activity.get(row.room_id);
      if (!current) {
        activity.set(row.room_id, {
          lastAt: row.created_at,
          count: 1,
          body: row.body ?? "",
          senderId: row.sender_id,
          hasAttachment: Boolean(row.attachment_path),
        });
      } else {
        current.count += 1;
        if (row.created_at > current.lastAt) current.lastAt = row.created_at;
      }
    }
  }

  const toChatRoom = (row: RoomRow): ChatRoom => {
    const state = stateByRoom.get(row.id);
    const creatorRole: ChatRoom["createdByRole"] =
      access.isGroup && row.created_by === access.groupLeaderId ? "creator" : "member";
    return {
      id: row.id,
      parentType: row.parent_type,
      parentId: row.parent_id,
      section: row.section,
      emoji: row.emoji,
      name: row.name,
      purpose: row.purpose,
      position: row.position,
      createdBy: row.created_by,
      createdByName: displayName(profileMap.get(row.created_by)),
      status: row.status,
      isMain: row.is_main,
      visibility: row.visibility,
      allowedMemberIds: row.allowed_member_ids ?? [],
      pausedBy: row.paused_by,
      pausedByName: row.paused_by ? displayName(profileMap.get(row.paused_by)) : null,
      pausedAt: row.paused_at,
      createdByRole: creatorRole,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastMessageAt: activity.get(row.id)?.lastAt ?? null,
      lastMessageBody: activity.get(row.id)?.body ?? null,
      lastMessageSenderId: activity.get(row.id)?.senderId ?? null,
      lastMessageSenderName: activity.get(row.id)?.senderId
        ? displayName(profileMap.get(activity.get(row.id)!.senderId as string))
        : null,
      lastMessageHasAttachment: activity.get(row.id)?.hasAttachment ?? false,
      messageCount: activity.get(row.id)?.count ?? 0,
      unreadCount: state?.unread_count ?? 0,
      lastReadAt: state?.last_read_at ?? null,
      notificationLevel: state?.notification_level ?? "all",
      hidden: state?.hidden ?? false,
      newBadge: state?.new_badge ?? false,
      liveParticipants: presenceByRoom.get(row.id) ?? [],
    };
  };

  const sortRooms = (rows: RoomRow[]) =>
    rows
      .map(toChatRoom)
      .sort((a, b) => {
        if (a.isMain !== b.isMain) return a.isMain ? -1 : 1;
        if (a.section !== b.section) return a.section === "text" ? -1 : 1;
        return a.position - b.position || a.createdAt.localeCompare(b.createdAt);
      });

  const rooms = sortRooms(visibleActive);
  const hiddenRooms = sortRooms(hiddenRoomsRaw);
  const recentlyDeleted = recentlyDeletedRaw.map(toChatRoom);

  // Requests (group only): pending queue for admins; own requests for everyone.
  let requests: ChatRoomRequest[] = [];
  let pendingRequest: ChatRoomRequest | null = null;
  let requestHistory: ChatRoomRequest[] = [];
  if (access.isGroup) {
    const { data: reqRows } = await admin
      .from("chat_room_requests")
      .select("*")
      .eq("group_id", parentId)
      .order("created_at", { ascending: false })
      .limit(80);
    const raw = (reqRows ?? []) as RequestRow[];
    const reqProfiles = raw.map((r) => r.requester_id).concat(raw.map((r) => r.reviewed_by ?? "").filter(Boolean));
    const missing = Array.from(new Set(reqProfiles)).filter((id) => !profileMap.has(id));
    if (missing.length) {
      const { data } = await admin
        .from("profiles")
        .select("id, display_name, username, avatar_url")
        .in("id", missing);
      for (const p of (data ?? []) as ProfileLite[]) {
        profileMap.set(p.id, p);
        if (p.avatar_url && !avatarUrls[p.avatar_url]) {
          avatarUrls[p.avatar_url] = avatarFor(p.avatar_url) ?? p.avatar_url;
        }
      }
    }
    const mapped = raw.map((row): ChatRoomRequest => {
      const requester = profileMap.get(row.requester_id);
      const reviewer = row.reviewed_by ? profileMap.get(row.reviewed_by) : null;
      return {
        id: row.id,
        groupId: row.group_id,
        requesterId: row.requester_id,
        requesterName: displayName(requester),
        requesterHandle: requester?.username ? `@${requester.username}` : "Member",
        requesterAvatarUrl: avatarFor(requester?.avatar_url),
        emoji: row.emoji,
        name: row.name,
        section: row.section,
        purpose: row.purpose,
        status: row.status,
        declineReason: row.decline_reason,
        reviewedBy: row.reviewed_by,
        reviewedByName: reviewer ? displayName(reviewer) : null,
        reviewedAt: row.reviewed_at,
        createdRoomId: row.created_room_id,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });
    const own = mapped.filter((r) => r.requesterId === viewerId);
    pendingRequest = own.find((r) => r.status === "pending") ?? null;
    requestHistory = own.slice(0, 8);
    requests = access.canManage ? mapped.filter((r) => r.status === "pending") : [];
  }

  // Empty room education + discovery nudge stats come from Main.
  let mainStats: ChatMainStats = { messageCount: 0, mediaCount: 0, linkCount: 0, lastMessageAt: null };
  if (mainRoomRow) {
    const base = admin
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("room_id", mainRoomRow.id)
      .is("deleted_at", null);
    const media = admin
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("room_id", mainRoomRow.id)
      .is("deleted_at", null)
      .not("attachment_path", "is", null);
    const links = admin
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("room_id", mainRoomRow.id)
      .is("deleted_at", null)
      .ilike("body", "%http%");
    const [baseRes, mediaRes, linksRes] = await Promise.all([base, media, links]);
    mainStats = {
      messageCount: baseRes.count ?? 0,
      mediaCount: mediaRes.count ?? 0,
      linkCount: linksRes.count ?? 0,
      lastMessageAt: activity.get(mainRoomRow.id)?.lastAt ?? null,
    };
  }

  const viewerProfile = viewerRes.data as ProfileLite | null;
  const bundle: RoomsBundle = {
    parentType,
    parentId,
    conversationId: access.conversationId,
    parentName: access.parentName,
    parentHandle: access.parentHandle,
    parentAvatarUrl: avatarFor(access.parentAvatarPath),
    viewerId,
    viewerName: displayName(viewerProfile),
    viewerRole: access.viewerRole,
    canManage: access.canManage,
    isGroupCreator: access.isGroupCreator,
    canRequest: access.isGroup && !access.canManage,
    isGroup: access.isGroup,
    rooms,
    hiddenRooms,
    recentlyDeleted,
    activeRoomId,
    lastOpenedRoomId,
    requests,
    pendingRequest,
    requestHistory,
    members: memberOptions,
    mainStats,
    limit: CHAT_ROOM_LIMIT,
  };

  return { bundle, access, activeRoomRow, mainRoomRow, stateByRoom, allRooms };
}

/** Room ids visible/openable to the viewer for a parent, used by search. */
export async function visibleRoomIdsForViewer(
  parentType: RoomParentType,
  parentId: string,
  viewerId: string,
): Promise<{
  access: RoomParentAccess;
  rooms: { id: string; emoji: string; name: string; isMain: boolean; section: RoomSection; status: RoomStatus }[];
  hiddenIds: string[];
}> {
  const access = await getRoomParentAccess(parentType, parentId, viewerId);
  if (!access) throw new Error("Chat not found.");
  const admin = supabaseAdmin();
  const [{ data: roomRows }, { data: stateRows }] = await Promise.all([
    admin
      .from("chat_rooms")
      .select("id, parent_type, parent_id, section, emoji, name, status, is_main, visibility, allowed_member_ids, created_by")
      .eq("parent_type", parentType)
      .eq("parent_id", parentId),
    admin.from("chat_room_state").select("room_id, hidden").eq("user_id", viewerId),
  ]);
  const hidden = new Set(
    ((stateRows ?? []) as { room_id: string; hidden: boolean }[])
      .filter((row) => row.hidden)
      .map((row) => row.room_id),
  );
  const rooms = ((roomRows ?? []) as unknown as RoomRow[])
    .filter((row) => roomIsOpenable(row, access))
    .map((row) => ({
      id: row.id,
      emoji: row.emoji,
      name: row.name,
      isMain: row.is_main,
      section: row.section,
      status: row.status,
    }));
  rooms.sort((a, b) => {
    if (a.isMain !== b.isMain) return a.isMain ? -1 : 1;
    if (a.section !== b.section) return a.section === "text" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return { access, rooms, hiddenIds: Array.from(hidden) };
}
