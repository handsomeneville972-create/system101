"use server";

import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { getViewerEntitlements, roomsLimit } from "@/lib/entitlements";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  CHAT_ROOM_LIMIT,
  CHAT_ROOM_NAME_MAX,
  CHAT_ROOM_PURPOSE_MAX,
  CHAT_ROOM_RESTORE_WINDOW_DAYS,
  isValidRoomEmoji,
  isValidRoomName,
  normalizeRoomName,
  normalizeRoomPurpose,
  roomKeyForDuplicate,
  type RoomNotificationLevel,
  type RoomParentType,
  type RoomSection,
  type RoomStatus,
  type RoomsBundle,
} from "@/lib/chat-rooms";
import {
  getParentAccessByRoom,
  getRoomParentAccess,
  loadRoomsBundle,
  roomIsOpenable,
  roomVisibleToAccess,
  type RoomParentAccess,
} from "@/lib/data/chat-rooms";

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

type Fail = { ok: false; error: string };
type BundleOk = { ok: true; bundle: RoomsBundle; roomId?: string };

function fail(error: string): Fail {
  return { ok: false, error };
}

function isUuid(value: unknown): value is string {
  if (typeof value !== "string" || value.length !== 36) return false;
  const groups = value.split("-");
  if (groups.length !== 5) return false;
  const lens = [8, 4, 4, 4, 12];
  for (let g = 0; g < groups.length; g += 1) {
    if (groups[g].length !== lens[g]) return false;
    for (let i = 0; i < groups[g].length; i += 1) {
      const code = groups[g].charCodeAt(i);
      const digit = code >= 48 && code <= 57;
      const lower = code >= 97 && code <= 102;
      const upper = code >= 65 && code <= 70;
      if (!digit && !lower && !upper) return false;
    }
  }
  return true;
}

async function viewer() {
  const user = await getUser();
  if (!user) return null;
  return user;
}

async function viewerName(userId: string): Promise<string> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("profiles")
    .select("display_name, username")
    .eq("id", userId)
    .maybeSingle();
  return data?.display_name?.trim() || data?.username || "Member";
}

async function parentMemberIds(access: RoomParentAccess): Promise<string[]> {
  if (!access.isGroup) {
    return [access.directA, access.directB].filter((id): id is string => !!id);
  }
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("group_members")
    .select("user_id")
    .eq("group_id", access.parentId);
  return (data ?? []).map((row) => row.user_id as string);
}

async function adminRecipientIds(access: RoomParentAccess): Promise<string[]> {
  if (!access.isGroup) return [];
  const admin = supabaseAdmin();
  const ids = new Set<string>();
  if (access.groupLeaderId) ids.add(access.groupLeaderId);
  const { data } = await admin
    .from("group_members")
    .select("user_id, role")
    .eq("group_id", access.parentId);
  for (const row of data ?? []) {
    if (row.role === "leader" || row.role === "admin") ids.add(row.user_id as string);
  }
  return Array.from(ids);
}

async function loadBundle(parentType: RoomParentType, parentId: string, viewerId: string, requestedRoomId?: string | null) {
  return loadRoomsBundle(parentType, parentId, viewerId, requestedRoomId);
}

async function notify(input: {
  recipientId: string;
  actorId: string;
  kind: string;
  groupId?: string | null;
  entityId?: string | null;
  href: string;
  title: string;
  body?: string | null;
  dedupeKey?: string | null;
}) {
  const admin = supabaseAdmin();
  const row = {
    recipient_id: input.recipientId,
    actor_id: input.actorId,
    kind: input.kind,
    group_id: input.groupId ?? null,
    entity_type: input.groupId ? "group" : "conversation",
    entity_id: input.entityId ?? null,
    href: input.href,
    title: input.title,
    body: input.body ?? null,
    dedupe_key: input.dedupeKey ?? null,
  };
  const { error } = await admin.from("notifications").insert(row);
  if (error && !/duplicate key|unique/i.test(error.message)) {
    console.error("chat room notification", error.message);
  }
}

async function postMainSystemMessage(input: {
  access: RoomParentAccess;
  mainRoomId: string | null;
  senderId: string;
  body: string;
  meta: Record<string, unknown>;
}) {
  if (!input.mainRoomId) return;
  const admin = supabaseAdmin();
  const { error } = await admin.from("messages").insert({
    conversation_id: input.access.conversationId,
    room_id: input.mainRoomId,
    sender_id: input.senderId,
    body: input.body,
    kind: "system",
    meta: input.meta,
  });
  if (error) console.error("chat room system message", error.message);
}

async function mainRoomFor(access: RoomParentAccess): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!access.isGroup) {
    await admin.rpc("ensure_main_chat_room", { p_conversation: access.conversationId });
  }
  const { data } = await admin
    .from("chat_rooms")
    .select("id")
    .eq("parent_type", access.parentType)
    .eq("parent_id", access.parentId)
    .eq("is_main", true)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

function validateDraft(input: {
  emoji: string;
  name: string;
  section: string;
  purpose?: string | null;
}): { ok: true; emoji: string; name: string; section: RoomSection; purpose: string | null } | Fail {
  const emoji = typeof input.emoji === "string" ? input.emoji.trim() : "";
  const name = normalizeRoomName(typeof input.name === "string" ? input.name : "");
  const purpose = normalizeRoomPurpose(typeof input.purpose === "string" ? input.purpose : "");
  if (input.section !== "text" && input.section !== "voice") return fail("Choose Text or Voice.");
  if (!emoji) return fail("Choose an emoji for this room.");
  if (!isValidRoomEmoji(emoji)) return fail("Use an emoji only, not letters or numbers.");
  if (!name) return fail("Give this room a name.");
  if (!isValidRoomName(name)) return fail(`Room names must be 1 to ${CHAT_ROOM_NAME_MAX} characters.`);
  if (purpose && purpose.length > CHAT_ROOM_PURPOSE_MAX) {
    return fail(`Purpose must be ${CHAT_ROOM_PURPOSE_MAX} characters or fewer.`);
  }
  return { ok: true, emoji, name, section: input.section, purpose };
}

async function duplicateRoom(
  access: RoomParentAccess,
  emoji: string,
  name: string,
  excludeRoomId?: string,
): Promise<RoomRow | null> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("chat_rooms")
    .select("*")
    .eq("parent_type", access.parentType)
    .eq("parent_id", access.parentId)
    .neq("status", "deleted");
  const key = roomKeyForDuplicate(emoji, name);
  const rows = (data ?? []) as RoomRow[];
  return (
    rows.find(
      (row) =>
        row.id !== excludeRoomId &&
        roomKeyForDuplicate(row.emoji, row.name) === key &&
        (access.isGroup ? roomVisibleToAccess(row, access) : true),
    ) ?? null
  );
}

async function countLiveRooms(access: RoomParentAccess): Promise<number> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("chat_rooms")
    .select("id, status, visibility, created_by, allowed_member_ids, parent_type, parent_id, section, emoji, name, purpose, position, is_main, paused_by, paused_at, deleted_by, deleted_at, created_at, updated_at")
    .eq("parent_type", access.parentType)
    .eq("parent_id", access.parentId)
    .neq("status", "deleted");
  return ((data ?? []) as unknown as RoomRow[]).filter((room) => roomVisibleToAccess(room, access)).length;
}

async function seedRoomStates(
  access: RoomParentAccess,
  room: RoomRow,
  creatorId: string,
) {
  const admin = supabaseAdmin();
  const members = await parentMemberIds(access);
  const rows: Record<string, unknown>[] = members
    .filter((uid) => {
      if (room.visibility === "public") return true;
      return uid === creatorId || room.created_by === uid || room.allowed_member_ids?.includes(uid) || access.canManage;
    })
    .filter((uid) => uid !== creatorId)
    .map((uid) => ({
      room_id: room.id,
      user_id: uid,
      unread_count: 0,
      notification_level: "all",
      hidden: false,
      new_badge: true,
    }));
  rows.push({
    room_id: room.id,
    user_id: creatorId,
    unread_count: 0,
    last_read_at: new Date().toISOString(),
    notification_level: "all",
    hidden: false,
    new_badge: false,
  });
  const { error } = await admin
    .from("chat_room_state")
    .upsert(rows, { onConflict: "room_id,user_id", ignoreDuplicates: true });
  if (error) console.error("seed chat room states", error.message);
}

async function insertRoom(input: {
  access: RoomParentAccess;
  actorId: string;
  createdBy: string;
  emoji: string;
  name: string;
  section: RoomSection;
  purpose: string | null;
  visibility: "public" | "private";
  allowedMemberIds: string[];
  systemBody: string;
  systemMeta: Record<string, unknown>;
}): Promise<{ ok: true; room: RoomRow } | Fail> {
  const admin = supabaseAdmin();
  const entitlements = await getViewerEntitlements(input.actorId);
  const limit = roomsLimit(entitlements);
  const liveCount = await countLiveRooms(input.access);
  if (liveCount >= limit) {
    return fail(`Room limit reached (${limit}) for your ${entitlements.plan.name} plan. Delete a room or upgrade for more.`);
  }
  const dup = await duplicateRoom(input.access, input.emoji, input.name);
  if (dup) {
    return fail(`A room named ${dup.emoji} ${dup.name} already exists here.`);
  }
  const { data: sectionRows } = await admin
    .from("chat_rooms")
    .select("position")
    .eq("parent_type", input.access.parentType)
    .eq("parent_id", input.access.parentId)
    .eq("section", input.section)
    .neq("status", "deleted")
    .order("position", { ascending: false })
    .limit(1);
  const nextPosition = ((sectionRows?.[0]?.position as number | undefined) ?? -1) + 1;
  const visibility = input.access.isGroup ? input.visibility : "public";
  const allowed = visibility === "private" ? Array.from(new Set(input.allowedMemberIds)) : [];

  const { data, error } = await admin
    .from("chat_rooms")
    .insert({
      parent_type: input.access.parentType,
      parent_id: input.access.parentId,
      section: input.section,
      emoji: input.emoji,
      name: input.name,
      purpose: input.purpose,
      position: nextPosition,
      created_by: input.createdBy,
      status: "active",
      is_main: false,
      visibility,
      allowed_member_ids: allowed,
    })
    .select("*")
    .single();
  if (error || !data) {
    if (/duplicate key|unique/i.test(error?.message ?? "")) {
      return fail(`A room named ${input.emoji} ${input.name} already exists here.`);
    }
    console.error("create chat room", error?.message);
    return fail("Could not create this room. Try again.");
  }
  const room = data as RoomRow;
  await seedRoomStates(input.access, room, input.actorId);

  // Open the new room for the creator/requester when it is their own action.
  if (input.createdBy === input.actorId) {
    await admin
      .from("chat_room_parent_state")
      .upsert(
        {
          parent_type: input.access.parentType,
          parent_id: input.access.parentId,
          user_id: input.actorId,
          last_room_id: room.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "parent_type,parent_id,user_id" },
      );
  }

  const mainId = await mainRoomFor(input.access);
  await postMainSystemMessage({
    access: input.access,
    mainRoomId: mainId,
    senderId: input.createdBy,
    body: input.systemBody,
    meta: {
      ...input.systemMeta,
      event: "room_created",
      roomId: room.id,
      roomEmoji: room.emoji,
      roomName: room.name,
      roomSection: room.section,
    },
  });
  return { ok: true, room };
}

async function bundleResult(
  access: RoomParentAccess,
  viewerId: string,
  requestedRoomId?: string | null,
): Promise<BundleOk | Fail> {
  const loaded = await loadBundle(access.parentType, access.parentId, viewerId, requestedRoomId);
  if (!loaded) return fail("Chat not found.");
  return { ok: true, bundle: loaded.bundle, roomId: loaded.bundle.activeRoomId };
}

/* -------------------------------------------------------------------------- */
/* Queries                                                                     */
/* -------------------------------------------------------------------------- */

export async function loadRoomsAction(
  parentType: RoomParentType,
  parentId: string,
  requestedRoomId?: string | null,
): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (parentType !== "group" && parentType !== "conversation") return fail("Chat not found.");
  if (!isUuid(parentId)) return fail("Chat not found.");
  const result = await bundleResultAccess(parentType, parentId, user.id, requestedRoomId);
  return result;
}

async function bundleResultAccess(
  parentType: RoomParentType,
  parentId: string,
  viewerId: string,
  requestedRoomId?: string | null,
): Promise<BundleOk | Fail> {
  const loaded = await loadBundle(parentType, parentId, viewerId, requestedRoomId);
  if (!loaded) return fail("Chat not found.");
  return { ok: true, bundle: loaded.bundle, roomId: loaded.bundle.activeRoomId };
}

export type SelectRoomResult = BundleOk | Fail;

/** Open a room: marks it read, clears its New badge and remembers it per parent. */
export async function selectChatRoomAction(input: {
  parentType: RoomParentType;
  parentId: string;
  roomId: string;
}): Promise<SelectRoomResult> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.parentId) || !isUuid(input.roomId)) return fail("Room not found.");
  const access = await getRoomParentAccess(input.parentType, input.parentId, user.id);
  if (!access) return fail("Chat not found.");
  const admin = supabaseAdmin();
  const { data: roomData } = await admin
    .from("chat_rooms")
    .select("*")
    .eq("id", input.roomId)
    .maybeSingle();
  const room = roomData as RoomRow | null;
  if (!room || !roomIsOpenable(room, access)) {
    const fallback = await loadBundle(input.parentType, input.parentId, user.id, null);
    if (!fallback) return fail("Room not found.");
    return { ok: true, bundle: fallback.bundle, roomId: fallback.bundle.activeRoomId };
  }
  const now = new Date().toISOString();
  await admin.from("chat_room_state").upsert(
    {
      room_id: room.id,
      user_id: user.id,
      unread_count: 0,
      last_read_at: now,
      new_badge: false,
      updated_at: now,
    },
    { onConflict: "room_id,user_id" },
  );
  await admin.from("chat_room_parent_state").upsert(
    {
      parent_type: room.parent_type,
      parent_id: room.parent_id,
      user_id: user.id,
      last_room_id: room.id,
      updated_at: now,
    },
    { onConflict: "parent_type,parent_id,user_id" },
  );
  const loaded = await loadBundle(input.parentType, input.parentId, user.id, room.id);
  if (!loaded) return fail("Chat not found.");
  return { ok: true, bundle: loaded.bundle, roomId: room.id };
}

/* -------------------------------------------------------------------------- */
/* Creation + starter set + requests                                           */
/* -------------------------------------------------------------------------- */

export type CreateRoomInput = {
  parentType: RoomParentType;
  parentId: string;
  section: RoomSection;
  emoji: string;
  name: string;
  purpose?: string | null;
  visibility?: "public" | "private";
  allowedMemberIds?: string[];
};

export async function createChatRoomAction(input: CreateRoomInput): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.parentId)) return fail("Chat not found.");
  if (input.section !== "text" && input.section !== "voice") return fail("Choose Text or Voice.");
  const access = await getRoomParentAccess(input.parentType, input.parentId, user.id);
  if (!access) return fail("Chat not found.");
  if (access.isGroup && !access.canManage) {
    return fail("Only the group creator and admins can create rooms. Send a room request instead.");
  }
  const limited = await actionRateLimit("chatRooms.create", user.id, { limit: 30, windowMs: 60_000 });
  if (limited) return fail(limited);
  const checked = validateDraft(input);
  if (!checked.ok) return checked;

  const visibility: "public" | "private" = input.visibility === "private" && access.isGroup ? "private" : "public";
  let allowed: string[] = [];
  if (visibility === "private") {
    const members = new Set(await parentMemberIds(access));
    allowed = (input.allowedMemberIds ?? []).filter((id) => isUuid(id) && members.has(id));
  }
  const actorName = await viewerName(user.id);
  const created = await insertRoom({
    access,
    actorId: user.id,
    createdBy: user.id,
    emoji: checked.emoji,
    name: checked.name,
    section: checked.section,
    purpose: checked.purpose,
    visibility,
    allowedMemberIds: allowed,
    systemBody: `${actorName} created ${checked.emoji} ${checked.name}`,
    systemMeta: { actorId: user.id, actorName, approvedBy: null },
  });
  if (!created.ok) return created;
  const result = await bundleResult(access, user.id, created.room.id);
  if (result.ok) result.roomId = created.room.id;
  return result;
}

export async function addStarterRoomsAction(input: {
  groupId: string;
  items: { emoji: string; name: string; section: RoomSection; purpose?: string | null }[];
}): Promise<{ ok: true; bundle: RoomsBundle; createdRoomIds: string[] } | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.groupId)) return fail("Group not found.");
  const access = await getRoomParentAccess("group", input.groupId, user.id);
  if (!access) return fail("Group not found.");
  if (!access.isGroupCreator) return fail("Only the group creator can add a starter set.");
  if (!Array.isArray(input.items) || input.items.length === 0) return fail("Choose at least one starter room.");
  const limited = await actionRateLimit("chatRooms.starters", user.id, { limit: 10, windowMs: 60_000 });
  if (limited) return fail(limited);

  const actorName = await viewerName(user.id);
  const createdIds: string[] = [];
  const errors: string[] = [];
  for (const raw of input.items.slice(0, 8)) {
    const checked = validateDraft(raw);
    if (!checked.ok) {
      errors.push(checked.error);
      continue;
    }
    const created = await insertRoom({
      access,
      actorId: user.id,
      createdBy: user.id,
      emoji: checked.emoji,
      name: checked.name,
      section: checked.section,
      purpose: checked.purpose,
      visibility: "public",
      allowedMemberIds: [],
      systemBody: `${actorName} added ${checked.emoji} ${checked.name} to the starter set`,
      systemMeta: { actorId: user.id, actorName, starterSet: true },
    });
    if (created.ok) createdIds.push(created.room.id);
    else errors.push(created.error);
  }
  if (createdIds.length === 0) return fail(errors[0] ?? "Could not create starter rooms.");
  const loaded = await loadBundle("group", input.groupId, user.id, null);
  if (!loaded) return fail("Group not found.");
  return { ok: true, bundle: loaded.bundle, createdRoomIds: createdIds };
}

export async function requestChatRoomAction(input: {
  groupId: string;
  section: RoomSection;
  emoji: string;
  name: string;
  purpose?: string | null;
}): Promise<{ ok: true; bundle: RoomsBundle; requestId: string } | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.groupId)) return fail("Group not found.");
  const access = await getRoomParentAccess("group", input.groupId, user.id);
  if (!access) return fail("Group not found.");
  if (access.canManage) return fail("You can create rooms directly.");
  const checked = validateDraft(input);
  if (!checked.ok) return checked;
  const dup = await duplicateRoom(access, checked.emoji, checked.name);
  if (dup) return fail(`A room named ${dup.emoji} ${dup.name} already exists here.`);
  const admin = supabaseAdmin();
  const { data: existingPending } = await admin
    .from("chat_room_requests")
    .select("*")
    .eq("group_id", input.groupId)
    .eq("requester_id", user.id)
    .eq("status", "pending");
  const pendingRows = (existingPending ?? []) as { emoji: string; name: string; id: string }[];
  const key = roomKeyForDuplicate(checked.emoji, checked.name);
  if (pendingRows.some((row) => roomKeyForDuplicate(row.emoji, row.name) === key)) {
    return fail("You already have a pending request for this room.");
  }
  if (pendingRows.length >= 5) return fail("You already have 5 pending room requests. Wait for a decision first.");

  const limited = await actionRateLimit("chatRooms.request", user.id, { limit: 12, windowMs: 60_000 });
  if (limited) return fail(limited);

  const { data, error } = await admin
    .from("chat_room_requests")
    .insert({
      group_id: input.groupId,
      requester_id: user.id,
      emoji: checked.emoji,
      name: checked.name,
      section: checked.section,
      purpose: checked.purpose,
      status: "pending",
    })
    .select("*")
    .single();
  if (error || !data) {
    if (/duplicate key|unique/i.test(error?.message ?? "")) {
      return fail("You already have a pending request for this room.");
    }
    console.error("request chat room", error?.message);
    return fail("Could not send this room request. Try again.");
  }
  const requestId = data.id as string;
  const actorName = await viewerName(user.id);
  const recipients = (await adminRecipientIds(access)).filter((id) => id !== user.id);
  const href = `/groups?group=${encodeURIComponent(access.groupSlug ?? "")}&room_request=${requestId}`;
  await Promise.all(
    recipients.map((recipientId) =>
      notify({
        recipientId,
        actorId: user.id,
        kind: "room_request",
        groupId: input.groupId,
        entityId: requestId,
        href,
        title: "New room request",
        body: `${actorName} requested ${checked.emoji} ${checked.name} in ${access.parentName}`,
        dedupeKey: `room_request:${requestId}`,
      }),
    ),
  );
  const loaded = await loadBundle("group", input.groupId, user.id, null);
  if (!loaded) return fail("Group not found.");
  return { ok: true, bundle: loaded.bundle, requestId };
}

export async function cancelRoomRequestAction(requestId: string): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(requestId)) return fail("Request not found.");
  const admin = supabaseAdmin();
  const { data } = await admin.from("chat_room_requests").select("*").eq("id", requestId).maybeSingle();
  if (!data || data.requester_id !== user.id) return fail("Request not found.");
  if (data.status !== "pending") return fail("This request was already decided.");
  const access = await getRoomParentAccess("group", data.group_id as string, user.id);
  if (!access) return fail("Group not found.");
  await admin.from("chat_room_requests").delete().eq("id", requestId).eq("requester_id", user.id);
  return bundleResult(access, user.id, null);
}

export async function decideRoomRequestAction(input: {
  requestId: string;
  decision: "approve" | "decline" | "edit_approve";
  reason?: string | null;
  overrides?: {
    emoji?: string;
    name?: string;
    section?: RoomSection;
    purpose?: string | null;
    visibility?: "public" | "private";
    allowedMemberIds?: string[];
  };
}): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.requestId)) return fail("Request not found.");
  const admin = supabaseAdmin();
  const { data } = await admin.from("chat_room_requests").select("*").eq("id", input.requestId).maybeSingle();
  if (!data) return fail("Request not found.");
  const access = await getRoomParentAccess("group", data.group_id as string, user.id);
  if (!access) return fail("Group not found.");
  if (!access.canManage) return fail("Only the group creator and admins can review room requests.");
  if (data.status !== "pending") return fail("This request was already decided.");
  const reviewerName = await viewerName(user.id);
  const requesterName = await viewerName(data.requester_id as string);
  const requesterId = data.requester_id as string;

  if (input.decision === "decline") {
    const reason = typeof input.reason === "string" ? input.reason.trim().slice(0, 240) : null;
    const { error } = await admin
      .from("chat_room_requests")
      .update({
        status: "declined",
        decline_reason: reason || null,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.requestId)
      .eq("status", "pending");
    if (error) return fail("Could not decline this request. Try again.");
    const href = `/groups?group=${encodeURIComponent(access.groupSlug ?? "")}`;
    await notify({
      recipientId: requesterId,
      actorId: user.id,
      kind: "room_request_declined",
      groupId: access.parentId,
      entityId: input.requestId,
      href,
      title: "Room request declined",
      body: `${reviewerName} declined ${data.emoji} ${data.name} in ${access.parentName}${reason ? `: ${reason}` : ""}`,
      dedupeKey: `room_request_declined:${input.requestId}`,
    });
    return bundleResult(access, user.id, null);
  }

  const source =
    input.decision === "edit_approve" && input.overrides
      ? {
          emoji: input.overrides.emoji ?? data.emoji,
          name: input.overrides.name ?? data.name,
          section: input.overrides.section ?? data.section,
          purpose: input.overrides.purpose ?? data.purpose,
        }
      : { emoji: data.emoji, name: data.name, section: data.section, purpose: data.purpose };
  const checked = validateDraft(source);
  if (!checked.ok) return checked;
  const members = new Set(await parentMemberIds(access));
  const visibility: "public" | "private" =
    input.decision === "edit_approve" && input.overrides?.visibility === "private" ? "private" : "public";
  const allowed =
    visibility === "private"
      ? (input.overrides?.allowedMemberIds ?? []).filter((id) => isUuid(id) && members.has(id))
      : [];

  const created = await insertRoom({
    access,
    actorId: user.id,
    createdBy: requesterId,
    emoji: checked.emoji,
    name: checked.name,
    section: checked.section,
    purpose: checked.purpose,
    visibility,
    allowedMemberIds: allowed,
    systemBody: `${requesterName} requested and ${reviewerName} approved ${checked.emoji} ${checked.name}`,
    systemMeta: {
      actorId: requesterId,
      actorName: requesterName,
      approvedBy: user.id,
      approvedByName: reviewerName,
      requestId: input.requestId,
    },
  });
  if (!created.ok) return created;

  await admin
    .from("chat_room_requests")
    .update({
      status: "approved",
      emoji: checked.emoji,
      name: checked.name,
      section: checked.section,
      purpose: checked.purpose,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      created_room_id: created.room.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.requestId);

  const href = `/groups?group=${encodeURIComponent(access.groupSlug ?? "")}&room=${created.room.id}`;
  await notify({
    recipientId: requesterId,
    actorId: user.id,
    kind: "room_request_approved",
    groupId: access.parentId,
    entityId: input.requestId,
    href,
    title: "Room request approved",
    body: `${reviewerName} approved your room ${checked.emoji} ${checked.name} in ${access.parentName}`,
    dedupeKey: `room_request_approved:${input.requestId}`,
  });
  const result = await bundleResult(access, user.id, created.room.id);
  if (result.ok) result.roomId = created.room.id;
  return result;
}

/* -------------------------------------------------------------------------- */
/* Lifecycle: rename/edit, visibility, pause/resume, delete/restore, order     */
/* -------------------------------------------------------------------------- */

async function roomForAction(roomId: string, userId: string) {
  if (!isUuid(roomId)) return { ok: false as const, error: "Room not found." };
  const found = await getParentAccessByRoom(roomId, userId);
  if (!found) return { ok: false as const, error: "Room not found." };
  const { access, room } = found;
  if (!roomVisibleToAccess(room, access)) return { ok: false as const, error: "Room not found." };
  return { ok: true as const, access, room };
}

export async function updateChatRoomAction(input: {
  roomId: string;
  emoji?: string;
  name?: string;
  purpose?: string | null;
  section?: RoomSection;
}): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  const found = await roomForAction(input.roomId, user.id);
  if (!found.ok) return fail(found.error);
  const { access, room } = found;
  if (room.status === "deleted") return fail("This room was deleted.");
  if (!access.canManage) return fail("Only the group creator and admins can edit rooms.");
  if (input.section !== undefined && input.section !== room.section && room.is_main) {
    return fail("Main stays in its original section.");
  }
  const nextEmoji = input.emoji !== undefined ? input.emoji : room.emoji;
  const nextName = input.name !== undefined ? input.name : room.name;
  const nextPurpose = input.purpose !== undefined ? input.purpose : room.purpose;
  const checked = validateDraft({
    emoji: nextEmoji,
    name: nextName,
    section: input.section ?? room.section,
    purpose: nextPurpose,
  });
  if (!checked.ok) return checked;
  if (room.is_main && (checked.name !== "Main" || checked.emoji !== room.emoji)) {
    return fail("Main room cannot be renamed.");
  }
  const dup = await duplicateRoom(access, checked.emoji, checked.name, room.id);
  if (dup) return fail(`A room named ${dup.emoji} ${dup.name} already exists here.`);

  const admin = supabaseAdmin();
  const updates: Record<string, unknown> = {
    emoji: checked.emoji,
    name: checked.name,
    purpose: checked.purpose,
    section: checked.section,
    updated_at: new Date().toISOString(),
  };
  const { error } = await admin.from("chat_rooms").update(updates).eq("id", room.id);
  if (error) {
    if (/duplicate key|unique/i.test(error.message)) {
      return fail(`A room named ${checked.emoji} ${checked.name} already exists here.`);
    }
    return fail("Could not update this room. Try again.");
  }
  const requested = room.id;
  return bundleResult(access, user.id, requested);
}

export async function setChatRoomVisibilityAction(input: {
  roomId: string;
  visibility: "public" | "private";
  allowedMemberIds?: string[];
}): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  const found = await roomForAction(input.roomId, user.id);
  if (!found.ok) return fail(found.error);
  const { access, room } = found;
  if (!access.isGroup) return fail("Private rooms are only available in Group Chat.");
  if (!access.canManage) return fail("Only the group creator and admins can change room privacy.");
  if (room.is_main) return fail("Main room is always visible to every member.");
  if (room.status === "deleted") return fail("This room was deleted.");
  const members = new Set(await parentMemberIds(access));
  const allowed =
    input.visibility === "private"
      ? Array.from(
          new Set((input.allowedMemberIds ?? []).filter((id) => isUuid(id) && members.has(id))),
        )
      : [];
  const admin = supabaseAdmin();
  const { error } = await admin
    .from("chat_rooms")
    .update({
      visibility: input.visibility,
      allowed_member_ids: allowed,
      updated_at: new Date().toISOString(),
    })
    .eq("id", room.id);
  if (error) return fail("Could not update room privacy. Try again.");
  return bundleResult(access, user.id, room.id);
}

export async function pauseChatRoomAction(input: {
  roomId: string;
  paused: boolean;
}): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  const found = await roomForAction(input.roomId, user.id);
  if (!found.ok) return fail(found.error);
  const { access, room } = found;
  if (room.status === "deleted") return fail("This room was deleted.");
  if (room.is_main) {
    if (!access.isGroup) return fail("Main room cannot be paused in a 1:1 chat.");
    if (!access.canManage) return fail("Only the group creator and admins can pause Main.");
  }
  if (!access.canManage) return fail("Only the group creator and admins can pause or resume rooms.");
  if (input.paused && room.status === "paused") {
    return bundleResult(access, user.id, room.id);
  }
  if (!input.paused && room.status === "active") {
    return bundleResult(access, user.id, room.id);
  }
  const admin = supabaseAdmin();
  const now = new Date().toISOString();
  const actorName = await viewerName(user.id);
  const { error } = await admin
    .from("chat_rooms")
    .update(
      input.paused
        ? { status: "paused", paused_by: user.id, paused_at: now, updated_at: now }
        : { status: "active", paused_by: null, paused_at: null, updated_at: now },
    )
    .eq("id", room.id);
  if (error) return fail("Could not update this room. Try again.");
  if (input.paused) {
    await admin.from("chat_room_voice_presence").delete().eq("room_id", room.id);
  }
  const mainId = await mainRoomFor(access);
  await postMainSystemMessage({
    access,
    mainRoomId: mainId,
    senderId: user.id,
    body: `${actorName} ${input.paused ? "paused" : "resumed"} ${room.emoji} ${room.name}`,
    meta: {
      event: input.paused ? "room_paused" : "room_resumed",
      actorId: user.id,
      actorName,
      roomId: room.id,
      roomEmoji: room.emoji,
      roomName: room.name,
      roomSection: room.section,
    },
  });
  return bundleResult(access, user.id, room.id);
}

export async function deleteChatRoomAction(
  roomId: string,
): Promise<{ ok: true; bundle: RoomsBundle; deletedRoomId: string; deletedRoomName: string } | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  const found = await roomForAction(roomId, user.id);
  if (!found.ok) return fail(found.error);
  const { access, room } = found;
  if (room.is_main) return fail("Main room can never be deleted.");
  if (room.status === "deleted") return fail("This room was already deleted.");
  if (access.isGroup) {
    if (!access.canManage) return fail("Only the group creator and admins can delete rooms.");
  } else if (room.created_by !== user.id) {
    return fail("Only the room creator can delete this room. You can hide it for yourself instead.");
  }
  const admin = supabaseAdmin();
  const now = new Date().toISOString();
  const actorName = await viewerName(user.id);
  const { error } = await admin
    .from("chat_rooms")
    .update({
      status: "deleted",
      deleted_by: user.id,
      deleted_at: now,
      paused_by: null,
      paused_at: null,
      updated_at: now,
    })
    .eq("id", room.id);
  if (error) return fail("Could not delete this room. Try again.");
  await admin.from("chat_room_voice_presence").delete().eq("room_id", room.id);
  await admin.from("chat_room_state").update({ unread_count: 0, new_badge: false }).eq("room_id", room.id);
  // Move anyone whose remembered room was this room back to Main.
  await admin
    .from("chat_room_parent_state")
    .update({ last_room_id: null, updated_at: now })
    .eq("parent_type", room.parent_type)
    .eq("parent_id", room.parent_id)
    .eq("last_room_id", room.id);

  const mainId = await mainRoomFor(access);
  await postMainSystemMessage({
    access,
    mainRoomId: mainId,
    senderId: user.id,
    body: `${actorName} deleted ${room.emoji} ${room.name}`,
    meta: {
      event: "room_deleted",
      actorId: user.id,
      actorName,
      roomId: room.id,
      roomEmoji: room.emoji,
      roomName: room.name,
      roomSection: room.section,
    },
  });
  const result = await bundleResult(access, user.id, null);
  if (!result.ok) return result;
  return { ...result, deletedRoomId: room.id, deletedRoomName: `${room.emoji} ${room.name}` };
}

export async function restoreChatRoomAction(roomId: string): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(roomId)) return fail("Room not found.");
  const found = await getParentAccessByRoom(roomId, user.id);
  if (!found) return fail("Room not found.");
  const { access, room } = found;
  if (room.status !== "deleted") return fail("This room is already active.");
  if (!room.deleted_at || Date.now() - Date.parse(room.deleted_at) > CHAT_ROOM_RESTORE_WINDOW_DAYS * 86_400_000) {
    return fail("The restore window for this room has closed.");
  }
  if (access.isGroup) {
    if (!access.canManage) return fail("Only the group creator and admins can restore rooms.");
  } else if (room.created_by !== user.id) {
    return fail("Only the room creator can restore this room.");
  }
  const dup = await duplicateRoom(access, room.emoji, room.name, room.id);
  if (dup) return fail(`A room named ${dup.emoji} ${dup.name} already exists here.`);
  const live = await countLiveRooms(access);
  if (live >= CHAT_ROOM_LIMIT) return fail(`Room limit reached (${CHAT_ROOM_LIMIT}).`);
  const admin = supabaseAdmin();
  const now = new Date().toISOString();
  const actorName = await viewerName(user.id);
  const { error } = await admin
    .from("chat_rooms")
    .update({
      status: "active",
      deleted_by: null,
      deleted_at: null,
      paused_by: null,
      paused_at: null,
      updated_at: now,
    })
    .eq("id", room.id);
  if (error) return fail("Could not restore this room. Try again.");
  const mainId = await mainRoomFor(access);
  await postMainSystemMessage({
    access,
    mainRoomId: mainId,
    senderId: user.id,
    body: `${actorName} restored ${room.emoji} ${room.name}`,
    meta: {
      event: "room_restored",
      actorId: user.id,
      actorName,
      roomId: room.id,
      roomEmoji: room.emoji,
      roomName: room.name,
      roomSection: room.section,
    },
  });
  return bundleResult(access, user.id, room.id);
}

export async function reorderChatRoomsAction(input: {
  parentType: RoomParentType;
  parentId: string;
  section: RoomSection;
  orderedIds: string[];
}): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.parentId)) return fail("Chat not found.");
  const access = await getRoomParentAccess(input.parentType, input.parentId, user.id);
  if (!access) return fail("Chat not found.");
  if (!access.canManage) return fail("Only the group creator and admins can reorder rooms.");
  if (!Array.isArray(input.orderedIds)) return fail("Could not reorder rooms.");
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("chat_rooms")
    .select("*")
    .eq("parent_type", input.parentType)
    .eq("parent_id", input.parentId)
    .eq("section", input.section)
    .neq("status", "deleted");
  const rows = ((data ?? []) as RoomRow[]).filter((room) => roomVisibleToAccess(room, access));
  const allowedIds = new Set(rows.filter((room) => !room.is_main).map((room) => room.id));
  const ids = Array.from(new Set(input.orderedIds)).filter((id) => allowedIds.has(id));
  if (ids.length === 0) return bundleResult(access, user.id, null);
  await Promise.all(
    ids.map((id, index) =>
      admin
        .from("chat_rooms")
        .update({ position: index, updated_at: new Date().toISOString() })
        .eq("id", id),
    ),
  );
  return bundleResult(access, user.id, null);
}

/* -------------------------------------------------------------------------- */
/* Per-user state: hide, mute/notification level                               */
/* -------------------------------------------------------------------------- */

export async function hideChatRoomAction(input: {
  roomId: string;
  hidden: boolean;
}): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.roomId)) return fail("Room not found.");
  const found = await getParentAccessByRoom(input.roomId, user.id);
  if (!found) return fail("Room not found.");
  const { access, room } = found;
  if (!roomIsOpenable(room, access)) return fail("Room not found.");
  if (access.isGroup) return fail("Group members can mute rooms, but cannot hide them.");
  if (room.is_main) return fail("Main room cannot be hidden.");
  const admin = supabaseAdmin();
  const { error } = await admin.from("chat_room_state").upsert(
    {
      room_id: room.id,
      user_id: user.id,
      hidden: input.hidden,
      unread_count: 0,
      new_badge: false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "room_id,user_id" },
  );
  if (error) return fail("Could not update this room. Try again.");
  return bundleResult(access, user.id, input.hidden ? null : room.id);
}

export async function setRoomNotificationAction(input: {
  roomId: string;
  level: RoomNotificationLevel;
}): Promise<BundleOk | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  const levels: RoomNotificationLevel[] = ["all", "mentions", "nothing", "mute"];
  if (!levels.includes(input.level)) return fail("Choose a notification level.");
  const found = await roomForAction(input.roomId, user.id);
  if (!found.ok) return fail(found.error);
  const { access, room } = found;
  if (room.status === "deleted") return fail("This room was deleted.");
  const admin = supabaseAdmin();
  const { error } = await admin.from("chat_room_state").upsert(
    {
      room_id: room.id,
      user_id: user.id,
      notification_level: input.level,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "room_id,user_id" },
  );
  if (error) return fail("Could not update notifications for this room.");
  return bundleResult(access, user.id, room.id);
}

/* -------------------------------------------------------------------------- */
/* Voice room presence (live panel updates)                                    */
/* -------------------------------------------------------------------------- */

export async function joinRoomVoiceAction(
  roomId: string,
): Promise<{ ok: true } | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  const found = await roomForAction(roomId, user.id);
  if (!found.ok) return fail(found.error);
  const { access, room } = found;
  if (room.section !== "voice") return fail("That is not a voice room.");
  if (room.status === "paused") return fail("This voice room is paused. Resume it before joining.");
  if (room.status !== "active") return fail("This voice room is not available.");
  if (!roomIsOpenable(room, access)) return fail("Room not found.");
  const admin = supabaseAdmin();
  const { error } = await admin.from("chat_room_voice_presence").upsert(
    {
      room_id: room.id,
      user_id: user.id,
      mic_on: true,
      camera_on: false,
      screen_sharing: false,
      joined_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "room_id,user_id" },
  );
  if (error) return fail("Could not join this voice room. Try again.");
  return { ok: true };
}

export async function updateRoomVoicePresenceAction(input: {
  roomId: string;
  micOn?: boolean;
  cameraOn?: boolean;
  screenSharing?: boolean;
}): Promise<{ ok: true } | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  const found = await roomForAction(input.roomId, user.id);
  if (!found.ok) return fail(found.error);
  if (!roomIsOpenable(found.room, found.access) || found.room.section !== "voice") {
    return fail("Voice room not available.");
  }
  const admin = supabaseAdmin();
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof input.micOn === "boolean") updates.mic_on = input.micOn;
  if (typeof input.cameraOn === "boolean") updates.camera_on = input.cameraOn;
  if (typeof input.screenSharing === "boolean") updates.screen_sharing = input.screenSharing;
  const { data: existing } = await admin
    .from("chat_room_voice_presence")
    .select("user_id")
    .eq("room_id", input.roomId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) return fail("Join the voice room first.");
  const { error } = await admin
    .from("chat_room_voice_presence")
    .update(updates)
    .eq("room_id", input.roomId)
    .eq("user_id", user.id);
  if (error) return fail("Could not update voice status.");
  return { ok: true };
}

export async function leaveRoomVoiceAction(roomId: string): Promise<{ ok: true } | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(roomId)) return { ok: true };
  const admin = supabaseAdmin();
  await admin
    .from("chat_room_voice_presence")
    .delete()
    .eq("room_id", roomId)
    .eq("user_id", user.id);
  return { ok: true };
}

/* -------------------------------------------------------------------------- */
/* Scoped search                                                               */
/* -------------------------------------------------------------------------- */

export type RoomSearchResult = {
  id: string;
  roomId: string;
  roomEmoji: string;
  roomName: string;
  roomIsMain: boolean;
  senderId: string;
  senderName: string;
  body: string;
  kind: string;
  createdAt: string;
  hasAttachment: boolean;
};

export async function searchChatMessagesAction(input: {
  parentType: RoomParentType;
  parentId: string;
  query: string;
  /** null/undefined scopes to the active room only. */
  roomId?: string | null;
  allRooms?: boolean;
}): Promise<{ ok: true; results: RoomSearchResult[]; scopedRoom: { emoji: string; name: string } | null } | Fail> {
  const user = await viewer();
  if (!user) return fail("Please sign in first.");
  if (!isUuid(input.parentId)) return fail("Chat not found.");
  if (input.allRooms) {
    const ent = await getViewerEntitlements(user.id);
    if (!ent.values.advanced_search) {
      return fail("Searching across all rooms requires Pro.");
    }
  }
  const query = (input.query ?? "").trim().toLowerCase();
  if (query.length < 2) return { ok: true, results: [], scopedRoom: null };
  const access = await getRoomParentAccess(input.parentType, input.parentId, user.id);
  if (!access) return fail("Chat not found.");
  const admin = supabaseAdmin();
  const [{ data: roomRows }, { data: stateRows }] = await Promise.all([
    admin
      .from("chat_rooms")
      .select("*")
      .eq("parent_type", input.parentType)
      .eq("parent_id", input.parentId)
      .neq("status", "deleted"),
    admin.from("chat_room_state").select("room_id, hidden").eq("user_id", user.id),
  ]);
  const hidden = new Set(
    ((stateRows ?? []) as { room_id: string; hidden: boolean }[])
      .filter((row) => row.hidden)
      .map((row) => row.room_id),
  );
  const visibleRooms = ((roomRows ?? []) as RoomRow[]).filter(
    (room) => roomIsOpenable(room, access) && !hidden.has(room.id),
  );
  const visibleMap = new Map(visibleRooms.map((room) => [room.id, room]));
  let targetRooms = visibleRooms;
  if (!input.allRooms) {
    if (!input.roomId || !visibleMap.has(input.roomId)) {
      return fail("Room not found.");
    }
    targetRooms = [visibleMap.get(input.roomId)!];
  }
  if (targetRooms.length === 0) return { ok: true, results: [], scopedRoom: null };
  const escaped = query.replace(/[%_,()]/g, (ch) => `\\${ch}`);
  const { data: msgRows, error } = await admin
    .from("messages")
    .select("id, room_id, sender_id, body, kind, created_at, attachment_path, deleted_at")
    .in("room_id", targetRooms.map((room) => room.id))
    .is("deleted_at", null)
    .neq("kind", "system")
    .ilike("body", `%${escaped}%`)
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) {
    if (/ilike|escape/i.test(error.message)) {
      // Fallback filter if raw wildcard input upsets the query builder.
      const { data: fallbackRows } = await admin
        .from("messages")
        .select("id, room_id, sender_id, body, kind, created_at, attachment_path, deleted_at")
        .in("room_id", targetRooms.map((room) => room.id))
        .is("deleted_at", null)
        .neq("kind", "system")
        .order("created_at", { ascending: false })
        .limit(300);
      const filtered = ((fallbackRows ?? []) as {
        id: string; room_id: string; sender_id: string; body: string; kind: string; created_at: string; attachment_path: string | null;
      }[]).filter((row) => row.body.toLowerCase().includes(query)).slice(0, 40);
      return formatSearchRows(filtered, visibleMap, admin);
    }
    return fail("Could not search messages.");
  }
  return formatSearchRows(
    (msgRows ?? []) as {
      id: string; room_id: string; sender_id: string; body: string; kind: string; created_at: string; attachment_path: string | null;
    }[],
    visibleMap,
    admin,
  );
}

async function formatSearchRows(
  rows: {
    id: string; room_id: string; sender_id: string; body: string; kind: string; created_at: string; attachment_path: string | null;
  }[],
  roomMap: Map<string, RoomRow>,
  admin: ReturnType<typeof supabaseAdmin>,
): Promise<{ ok: true; results: RoomSearchResult[]; scopedRoom: { emoji: string; name: string } | null }> {
  const senderIds = Array.from(new Set(rows.map((row) => row.sender_id)));
  const nameMap = new Map<string, string>();
  if (senderIds.length) {
    const { data } = await admin
      .from("profiles")
      .select("id, display_name, username")
      .in("id", senderIds);
    for (const profile of data ?? []) {
      nameMap.set(profile.id as string, (profile.display_name as string)?.trim() || (profile.username as string) || "Member");
    }
  }
  return {
    ok: true,
    results: rows.map((row) => {
      const room = roomMap.get(row.room_id);
      return {
        id: row.id,
        roomId: row.room_id,
        roomEmoji: room?.emoji ?? "ðŸ’¬",
        roomName: room?.name ?? "Main",
        roomIsMain: Boolean(room?.is_main),
        senderId: row.sender_id,
        senderName: nameMap.get(row.sender_id) ?? "Member",
        body: row.body,
        kind: row.kind,
        createdAt: row.created_at,
        hasAttachment: Boolean(row.attachment_path),
      };
    }),
    scopedRoom: null,
  };
}
