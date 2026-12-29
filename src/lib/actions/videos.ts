"use server";

import { randomUUID } from "node:crypto";
import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getViewerEntitlements, videoMaxMb, videoMaxSeconds } from "@/lib/entitlements";
import { parseMp4DurationFromUrl } from "@/lib/video-metadata";
import { resolveStorageUrl } from "@/lib/media-signing";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUCKET = "videos";

export type PrepareVideoResult =
  | { ok: true; assetId: string; path: string; token: string; maxSeconds: number; maxMb: number }
  | { ok: false; error: string };

export async function prepareVideoUpload(input: {
  fileName?: string;
  fileSize?: number;
}): Promise<PrepareVideoResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("video.prepare", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const name = String(input?.fileName ?? "").toLowerCase();
  if (!name.endsWith(".mp4") && !name.endsWith(".m4v")) {
    return { ok: false, error: "Upload an MP4 video." };
  }
  const declaredSize = Number(input?.fileSize ?? 0);
  if (!Number.isFinite(declaredSize) || declaredSize <= 0) {
    return { ok: false, error: "That video file is empty." };
  }
  const entitlements = await getViewerEntitlements(user.id);
  const maxSeconds = videoMaxSeconds(entitlements);
  const maxMb = videoMaxMb(entitlements);
  if (declaredSize > maxMb * 1024 * 1024) {
    return {
      ok: false,
      error: `Your ${entitlements.plan.name} plan allows videos up to ${maxMb} MB. Upgrade for larger uploads.`,
    };
  }
  const admin = supabaseAdmin();
  const path = `${user.id}/${randomUUID()}.mp4`;
  const { data: asset, error: insertError } = await admin
    .from("video_assets")
    .insert({ owner_id: user.id, path, mime: "video/mp4", status: "pending" })
    .select("id")
    .single();
  if (insertError || !asset?.id) {
    return { ok: false, error: "Video storage is not ready yet." };
  }
  const { data: signed, error: signError } = await admin.storage
    .from(BUCKET)
    .createSignedUploadUrl(path);
  if (signError || !signed?.token) {
    await admin.from("video_assets").delete().eq("id", asset.id);
    return { ok: false, error: "Could not prepare the video upload." };
  }
  return {
    ok: true,
    assetId: asset.id as string,
    path,
    token: signed.token,
    maxSeconds,
    maxMb,
  };
}

export type FinalizeVideoResult =
  | {
      ok: true;
      asset: {
        id: string;
        path: string;
        durationSeconds: number;
        bytes: number;
        mime: string;
      };
      maxSeconds: number;
      maxMb: number;
    }
  | { ok: false; error: string };

export async function finalizeVideoUpload(assetId: string): Promise<FinalizeVideoResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!assetId || !UUID_RE.test(assetId)) return { ok: false, error: "Video upload not found." };
  const limited = await actionRateLimit("video.finalize", user.id, {
    limit: 30,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const admin = supabaseAdmin();
  const { data: assetRow } = await admin
    .from("video_assets")
    .select("id, owner_id, path, status")
    .eq("id", assetId)
    .maybeSingle();
  if (!assetRow || assetRow.owner_id !== user.id) {
    return { ok: false, error: "Video upload not found." };
  }
  const path = String(assetRow.path);
  const fileName = path.split("/").pop() ?? "";
  const folder = path.split("/")[0] ?? user.id;
  const entitlements = await getViewerEntitlements(user.id);
  const maxSeconds = videoMaxSeconds(entitlements);
  const maxMb = videoMaxMb(entitlements);

  const cleanup = async (reason: string): Promise<FinalizeVideoResult> => {
    await admin.storage.from(BUCKET).remove([path]).catch(() => {});
    await admin.from("video_assets").update({ status: "rejected" }).eq("id", assetId);
    return { ok: false, error: reason };
  };

  const { data: listed } = await admin.storage.from(BUCKET).list(folder, {
    search: fileName,
    limit: 20,
  });
  const object = (listed ?? []).find((entry) => entry.name === fileName);
  const metadataSize = Number(
    (object as { metadata?: { size?: number } } | undefined)?.metadata?.size ?? 0,
  );
  if (!object || !Number.isFinite(metadataSize) || metadataSize <= 0) {
    return cleanup("The video upload did not finish. Try again.");
  }
  if (metadataSize > maxMb * 1024 * 1024) {
    return cleanup(
      `Your ${entitlements.plan.name} plan allows videos up to ${maxMb} MB. This file is ${Math.ceil(
        metadataSize / (1024 * 1024),
      )} MB.`,
    );
  }
  const signedUrl = await resolveStorageUrl(BUCKET, path);
  if (!signedUrl) return cleanup("Could not read the uploaded video.");
  const durationSeconds = await parseMp4DurationFromUrl(signedUrl, metadataSize);
  if (!durationSeconds || !Number.isFinite(durationSeconds)) {
    return cleanup("Could not read the video duration. Use a standard MP4 file.");
  }
  if (durationSeconds > maxSeconds + 0.5) {
    return cleanup(
      `Your ${entitlements.plan.name} plan allows videos up to ${Math.round(
        maxSeconds / 60,
      )} minutes. This video is ${Math.round(durationSeconds / 60)} minutes.`,
    );
  }
  const { error: updateError } = await admin
    .from("video_assets")
    .update({
      status: "ready",
      bytes: metadataSize,
      duration_seconds: durationSeconds,
      ready_at: new Date().toISOString(),
    })
    .eq("id", assetId)
    .eq("owner_id", user.id);
  if (updateError) return cleanup("Could not save the video details.");
  return {
    ok: true,
    asset: {
      id: assetId,
      path,
      durationSeconds,
      bytes: metadataSize,
      mime: "video/mp4",
    },
    maxSeconds,
    maxMb,
  };
}

export async function discardVideoAsset(assetId: string): Promise<{ ok: boolean }> {
  const user = await getUser();
  if (!user || !assetId || !UUID_RE.test(assetId)) return { ok: false };
  const admin = supabaseAdmin();
  const { data: asset } = await admin
    .from("video_assets")
    .select("id, owner_id, path, status")
    .eq("id", assetId)
    .maybeSingle();
  if (!asset || asset.owner_id !== user.id) return { ok: false };
  if (asset.status === "ready") {
    const { data: used } = await admin
      .from("home_posts")
      .select("id")
      .eq("video_asset_id", assetId)
      .limit(1)
      .maybeSingle();
    if (used) return { ok: false };
    const { data: scheduled } = await admin
      .from("scheduled_posts")
      .select("id")
      .eq("video_asset_id", assetId)
      .eq("status", "scheduled")
      .limit(1)
      .maybeSingle();
    if (scheduled) return { ok: false };
  }
  await admin.storage.from(BUCKET).remove([String(asset.path)]).catch(() => {});
  await admin.from("video_assets").delete().eq("id", assetId).eq("owner_id", user.id);
  return { ok: true };
}
