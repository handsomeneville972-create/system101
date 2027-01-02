"use server";

import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { getMedia } from "@/lib/media/service";
import { isMediaId } from "@/lib/media/storage";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request): Promise<NextResponse> {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401, headers: NO_STORE });
  }

  const { searchParams } = new URL(req.url);
  const mediaId = searchParams.get("media_id") ?? "";
  if (!isMediaId(mediaId)) {
    return NextResponse.json({ error: "Invalid media id." }, { status: 400, headers: NO_STORE });
  }

  const record = await getMedia(mediaId);
  if (!record || record.owner_id !== user.id) {
    return NextResponse.json({ error: "Media not found." }, { status: 404, headers: NO_STORE });
  }

  let url: string | null = null;
  if (record.processing_status === "ready") {
    url = record.optimized_paths?.original ?? record.original_path ?? null;
  }

  return NextResponse.json(
    {
      ok: true,
      media_id: record.media_id,
      owner_id: record.owner_id,
      kind: record.kind,
      media_type: record.media_type,
      status: record.processing_status,
      error: record.processing_error,
      url,
      mime_type: record.mime_type,
      width: record.processed_width ?? record.original_width,
      height: record.processed_height ?? record.original_height,
      duration_seconds: record.duration_seconds,
      optimized_paths: record.optimized_paths ?? {},
      available_resolutions: record.available_resolutions ?? [],
      thumbnail_path: record.thumbnail_path,
      poster_path: record.poster_path,
      updated_at: record.updated_at,
    },
    { headers: NO_STORE },
  );
}
