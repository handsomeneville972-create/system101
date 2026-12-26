import "server-only";

import {
  callDurationLabel,
  type CallHistoryMeta,
  type CallInviteeCandidate,
  type CallParticipantStatus,
  type CallParticipantView,
  type CallScope,
  type CallSession,
  type CallStatus,
  type CallType,
} from "@/lib/calls";
import { cachedSignedUrls } from "@/lib/media-signing";
import { supabaseAdmin } from "@/lib/supabase-admin";

export type CallRow = {
  id: string;
  conversation_id: string;
  initiator_id: string | null;
  call_type: CallType;
  scope: CallScope;
  status: CallStatus;
  livekit_room: string;
  started_at: string;
  accepted_at: string | null;
  ended_at: string | null;
  duration_seconds: number;
  ended_by: string | null;
  peak_participants: number;
  history_message_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type CallParticipantRow = {
  call_id: string;
  user_id: string;
  inviter_id: string | null;
  status: CallParticipantStatus;
  is_moderator: boolean;
  invited_at: string;
  responded_at: string | null;
  joined_at: string | null;
  left_at: string | null;
};

type ConversationEmbed = {
  id: string;
  kind: "group" | "direct";
  group_id: string | null;
  direct_a: string | null;
  direct_b: string | null;
  groups:
    | { name: string; slug: string; leader_id: string | null }
    | { name: string; slug: string; leader_id: string | null }[]
    | null;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

export type CallConversationAccess = {
  conversation: {
    id: string;
    kind: "group" | "direct";
    groupId: string | null;
    groupName: string | null;
    groupSlug: string | null;
    groupLeaderId: string | null;
    directA: string | null;
    directB: string | null;
  };
  role: string | null;
  isGroupAdmin: boolean;
  peerId: string | null;
  isMember: boolean;
};

function relationOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function toCallRow(value: Record<string, unknown>): CallRow {
  return {
    id: String(value.id),
    conversation_id: String(value.conversation_id),
    initiator_id: (value.initiator_id as string | null) ?? null,
    call_type: (value.call_type as CallType) ?? "voice",
    scope: (value.scope as CallScope) ?? "direct",
    status: (value.status as CallStatus) ?? "ringing",
    livekit_room: String(value.livekit_room),
    started_at: String(value.started_at),
    accepted_at: (value.accepted_at as string | null) ?? null,
    ended_at: (value.ended_at as string | null) ?? null,
    duration_seconds: Number(value.duration_seconds ?? 0),
    ended_by: (value.ended_by as string | null) ?? null,
    peak_participants: Number(value.peak_participants ?? 0),
    history_message_id: (value.history_message_id as string | null) ?? null,
    metadata:
      value.metadata && typeof value.metadata === "object" && !Array.isArray(value.metadata)
        ? (value.metadata as Record<string, unknown>)
        : {},
    created_at: String(value.created_at),
  };
}

export async function getCallRow(callId: string): Promise<CallRow | null> {
  if (!callId) return null;
  const { data } = await supabaseAdmin()
    .from("calls")
    .select(
      "id, conversation_id, initiator_id, call_type, scope, status, livekit_room, started_at, accepted_at, ended_at, duration_seconds, ended_by, peak_participants, history_message_id, metadata, created_at",
    )
    .eq("id", callId)
    .maybeSingle();
  return data ? toCallRow(data) : null;
}

export async function getConversationAccess(
  conversationId: string,
  userId: string,
): Promise<CallConversationAccess | null> {
  if (!conversationId || !userId) return null;
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("conversations")
    .select(
      "id, kind, group_id, direct_a, direct_b, groups(name, slug, leader_id)",
    )
    .eq("id", conversationId)
    .maybeSingle();
  if (!data) return null;
  const row = data as ConversationEmbed;
  const group = relationOne(row.groups);
  let role: string | null = null;
  let isMember = false;

  if (row.kind === "group") {
    if (!row.group_id) return null;
    const { data: membership } = await admin
      .from("group_members")
      .select("role")
      .eq("group_id", row.group_id)
      .eq("user_id", userId)
      .maybeSingle();
    if (membership?.role) {
      role = String(membership.role);
      isMember = true;
    }
  } else {
    isMember = row.direct_a === userId || row.direct_b === userId;
    role = isMember ? "member" : null;
  }

  const peerId =
    row.kind === "direct"
      ? row.direct_a === userId
        ? row.direct_b
        : row.direct_b === userId
          ? row.direct_a
          : null
      : null;

  return {
    conversation: {
      id: row.id,
      kind: row.kind,
      groupId: row.group_id,
      groupName: group?.name ?? null,
      groupSlug: group?.slug ?? null,
      groupLeaderId: group?.leader_id ?? null,
      directA: row.direct_a,
      directB: row.direct_b,
    },
    role,
    isGroupAdmin: row.kind === "group" && (role === "leader" || role === "admin"),
    peerId,
    isMember,
  };
}

export async function getCallParticipants(callId: string): Promise<CallParticipantRow[]> {
  const { data } = await supabaseAdmin()
    .from("call_participants")
    .select(
      "call_id, user_id, inviter_id, status, is_moderator, invited_at, responded_at, joined_at, left_at",
    )
    .eq("call_id", callId)
    .order("invited_at", { ascending: true });
  return (data ?? []) as CallParticipantRow[];
}

export async function getCallParticipant(
  callId: string,
  userId: string,
): Promise<CallParticipantRow | null> {
  const { data } = await supabaseAdmin()
    .from("call_participants")
    .select(
      "call_id, user_id, inviter_id, status, is_moderator, invited_at, responded_at, joined_at, left_at",
    )
    .eq("call_id", callId)
    .eq("user_id", userId)
    .maybeSingle();
  return (data as CallParticipantRow | null) ?? null;
}

async function loadProfiles(ids: string[]): Promise<Map<string, ProfileRow & { avatarUrl: string | null }>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const map = new Map<string, ProfileRow & { avatarUrl: string | null }>();
  if (unique.length === 0) return map;
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("profiles")
    .select("id, display_name, username, avatar_url")
    .in("id", unique);
  const rows = (data ?? []) as ProfileRow[];
  const paths = rows
    .map((row) => row.avatar_url)
    .filter((path): path is string => !!path);
  const signed = paths.length ? await cachedSignedUrls("avatars", paths) : {};
  for (const row of rows) {
    map.set(row.id, {
      ...row,
      avatarUrl: row.avatar_url ? signed[row.avatar_url] ?? null : null,
    });
  }
  return map;
}

function displayNameOf(
  profile: { display_name?: string | null; username?: string | null } | undefined,
): string {
  return profile?.display_name?.trim() || profile?.username || "Member";
}

export async function buildCallSession(
  call: CallRow,
  viewerId: string,
  accessInput?: CallConversationAccess | null,
): Promise<CallSession | null> {
  const access =
    accessInput === undefined
      ? await getConversationAccess(call.conversation_id, viewerId)
      : accessInput;
  if (!access) return null;

  const participants = await getCallParticipants(call.id);
  const peerId = access.peerId ?? access.conversation.directA ?? access.conversation.directB;
  const profileIds = [
    ...participants.map((row) => row.user_id),
    ...(call.initiator_id ? [call.initiator_id] : []),
    ...(access.peerId ? [access.peerId] : []),
  ];
  const profiles = await loadProfiles(profileIds);

  const participantViews: CallParticipantView[] = participants.map((row) => {
    const profile = profiles.get(row.user_id);
    const username = profile?.username ?? null;
    return {
      userId: row.user_id,
      name: displayNameOf(profile),
      username,
      handle: username ? `@${username}` : "",
      avatarUrl: profile?.avatarUrl ?? null,
      status: row.status,
      isModerator: row.is_moderator || (access.isGroupAdmin && access.conversation.kind === "group"),
      isInitiator: row.user_id === call.initiator_id,
      invitedAt: row.invited_at,
      respondedAt: row.responded_at,
      joinedAt: row.joined_at,
      leftAt: row.left_at,
    };
  });

  const mine = participantViews.find((entry) => entry.userId === viewerId) ?? null;
  const initiatorProfile = call.initiator_id ? profiles.get(call.initiator_id) : undefined;
  const peerProfile = peerId ? profiles.get(peerId) : undefined;
  const title =
    access.conversation.kind === "group"
      ? access.conversation.groupName || "Group call"
      : displayNameOf(peerProfile ?? initiatorProfile);

  return {
    id: call.id,
    conversationId: call.conversation_id,
    conversationKind: access.conversation.kind,
    conversationTitle: title,
    groupSlug: access.conversation.groupSlug,
    peerId: access.conversation.kind === "direct" ? access.peerId : null,
    peerName: access.conversation.kind === "direct" ? displayNameOf(peerProfile) : null,
    initiatorId: call.initiator_id,
    initiatorName: displayNameOf(initiatorProfile),
    initiatorAvatarUrl: initiatorProfile?.avatarUrl ?? null,
    callType: call.call_type,
    scope: call.scope,
    status: call.status,
    livekitRoom: call.livekit_room,
    startedAt: call.started_at,
    acceptedAt: call.accepted_at,
    endedAt: call.ended_at,
    durationSeconds: call.duration_seconds,
    peakParticipants: call.peak_participants,
    createdAt: call.created_at,
    participants: participantViews,
    myStatus: mine?.status ?? null,
    isModerator: Boolean(mine?.isModerator || (access.isMember && access.isGroupAdmin)),
  };
}

export async function loadCallSession(
  callId: string,
  viewerId: string,
): Promise<CallSession | null> {
  const call = await getCallRow(callId);
  if (!call) return null;
  return buildCallSession(call, viewerId);
}

export async function listCallSessionsForUser(userId: string): Promise<CallSession[]> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("calls")
    .select(
      "id, conversation_id, initiator_id, call_type, scope, status, livekit_room, started_at, accepted_at, ended_at, duration_seconds, ended_by, peak_participants, history_message_id, metadata, created_at",
    )
    .in("status", ["ringing", "active"])
    .order("created_at", { ascending: false })
    .limit(80);
  const rows = ((data ?? []) as Record<string, unknown>[]).map(toCallRow);
  if (rows.length === 0) return [];

  const sessions = await Promise.all(
    rows.map(async (row) => {
      const access = await getConversationAccess(row.conversation_id, userId);
      if (!access?.isMember) return null;
      return buildCallSession(row, userId, access);
    }),
  );
  return sessions.filter((session): session is CallSession => session !== null);
}

export async function listCallInviteeCandidates(
  callId: string,
  viewerId: string,
): Promise<CallInviteeCandidate[]> {
  const call = await getCallRow(callId);
  if (!call) return [];
  const access = await getConversationAccess(call.conversation_id, viewerId);
  if (!access?.isMember) return [];
  if (access.conversation.kind !== "group" || !access.conversation.groupId) {
    return [];
  }
  const admin = supabaseAdmin();
  const [{ data: members }, participants] = await Promise.all([
    admin
      .from("group_members")
      .select("user_id, role, profiles(display_name, username, avatar_url)")
      .eq("group_id", access.conversation.groupId),
    getCallParticipants(callId),
  ]);
  const rows = (members ?? []) as {
    user_id: string;
    role: string;
    profiles:
      | { display_name: string | null; username: string | null; avatar_url: string | null }
      | { display_name: string | null; username: string | null; avatar_url: string | null }[]
      | null;
  }[];
  const profileIds = rows.map((row) => row.user_id);
  const profiles = await loadProfiles(profileIds);
  const statusById = new Map(participants.map((row) => [row.user_id, row]));
  const signedPaths = rows
    .map((row) => relationOne(row.profiles)?.avatar_url)
    .filter((value): value is string => !!value);
  const signed = signedPaths.length ? await cachedSignedUrls("avatars", signedPaths) : {};

  return rows
    .map((row) => {
      const profile = profiles.get(row.user_id);
      const rawProfile = relationOne(row.profiles);
      const username = profile?.username ?? rawProfile?.username ?? null;
      const existing = statusById.get(row.user_id);
      return {
        id: row.user_id,
        name: displayNameOf(profile ?? (rawProfile ?? undefined)),
        username,
        handle: username ? `@${username}` : "",
        avatarUrl: profile?.avatarUrl ?? (rawProfile?.avatar_url ? signed[rawProfile.avatar_url] ?? null : null),
        role: row.role || "member",
        inCall: existing?.status === "invited" || existing?.status === "joined",
        status: existing?.status ?? null,
      };
    })
    .sort((a, b) => {
      const rank = (role: string) => (role === "leader" ? 0 : role === "admin" ? 1 : 2);
      return rank(a.role) - rank(b.role) || a.name.localeCompare(b.name);
    });
}

export type FinalizeCallInput = {
  status: Exclude<CallStatus, "ringing" | "active">;
  endedBy?: string | null;
  outcome?: CallHistoryMeta["outcome"];
};

export async function finalizeCall(
  callId: string,
  input: FinalizeCallInput,
): Promise<CallRow | null> {
  const admin = supabaseAdmin();
  const call = await getCallRow(callId);
  if (!call) return null;
  const now = new Date();
  const nowIso = now.toISOString();
  const participants = await getCallParticipants(callId);
  const alreadyFinal = Boolean(call.ended_at) && !["ringing", "active"].includes(call.status);
  const endedAtIso = alreadyFinal && call.ended_at ? call.ended_at : nowIso;
  const endedAtMs = Date.parse(endedAtIso);
  const accepted = Boolean(call.accepted_at);
  const status = alreadyFinal ? call.status : input.status;

  const durationSeconds = accepted
    ? Math.max(
        0,
        Math.round(
          (endedAtMs - Date.parse(call.accepted_at ?? call.started_at)) / 1000,
        ),
      )
    : 0;
  const joinedCount = participants.filter((row) => row.status === "joined").length;
  const peak = Math.max(call.peak_participants, joinedCount);

  if (!alreadyFinal) {
    await admin
      .from("call_participants")
      .update({ status: "left", left_at: endedAtIso })
      .eq("call_id", callId)
      .eq("status", "joined");
    await admin
      .from("call_participants")
      .update({ status: "missed", left_at: endedAtIso })
      .eq("call_id", callId)
      .eq("status", "invited");
    await admin
      .from("calls")
      .update({
        status,
        ended_at: endedAtIso,
        duration_seconds: durationSeconds,
        ended_by: input.endedBy ?? null,
        peak_participants: peak,
      })
      .eq("id", callId);
  }

  const outcome: CallHistoryMeta["outcome"] =
    input.outcome ??
    (status === "declined"
      ? "declined"
      : accepted
        ? "answered"
        : status === "cancelled" || status === "failed"
          ? "cancelled"
          : "missed");

  const profiles = await loadProfiles([
    ...(call.initiator_id ? [call.initiator_id] : []),
    ...participants.map((row) => row.user_id),
  ]);
  const initiatorName = displayNameOf(call.initiator_id ? profiles.get(call.initiator_id) : undefined);
  const senderId =
    call.initiator_id ??
    participants.find((row) => row.joined_at)?.user_id ??
    participants[0]?.user_id ??
    null;

  let historyMessageId = call.history_message_id;
  if (senderId) {
    const meta: CallHistoryMeta = {
      callId,
      callType: call.call_type,
      scope: call.scope,
      outcome,
      status,
      initiatorId: call.initiator_id,
      initiatorName,
      durationSeconds,
      startedAt: call.started_at,
      endedAt: endedAtIso,
      conversationId: call.conversation_id,
    };
    const typeLabel = call.call_type === "video" ? "Video call" : "Voice call";
    const body =
      outcome === "answered"
        ? `${call.scope === "group" ? "Group call" : typeLabel} · ${callDurationLabel(durationSeconds)}`
        : outcome === "declined"
          ? `Declined ${typeLabel.toLowerCase()}`
          : outcome === "cancelled"
            ? `Cancelled ${typeLabel.toLowerCase()}`
            : `Missed ${typeLabel.toLowerCase()}`;

    if (historyMessageId) {
      const { error: updateHistoryError } = await admin
        .from("messages")
        .update({ body, meta })
        .eq("id", historyMessageId);
      if (updateHistoryError) {
        console.error("finalizeCall history update", updateHistoryError.message);
      }
    } else {
      const existing = await admin
        .from("messages")
        .select("id")
        .eq("conversation_id", call.conversation_id)
        .eq("kind", "call")
        .contains("meta", { callId })
        .maybeSingle();
      if (existing.data?.id) {
        historyMessageId = String(existing.data.id);
        const { error: updateHistoryError } = await admin
          .from("messages")
          .update({ body, meta })
          .eq("id", historyMessageId);
        if (updateHistoryError) {
          console.error("finalizeCall history update", updateHistoryError.message);
        }
      } else {
        const { data: inserted, error: insertError } = await admin
          .from("messages")
          .insert({
            conversation_id: call.conversation_id,
            sender_id: senderId,
            body,
            kind: "call",
            meta,
          })
          .select("id")
          .maybeSingle();
        if (insertError) {
          console.error("finalizeCall history insert", insertError.message);
        } else if (inserted?.id) {
          historyMessageId = String(inserted.id);
        }
      }
    }
    if (historyMessageId && historyMessageId !== call.history_message_id) {
      await admin
        .from("calls")
        .update({ history_message_id: historyMessageId })
        .eq("id", callId);
    }
  }

  return (await getCallRow(callId)) ?? call;
}
