import { NextResponse } from "next/server";
import { getUser, getProfile } from "@/lib/auth";
import { createCallToken, livekitConfig } from "@/lib/livekit";
import {
  getCallParticipant,
  getCallRow,
  getConversationAccess,
} from "@/lib/calls-server";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import type { CallTokenResponse } from "@/lib/calls";

export const maxDuration = 30;

const NO_STORE = { "Cache-Control": "no-store" };
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401, headers: NO_STORE },
    );
  }
  const limited = rateLimit(`calls.token:${user.id}`, {
    ...RATE_LIMITS.view,
    limit: 120,
  });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many call token requests. Try again in a moment." },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }
  if (!livekitConfig()) {
    return NextResponse.json(
      { error: "Calling is not configured on this server yet." },
      { status: 503, headers: NO_STORE },
    );
  }

  let body: { callId?: unknown };
  try {
    body = (await req.json()) as { callId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: NO_STORE });
  }
  const callId = String(body.callId ?? "");
  if (!UUID_RE.test(callId)) {
    return NextResponse.json({ error: "Call not found." }, { status: 400, headers: NO_STORE });
  }

  const call = await getCallRow(callId);
  if (!call) {
    return NextResponse.json({ error: "Call not found." }, { status: 404, headers: NO_STORE });
  }
  if (call.status !== "ringing" && call.status !== "active") {
    return NextResponse.json({ error: "This call has ended." }, { status: 409, headers: NO_STORE });
  }

  const participant = await getCallParticipant(callId, user.id);
  if (!participant || participant.status !== "joined") {
    return NextResponse.json(
      { error: "You are not an active participant in this call." },
      { status: 403, headers: NO_STORE },
    );
  }

  const access = await getConversationAccess(call.conversation_id, user.id);
  if (!access?.isMember) {
    return NextResponse.json(
      { error: "You do not have access to this call." },
      { status: 403, headers: NO_STORE },
    );
  }
  const profile = await getProfile();
  const name = profile?.display_name?.trim() || profile?.username || user.email?.split("@")[0] || "Member";
  const isModerator = participant.is_moderator || Boolean(access.isGroupAdmin);
  const token = await createCallToken({
    callId: call.id,
    roomName: call.livekit_room,
    identity: user.id,
    name,
    avatarUrl: profile?.avatar_url ?? null,
    callType: call.call_type,
    scope: call.scope,
    isModerator,
  });
  if (!token) {
    return NextResponse.json(
      { error: "Calling is not configured on this server yet." },
      { status: 503, headers: NO_STORE },
    );
  }

  const payload: CallTokenResponse = {
    token: token.token,
    serverUrl: token.serverUrl,
    roomName: call.livekit_room,
    expiresIn: token.expiresIn,
    call: {
      id: call.id,
      callType: call.call_type,
      scope: call.scope,
      conversationId: call.conversation_id,
      title: call.scope === "group" ? "Group call" : "Call",
    },
    isModerator,
  };
  return NextResponse.json(payload, { headers: NO_STORE });
}
