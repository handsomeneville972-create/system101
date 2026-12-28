"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import {
  buildCallSession,
  finalizeCall,
  getCallParticipant,
  getCallParticipants,
  getCallRow,
  getConversationAccess,
  listCallInviteeCandidates,
  listCallSessionsForUser,
  loadCallSession,
  type CallConversationAccess,
  type CallRow,
} from "@/lib/calls-server";
import type { CallSession, CallType } from "@/lib/calls";
import {
  createLiveKitRoom,
  deleteLiveKitRoom,
  livekitConfig,
  removeLiveKitParticipant,
} from "@/lib/livekit";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CallActionResult =
  | { ok: true; session: CallSession | null; existing?: boolean }
  | { ok: false; error: string };

export type SimpleCallResult = { ok: true; callEnded?: boolean } | { ok: false; error: string };

function validCallType(value: unknown): value is CallType {
  return value === "voice" || value === "video";
}

function revalidateCall(call: CallRow | null) {
  revalidatePath("/messages");
  revalidatePath("/groups");
  revalidatePath("/notifications");
  if (call?.conversation_id) {
    revalidatePath(`/messages/dm`);
  }
}

async function liveKitReady(): Promise<boolean> {
  return livekitConfig() !== null;
}

async function joinedCount(callId: string, excludeUserId?: string): Promise<number> {
  const participants = await getCallParticipants(callId);
  return participants.filter(
    (row) => row.status === "joined" && row.user_id !== excludeUserId,
  ).length;
}

async function activateCall(callId: string, call: CallRow, userId: string) {
  const admin = supabaseAdmin();
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { status: "active" };
  if (!call.accepted_at) patch.accepted_at = now;
  await admin.from("calls").update(patch).eq("id", callId);
  const joined = await joinedCount(callId);
  await admin
    .from("calls")
    .update({ peak_participants: Math.max(call.peak_participants, joined + 1) })
    .eq("id", callId)
    .then(() => {});
  void userId;
}

async function joinCallAsUser(
  call: CallRow,
  access: CallConversationAccess,
  userId: string,
): Promise<CallActionResult> {
  if (call.status !== "ringing" && call.status !== "active") {
    return { ok: false, error: "This call has ended." };
  }
  const admin = supabaseAdmin();
  const existing = await getCallParticipant(call.id, userId);
  if (existing?.status === "removed") {
    return { ok: false, error: "You were removed from this call." };
  }
  if (call.scope === "direct" && !existing) {
    return { ok: false, error: "You are not part of this call." };
  }
  const alreadyJoined = existing?.status === "joined";
  if (!alreadyJoined) {
    const config = livekitConfig();
    const limit = config?.maxParticipants ?? 16;
    const current = await joinedCount(call.id, userId);
    if (current >= limit) {
      return { ok: false, error: "This call is full." };
    }
    const now = new Date().toISOString();
    const payload = {
      call_id: call.id,
      user_id: userId,
      inviter_id: existing?.inviter_id ?? call.initiator_id,
      status: "joined",
      is_moderator: existing?.is_moderator ?? call.initiator_id === userId,
      invited_at: existing?.invited_at ?? now,
      responded_at: now,
      joined_at: now,
      left_at: null,
    };
    const { error } = await admin.from("call_participants").upsert(payload, {
      onConflict: "call_id,user_id",
    });
    if (error) return { ok: false, error: "Could not join this call." };
  }

  if (call.status === "ringing") {
    await activateCall(call.id, call, userId);
  } else {
    const updated = (await getCallRow(call.id)) ?? call;
    const joined = await joinedCount(call.id);
    await admin
      .from("calls")
      .update({ peak_participants: Math.max(updated.peak_participants, joined) })
      .eq("id", call.id);
  }

  const session = await buildCallSession(
    (await getCallRow(call.id)) ?? call,
    userId,
    access,
  );
  return { ok: true, session };
}

export async function startCall(input: {
  conversationId?: string | null;
  peerId?: string | null;
  callType: CallType;
}): Promise<CallActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!validCallType(input?.callType)) {
    return { ok: false, error: "Unknown call type." };
  }
  const limited = await actionRateLimit("calls.start", user.id, {
    limit: 20,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  let conversationId = String(input.conversationId ?? "");
  if (!UUID_RE.test(conversationId)) {
    const peerId = String(input.peerId ?? "");
    if (!UUID_RE.test(peerId) || peerId === user.id) {
      return { ok: false, error: "Choose someone to call." };
    }
    const sb = await supabaseServer();
    const { data, error } = await sb.rpc("get_or_create_direct_conversation", {
      p_peer: peerId,
    });
    if (error || typeof data !== "string") {
      if (/cannot message this member/i.test(error?.message ?? "")) {
        return { ok: false, error: "You cannot call this member." };
      }
      return { ok: false, error: "Could not open this conversation." };
    }
    conversationId = data;
  }

  const access = await getConversationAccess(conversationId, user.id);
  if (!access?.isMember || !access.conversation) {
    return { ok: false, error: "You do not have access to this conversation." };
  }
  // Enforce blocks before checking call configuration so blocked members
  // always get a consistent answer and cannot even start a ringing call.
  const { data: directConv } = await supabaseAdmin()
    .from("conversations")
    .select("kind, direct_a, direct_b")
    .eq("id", conversationId)
    .maybeSingle();
  if (directConv?.kind === "direct" && directConv.direct_a && directConv.direct_b) {
    const peerId =
      directConv.direct_a === user.id ? directConv.direct_b : directConv.direct_a;
    const { data: block } = await supabaseAdmin()
      .from("user_blocks")
      .select("blocker_id")
      .or(
        `and(blocker_id.eq.${user.id},blocked_id.eq.${peerId}),and(blocker_id.eq.${peerId},blocked_id.eq.${user.id})`
      )
      .limit(1);
    if (block && block.length > 0) {
      return { ok: false, error: "You cannot call this member." };
    }
  }
  if (!(await liveKitReady())) {
    return {
      ok: false,
      error: "Calling is not configured yet. Add the LiveKit server variables.",
    };
  }
  const admin = supabaseAdmin();
  const callType = input.callType;
  const scope = access.conversation.kind;

  // One live call per conversation.
  const { data: existingCallData } = await admin
    .from("calls")
    .select(
      "id, conversation_id, initiator_id, call_type, scope, status, livekit_room, started_at, accepted_at, ended_at, duration_seconds, ended_by, peak_participants, history_message_id, metadata, created_at",
    )
    .eq("conversation_id", conversationId)
    .in("status", ["ringing", "active"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingCallData) {
    const existingCall = existingCallData as unknown as CallRow;
    const joined = await joinCallAsUser(existingCall, access, user.id);
    if (joined.ok) return { ...joined, existing: true };
    const session = await buildCallSession(existingCall, user.id, access);
    return { ok: true, session, existing: true };
  }

  let inviteeIds: string[] = [];
  if (scope === "direct") {
    if (!access.peerId) return { ok: false, error: "Could not find the other person." };
    inviteeIds = [access.peerId];
  } else {
    if (!access.conversation.groupId) {
      return { ok: false, error: "Group not found." };
    }
    const { data: members } = await admin
      .from("group_members")
      .select("user_id")
      .eq("group_id", access.conversation.groupId);
    inviteeIds = ((members ?? []) as { user_id: string }[])
      .map((row) => row.user_id)
      .filter((id) => id !== user.id)
      .slice(0, 99);
  }

  const callId = randomUUID();
  const roomName = `ds_${callId.replace(/-/g, "")}`;
  const now = new Date().toISOString();
  const { error: callError } = await admin.from("calls").insert({
    id: callId,
    conversation_id: conversationId,
    initiator_id: user.id,
    call_type: callType,
    scope,
    status: "ringing",
    livekit_room: roomName,
    started_at: now,
    metadata: {
      conversationKind: scope,
      groupName: access.conversation.groupName,
    },
  });
  if (callError) {
    console.error("startCall insert", callError.message);
    return { ok: false, error: "Could not start this call. Try again." };
  }

  const participantRows = [
    {
      call_id: callId,
      user_id: user.id,
      inviter_id: user.id,
      status: "joined",
      is_moderator: true,
      responded_at: now,
      joined_at: now,
    },
    ...inviteeIds.map((inviteeId) => ({
      call_id: callId,
      user_id: inviteeId,
      inviter_id: user.id,
      status: "invited",
      is_moderator: false,
    })),
  ];
  const { error: participantError } = await admin
    .from("call_participants")
    .insert(participantRows);
  if (participantError) {
    console.error("startCall participants", participantError.message);
    await admin.from("calls").delete().eq("id", callId);
    return { ok: false, error: "Could not start this call. Try again." };
  }

  await createLiveKitRoom(roomName);
  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Could not start this call. Try again." };
  const session = await buildCallSession(call, user.id, access);
  revalidateCall(call);
  return { ok: true, session, existing: false };
}

export async function respondToCall(
  callId: string,
  accept: boolean,
): Promise<CallActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(callId)) return { ok: false, error: "Call not found." };
  const limited = await actionRateLimit("calls.respond", user.id, {
    limit: 90,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Call not found." };
  if (call.status !== "ringing" && call.status !== "active") {
    return { ok: false, error: "This call has ended." };
  }
  const access = await getConversationAccess(call.conversation_id, user.id);
  if (!access?.isMember) return { ok: false, error: "You do not have access to this call." };
  const participant = await getCallParticipant(callId, user.id);
  if (!participant || participant.status === "removed") {
    return { ok: false, error: "You are not invited to this call." };
  }

  if (accept) {
    return joinCallAsUser(call, access, user.id);
  }

  const admin = supabaseAdmin();
  const now = new Date().toISOString();
  if (participant.status === "joined") {
    const left = await leaveCall(callId);
    if (!left.ok) return left;
    return {
      ok: true,
      session: left.callEnded ? null : await loadCallSession(callId, user.id),
    };
  }
  await admin
    .from("call_participants")
    .update({ status: "declined", responded_at: now, left_at: now })
    .eq("call_id", callId)
    .eq("user_id", user.id);

  const remaining = await getCallParticipants(callId);
  const othersStillActive = remaining.some(
    (row) =>
      row.user_id !== user.id &&
      row.user_id !== call.initiator_id &&
      (row.status === "invited" || row.status === "joined"),
  );
  if (call.scope === "direct" || (!othersStillActive && call.status === "ringing")) {
    await finalizeCall(callId, {
      status: "declined",
      endedBy: user.id,
      outcome: "declined",
    });
  }
  const session = await loadCallSession(callId, user.id);
  revalidateCall(call);
  return { ok: true, session };
}

export async function joinCall(callId: string): Promise<CallActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(callId)) return { ok: false, error: "Call not found." };
  const limited = await actionRateLimit("calls.join", user.id, {
    limit: 90,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Call not found." };
  const access = await getConversationAccess(call.conversation_id, user.id);
  if (!access?.isMember) return { ok: false, error: "You do not have access to this call." };
  const result = await joinCallAsUser(call, access, user.id);
  if (result.ok) revalidateCall(call);
  return result;
}

export async function cancelCall(callId: string): Promise<SimpleCallResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(callId)) return { ok: false, error: "Call not found." };
  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Call not found." };
  if (call.status !== "ringing" && call.status !== "active") return { ok: true, callEnded: true };
  const access = await getConversationAccess(call.conversation_id, user.id);
  const participant = await getCallParticipant(callId, user.id);
  const allowed =
    call.initiator_id === user.id ||
    Boolean(participant?.is_moderator) ||
    Boolean(access?.isGroupAdmin);
  if (!allowed) return { ok: false, error: "Only the caller or a moderator can cancel this call." };

  await finalizeCall(callId, {
    status: "cancelled",
    endedBy: user.id,
    outcome: "cancelled",
  });
  await deleteLiveKitRoom(call.livekit_room);
  revalidateCall(call);
  return { ok: true, callEnded: true };
}

export async function leaveCall(callId: string): Promise<SimpleCallResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(callId)) return { ok: false, error: "Call not found." };
  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Call not found." };
  if (call.status !== "ringing" && call.status !== "active") {
    return { ok: true, callEnded: true };
  }
  const participant = await getCallParticipant(callId, user.id);
  if (!participant) return { ok: false, error: "You are not in this call." };
  const admin = supabaseAdmin();
  const now = new Date().toISOString();
  await admin
    .from("call_participants")
    .update({ status: "left", left_at: now })
    .eq("call_id", callId)
    .eq("user_id", user.id);

  const remainingJoined = (await getCallParticipants(callId)).filter(
    (row) => row.status === "joined" && row.user_id !== user.id,
  );
  let callEnded = false;
  if (call.scope === "direct" || remainingJoined.length === 0) {
    await finalizeCall(callId, {
      status: call.accepted_at ? "ended" : "cancelled",
      endedBy: user.id,
      outcome: call.accepted_at ? "answered" : "cancelled",
    });
    if (call.scope === "direct" || remainingJoined.length === 0) {
      await deleteLiveKitRoom(call.livekit_room);
    }
    callEnded = true;
  } else {
    const joined = remainingJoined.length;
    await admin
      .from("calls")
      .update({ peak_participants: Math.max(call.peak_participants, joined) })
      .eq("id", callId);
  }
  revalidateCall(call);
  return { ok: true, callEnded };
}

export async function endCallForAll(callId: string): Promise<SimpleCallResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(callId)) return { ok: false, error: "Call not found." };
  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Call not found." };
  if (call.status !== "ringing" && call.status !== "active") return { ok: true, callEnded: true };
  const access = await getConversationAccess(call.conversation_id, user.id);
  const participant = await getCallParticipant(callId, user.id);
  const moderator =
    call.initiator_id === user.id ||
    Boolean(participant?.is_moderator) ||
    Boolean(access?.isGroupAdmin) ||
    (call.scope === "direct" && participant?.status === "joined");
  if (!moderator) return { ok: false, error: "Only a moderator can end this call for everyone." };
  await finalizeCall(callId, {
    status: call.accepted_at ? "ended" : "cancelled",
    endedBy: user.id,
    outcome: call.accepted_at ? "answered" : "cancelled",
  });
  await deleteLiveKitRoom(call.livekit_room);
  revalidateCall(call);
  return { ok: true, callEnded: true };
}

export async function removeCallParticipant(
  callId: string,
  targetUserId: string,
): Promise<SimpleCallResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(callId) || !UUID_RE.test(targetUserId) || targetUserId === user.id) {
    return { ok: false, error: "Choose a participant to remove." };
  }
  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Call not found." };
  if (call.status !== "ringing" && call.status !== "active") {
    return { ok: false, error: "This call has ended." };
  }
  const access = await getConversationAccess(call.conversation_id, user.id);
  const actor = await getCallParticipant(callId, user.id);
  const moderator =
    call.initiator_id === user.id ||
    Boolean(actor?.is_moderator) ||
    Boolean(access?.isGroupAdmin);
  if (!moderator) return { ok: false, error: "Only a moderator can remove participants." };
  const target = await getCallParticipant(callId, targetUserId);
  if (!target) return { ok: false, error: "That person is not in this call." };

  const admin = supabaseAdmin();
  const now = new Date().toISOString();
  await admin
    .from("call_participants")
    .update({ status: "removed", left_at: now })
    .eq("call_id", callId)
    .eq("user_id", targetUserId);
  await removeLiveKitParticipant(call.livekit_room, targetUserId);

  if (target.status === "joined") {
    const remaining = (await getCallParticipants(callId)).filter(
      (row) => row.status === "joined" && row.user_id !== targetUserId,
    );
    if (remaining.length === 0) {
      await finalizeCall(callId, {
        status: call.accepted_at ? "ended" : "cancelled",
        endedBy: user.id,
        outcome: call.accepted_at ? "answered" : "cancelled",
      });
    }
  }
  revalidateCall(call);
  return { ok: true };
}

export async function inviteCallParticipants(
  callId: string,
  userIds: string[],
): Promise<CallActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(callId)) return { ok: false, error: "Call not found." };
  const limited = await actionRateLimit("calls.invite", user.id, {
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const call = await getCallRow(callId);
  if (!call) return { ok: false, error: "Call not found." };
  if (call.status !== "ringing" && call.status !== "active") {
    return { ok: false, error: "This call has ended." };
  }
  const access = await getConversationAccess(call.conversation_id, user.id);
  if (!access?.isMember) return { ok: false, error: "You do not have access to this call." };
  if (call.scope !== "group" || !access.conversation.groupId) {
    return { ok: false, error: "Additional invitations are available in group calls." };
  }
  const actor = await getCallParticipant(callId, user.id);
  if (actor?.status !== "joined") {
    return { ok: false, error: "Join the call before inviting people." };
  }
  const wanted = Array.from(
    new Set((Array.isArray(userIds) ? userIds : []).filter((id) => UUID_RE.test(id))),
  ).slice(0, 50);
  if (wanted.length === 0) return { ok: false, error: "Pick someone to invite." };

  const admin = supabaseAdmin();
  const { data: members } = await admin
    .from("group_members")
    .select("user_id")
    .eq("group_id", access.conversation.groupId)
    .in("user_id", wanted);
  const allowedIds = new Set(((members ?? []) as { user_id: string }[]).map((row) => row.user_id));
  const existing = await getCallParticipants(callId);
  const existingMap = new Map(existing.map((row) => [row.user_id, row]));
  const now = new Date().toISOString();
  let invited = 0;
  for (const targetId of wanted) {
    if (!allowedIds.has(targetId)) continue;
    const current = existingMap.get(targetId);
    if (current?.status === "joined" || current?.status === "invited" || current?.status === "removed") {
      continue;
    }
    const { error } = await admin.from("call_participants").upsert(
      {
        call_id: callId,
        user_id: targetId,
        inviter_id: user.id,
        status: "invited",
        is_moderator: false,
        invited_at: now,
        responded_at: null,
        joined_at: null,
        left_at: null,
      },
      { onConflict: "call_id,user_id" },
    );
    if (!error) invited += 1;
  }
  revalidateCall(call);
  const session = await buildCallSession(call, user.id, access);
  if (invited === 0) {
    return { ok: false, error: "Those people are already invited or not in this group." };
  }
  return { ok: true, session };
}

export async function loadCallAction(callId: string): Promise<CallSession | null> {
  const user = await getUser();
  if (!user || !UUID_RE.test(callId)) return null;
  return loadCallSession(callId, user.id);
}

export async function listCallActivityAction(): Promise<CallSession[]> {
  const user = await getUser();
  if (!user) return [];
  return listCallSessionsForUser(user.id);
}

export async function listCallInviteesAction(callId: string) {
  const user = await getUser();
  if (!user || !UUID_RE.test(callId)) return [];
  return listCallInviteeCandidates(callId, user.id);
}
