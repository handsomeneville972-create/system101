import "server-only";

import {
  AccessToken,
  RoomServiceClient,
  WebhookReceiver,
  type WebhookEvent,
} from "livekit-server-sdk";
import type { CallScope, CallType } from "@/lib/calls";

export type LiveKitConfig = {
  url: string;
  publicUrl: string;
  apiKey: string;
  apiSecret: string;
  maxParticipants: number;
  tokenTtlSeconds: number;
};

function clampInt(value: string | undefined, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, Math.round(parsed)));
}

/**
 * LiveKit server credentials stay server-side only. Browser clients receive a
 * short-lived room token from /api/calls/token, never the API secret.
 */
export function livekitConfig(): LiveKitConfig | null {
  const rawUrl = process.env.LIVEKIT_URL?.trim();
  const apiKey = process.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = process.env.LIVEKIT_API_SECRET?.trim();
  if (!rawUrl || !apiKey || !apiSecret) return null;

  const publicUrl = rawUrl
    .replace(/^http:\/\//i, "ws://")
    .replace(/^https:\/\//i, "wss://");
  const url = /^(ws|wss):\/\//i.test(publicUrl)
    ? publicUrl
    : `wss://${publicUrl}`;
  return {
    url,
    publicUrl: url,
    apiKey,
    apiSecret,
    maxParticipants: clampInt(process.env.LIVEKIT_MAX_PARTICIPANTS, 16, 2, 100),
    tokenTtlSeconds: clampInt(process.env.LIVEKIT_TOKEN_TTL_SECONDS, 300, 30, 3600),
  };
}

export function livekitRoomServiceHost(url: string): string {
  return url.replace(/^ws:\/\//i, "http://").replace(/^wss:\/\//i, "https://");
}

export async function createCallToken(input: {
  callId: string;
  roomName: string;
  identity: string;
  name: string;
  avatarUrl?: string | null;
  callType: CallType;
  scope: CallScope;
  isModerator: boolean;
}): Promise<{ token: string; serverUrl: string; expiresIn: number } | null> {
  const config = livekitConfig();
  if (!config) return null;

  const token = new AccessToken(config.apiKey, config.apiSecret, {
    identity: input.identity,
    name: input.name,
    ttl: config.tokenTtlSeconds,
    metadata: JSON.stringify({
      callId: input.callId,
      avatarUrl: input.avatarUrl ?? null,
      callType: input.callType,
      scope: input.scope,
    }),
    attributes: {
      callId: input.callId,
      callType: input.callType,
      scope: input.scope,
      role: input.isModerator ? "moderator" : "participant",
    },
  });
  token.addGrant({
    room: input.roomName,
    roomJoin: true,
    roomCreate: true,
    roomAdmin: input.isModerator,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    canUpdateOwnMetadata: true,
  });
  return {
    token: await token.toJwt(),
    serverUrl: config.publicUrl,
    expiresIn: config.tokenTtlSeconds,
  };
}

export async function verifyCallWebhook(
  rawBody: string,
  authHeader: string | null,
): Promise<WebhookEvent | null> {
  const config = livekitConfig();
  if (!config || !authHeader) return null;
  try {
    const receiver = new WebhookReceiver(config.apiKey, config.apiSecret);
    return await receiver.receive(rawBody, authHeader);
  } catch {
    return null;
  }
}

export async function createLiveKitRoom(roomName: string): Promise<void> {
  const config = livekitConfig();
  if (!config) return;
  try {
    const rooms = new RoomServiceClient(
      livekitRoomServiceHost(config.url),
      config.apiKey,
      config.apiSecret,
    );
    await rooms.createRoom({
      name: roomName,
      maxParticipants: config.maxParticipants,
      emptyTimeout: 120,
      departureTimeout: 20,
    });
  } catch (error) {
    // Room auto-creation on first join remains the fallback.
    console.warn("LiveKit createRoom skipped:", error instanceof Error ? error.message : error);
  }
}

export async function removeLiveKitParticipant(
  roomName: string,
  identity: string,
): Promise<void> {
  const config = livekitConfig();
  if (!config) return;
  try {
    const rooms = new RoomServiceClient(
      livekitRoomServiceHost(config.url),
      config.apiKey,
      config.apiSecret,
    );
    await rooms.removeParticipant(roomName, identity);
  } catch {
    // Token endpoint + participant status still block re-entry.
  }
}

export async function deleteLiveKitRoom(roomName: string): Promise<void> {
  const config = livekitConfig();
  if (!config) return;
  try {
    const rooms = new RoomServiceClient(
      livekitRoomServiceHost(config.url),
      config.apiKey,
      config.apiSecret,
    );
    await rooms.deleteRoom(roomName);
  } catch {
    // The call row is already ended; LiveKit will close the empty room.
  }
}
