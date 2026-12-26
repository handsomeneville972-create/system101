import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { WebhookEvent } from "livekit-server-sdk";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { verifyCallWebhook } from "@/lib/livekit";
import { finalizeCall, getCallParticipants, getCallRow } from "@/lib/calls-server";

export const maxDuration = 30;

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 256 * 1024;

function serializableEvent(event: WebhookEvent): Record<string, unknown> {
  try {
    return JSON.parse(
      JSON.stringify(event, (_key, value) =>
        typeof value === "bigint" ? value.toString() : value,
      ),
    ) as Record<string, unknown>;
  } catch {
    return {
      event: event.event,
      id: event.id,
      room: event.room?.name ?? null,
      participant: event.participant?.identity ?? null,
    };
  }
}

async function finishIfNoJoined(callId: string, reason: "participant_left" | "room_finished") {
  const call = await getCallRow(callId);
  if (!call) return;
  if (call.status !== "ringing" && call.status !== "active") return;
  const participants = await getCallParticipants(callId);
  const joined = participants.filter((row) => row.status === "joined");
  if (call.scope === "direct" || joined.length === 0 || reason === "room_finished") {
    await finalizeCall(callId, {
      status: call.accepted_at ? "ended" : "cancelled",
      endedBy: null,
      outcome: call.accepted_at ? "answered" : "cancelled",
    });
  }
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!raw || raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 413, headers: NO_STORE });
  }
  const authHeader =
    req.headers.get("authorization") || req.headers.get("authorize") || null;
  const event = await verifyCallWebhook(raw, authHeader);
  if (!event || !event.event) {
    return NextResponse.json(
      { error: "Invalid LiveKit signature" },
      { status: 401, headers: NO_STORE },
    );
  }

  const admin = supabaseAdmin();
  const roomName = event.room?.name ?? "";
  const identity = event.participant?.identity ?? null;
  const eventId =
    event.id ||
    `${event.event}:${roomName}:${identity ?? "room"}:${String(event.createdAt ?? "")}`;

  const { error: eventInsertError } = await admin
    .from("call_webhook_events")
    .insert({
      event_id: eventId,
      event_type: event.event,
      room_name: roomName || null,
      participant_identity: identity,
      payload: serializableEvent(event),
    });
  if (eventInsertError) {
    if (eventInsertError.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true }, { headers: NO_STORE });
    }
    console.error("livekit webhook event insert", eventInsertError.message);
    return NextResponse.json(
      { error: "Could not record webhook event" },
      { status: 500, headers: NO_STORE },
    );
  }

  if (!roomName) {
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }
  const { data: callData } = await admin
    .from("calls")
    .select("id, conversation_id, initiator_id, call_type, scope, status, livekit_room, started_at, accepted_at, ended_at, duration_seconds, ended_by, peak_participants, history_message_id, metadata, created_at")
    .eq("livekit_room", roomName)
    .maybeSingle();
  if (!callData) {
    return NextResponse.json({ ok: true, ignored: true }, { headers: NO_STORE });
  }
  const callId = String(callData.id);

  switch (event.event) {
    case "participant_joined": {
      if (!identity) break;
      const now = new Date().toISOString();
      const { data: existing } = await admin
        .from("call_participants")
        .select("call_id")
        .eq("call_id", callId)
        .eq("user_id", identity)
        .maybeSingle();
      if (existing) {
        await admin
          .from("call_participants")
          .update({
            status: "joined",
            joined_at: now,
            responded_at: now,
            left_at: null,
          })
          .eq("call_id", callId)
          .eq("user_id", identity);
      }
      const joined = (await getCallParticipants(callId)).filter(
        (row) => row.status === "joined",
      ).length;
      await admin
        .from("calls")
        .update({
          status: "active",
          accepted_at: callData.accepted_at ?? now,
          peak_participants: Math.max(Number(callData.peak_participants ?? 0), joined),
        })
        .eq("id", callId)
        .in("status", ["ringing", "active"]);
      break;
    }
    case "participant_left":
    case "participant_connection_aborted": {
      if (!identity) break;
      const now = new Date().toISOString();
      await admin
        .from("call_participants")
        .update({ status: "left", left_at: now })
        .eq("call_id", callId)
        .eq("user_id", identity)
        .eq("status", "joined");
      await finishIfNoJoined(callId, "participant_left");
      break;
    }
    case "room_finished": {
      const now = new Date().toISOString();
      await admin
        .from("call_participants")
        .update({ status: "left", left_at: now })
        .eq("call_id", callId)
        .eq("status", "joined");
      await admin
        .from("call_participants")
        .update({ status: "missed", left_at: now })
        .eq("call_id", callId)
        .eq("status", "invited");
      await finishIfNoJoined(callId, "room_finished");
      break;
    }
    case "room_started":
    case "track_published":
    case "track_unpublished":
    default:
      break;
  }

  revalidatePath("/messages");
  revalidatePath("/groups");
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
