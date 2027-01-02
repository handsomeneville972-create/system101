"use server";

import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { prepareUpload } from "@/lib/media/service";
import { validateImageInput, validateVideoInput } from "@/lib/media/validation";
import { extOf, mimeForExt, stagingPath } from "@/lib/media/storage";
import { MAX_BYTES_BY_KIND, type MediaKind } from "@/lib/media/types";
import { randomUUID } from "node:crypto";

const UUID_RE = /^[0-9a-fA-F-]{36}$/;
const NO_STORE = { "Cache-Control": "no-store" };

/** Kinds the public API accepts for direct client uploads. */
const ACCEPTED_KINDS: MediaKind[] = [
  "avatar",
  "group_avatar",
  "group_banner",
  "feed",
  "feed_thumbnail",
  "chat",
  "story",
  "attachment",
];

function isAcceptedKind(kind: string): kind is MediaKind {
  return ACCEPTED_KINDS.includes(kind as MediaKind);
}

async function headBytesFromFile(file: File): Promise<Uint8Array> {
  const slice = file.slice(0, 64 * 1024);
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

export async function POST(req: Request): Promise<NextResponse> {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401, headers: NO_STORE });
  }

  const limited = rateLimit(`media.prepare:${user.id}`, {
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many upload requests. Try again in a moment.", retry_after: limited.retryAfterSec },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  let body: { kind?: string; mime?: string; size?: number; fileName?: string; mediaType?: string };
  try {
    body = (await req.json()) as { kind?: string; mime?: string; size?: number; fileName?: string; mediaType?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: NO_STORE });
  }

  const { kind: rawKind, mime, size, fileName, mediaType } = body;
  const kind = rawKind ?? "";
  if (!isAcceptedKind(kind)) {
    return NextResponse.json({ error: "Unsupported media kind." }, { status: 400, headers: NO_STORE });
  }

  const declaredSize = Number(size ?? 0);
  if (!Number.isFinite(declaredSize) || declaredSize <= 0) {
    return NextResponse.json({ error: "File size is required." }, { status: 400, headers: NO_STORE });
  }

  const maxBytes = MAX_BYTES_BY_KIND[kind as MediaKind];
  if (!Number.isFinite(maxBytes) || declaredSize > maxBytes || maxBytes <= 0) {
    return NextResponse.json(
      { error: `File exceeds the ${kind} size limit.` },
      { status: 400, headers: NO_STORE },
    );
  }

  const mediaTypeNorm = mediaType === "video" ? "video" : "image";
  const ext = extOf(fileName ?? "upload") || (mime?.split("/")[1] ?? "bin");
  const resolvedMime = mime || mimeForExt(ext);

  // The client sends the actual file head for signature validation when it
  // calls prepare. To keep the API stateless, validation of the real bytes
  // happens in the worker after the file lands. Here we enforce size/kind and
  // reserve the media row + job + signed upload URL.

  const admin = supabaseAdmin();
  try {
    const prepared = await prepareUpload({
      ownerId: user.id,
      kind,
      mediaType: mediaTypeNorm,
      mime: resolvedMime,
      ext,
      size: declaredSize,
    });

    return NextResponse.json(
      {
        ok: true,
        media_id: prepared.media_id,
        job_id: prepared.job_id,
        upload_path: prepared.upload_path,
        upload_token: prepared.upload_token,
        bucket: prepared.bucket,
        expires_in: 3600,
      },
      { headers: NO_STORE },
    );
  } catch (cause) {
    return NextResponse.json(
      { error: (cause as Error).message || "Could not prepare upload." },
      { status: 500, headers: NO_STORE },
    );
  }
}
