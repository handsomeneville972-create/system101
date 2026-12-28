import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { getUser, getProfile } from "@/lib/auth";
import { livekitConfig } from "@/lib/livekit";
import { getParentAccessByRoom, roomVisibleToAccess } from "@/lib/data/chat-rooms";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase-admin";

const NO_STORE = { "Cache-Control": "no-store" };
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401, headers: NO_STORE });
  }
  const limited = rateLimit(`chat-rooms.voice.token:${user.id}`, {
    ...RATE_LIMITS.view,
    limit: 120,
  });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many voice token requests. Try again in a moment." },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }
  const config = livekitConfig();
  if (!config) {
    return NextResponse.json(
      { error: "Voice relay is not configured on this server yet." },
      { status: 503, headers: NO_STORE },
    );
  }

  let body: { roomId?: unknown };
  try {
    body = (await req.json()) as { roomId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: NO_STORE });
  }
  const roomId = String(body.roomId ?? "");
  if (!UUID_RE.test(roomId)) {
    return NextResponse.json({ error: "Room not found." }, { status: 400, headers: NO_STORE });
  }
  const found = await getParentAccessByRoom(roomId, user.id);
  if (!found) {
    return NextResponse.json({ error: "Room not found." }, { status: 404, headers: NO_STORE });
  }
  const { access, room } = found;
  if (!roomVisibleToAccess(room, access) || room.section !== "voice") {
    return NextResponse.json({ error: "Room not found." }, { status: 404, headers: NO_STORE });
  }
  if (room.status === "paused") {
    return NextResponse.json(
      { error: "This voice room is paused. Resume it before joining." },
      { status: 409, headers: NO_STORE },
    );
  }
  if (room.status !== "active") {
    return NextResponse.json({ error: "This voice room is not available." }, { status: 409, headers: NO_STORE });
  }

  const profile = await getProfile();
  const name = profile?.display_name?.trim() || profile?.username || user.email?.split("@")[0] || "Member";
  const livekitRoom = `chat_room_${room.id}`;
  const token = new AccessToken(config.apiKey, config.apiSecret, {
    identity: user.id,
    name,
    ttl: Math.max(600, config.tokenTtlSeconds),
    metadata: JSON.stringify({
      kind: "chat_room_voice",
      roomId: room.id,
      avatarUrl: profile?.avatar_url ?? null,
    }),
    attributes: {
      kind: "chat_room_voice",
      roomId: room.id,
    },
  });
  token.addGrant({
    room: livekitRoom,
    roomJoin: true,
    roomCreate: true,
    roomAdmin: false,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    canUpdateOwnMetadata: true,
  });
  const jwt = await token.toJwt();

  // Ensure presence is visible to the panel even if the token call races the join action.
  const admin = supabaseAdmin();
  await admin.from("chat_room_voice_presence").upsert(
    {
      room_id: room.id,
      user_id: user.id,
      joined_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "room_id,user_id", ignoreDuplicates: true },
  );

  return NextResponse.json(
    { token: jwt, serverUrl: config.publicUrl, roomName: livekitRoom },
    { headers: NO_STORE },
  );
}
