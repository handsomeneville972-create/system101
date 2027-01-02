"use server";

import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { confirmOriginalReceived, getMedia } from "@/lib/media/service";

const NO_STORE = { "Cache-Control": "no-store" };
const UUID_RE = /^[0-9a-fA-F-]{36}$/;

export async function POST(req: Request): Promise<NextResponse> {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401, headers: NO_STORE });
  }

  const limited = rateLimit(`media.complete:${user.id}`, {
    limit: 60,
    windowMs: 60 * 1000,
  });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again in a moment.", retry_after: limited.retryAfterSec },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  let body: { mediaId?: string };
  try {
    body = (await req.json()) as { mediaId?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: NO_STORE });
  }

  const mediaId = String(body.mediaId ?? "");
  if (!UUID_RE.test(mediaId)) {
    return NextResponse.json({ error: "Invalid media id." }, { status: 400, headers: NO_STORE });
  }

  const record = await getMedia(mediaId);
  if (!record || record.owner_id !== user.id) {
    return NextResponse.json({ error: "Media not found." }, { status: 404, headers: NO_STORE });
  }
  if (record.processing_status !== "pending") {
    return NextResponse.json(
      { ok: true, status: record.processing_status, media_id: mediaId },
      { headers: NO_STORE },
    );
  }

  try {
    await confirmOriginalReceived(mediaId);
    return NextResponse.json(
      { ok: true, status: "processing", media_id: mediaId },
      { headers: NO_STORE },
    );
  } catch (cause) {
    return NextResponse.json(
      { error: (cause as Error).message || "Could not confirm upload." },
      { status: 500, headers: NO_STORE },
    );
  }
}
