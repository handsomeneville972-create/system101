import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { parseJson, readBody, tooManyRequests } from "@/lib/http";
import { rateLimit, requestIp, RATE_LIMITS } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 4 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(req: Request) {
  const limited = rateLimit(`ads:event:${requestIp(req.headers)}`, RATE_LIMITS.click);
  if (!limited.ok) return tooManyRequests(limited);

  const raw = await readBody(req, MAX_BODY_BYTES);
  if (raw === null) return json({ error: "Payload too large" }, 413);
  const body = parseJson<{ campaignId?: unknown; kind?: unknown; placement?: unknown }>(raw);
  if (!body) return json({ error: "Invalid payload" }, 400);
  const campaignId = String(body.campaignId ?? "");
  const kind = body.kind === "click" ? "click" : body.kind === "impression" ? "impression" : "";
  const placement = body.placement === "home-video" ? "home-video" : "in-list";
  if (!campaignId || !kind) return json({ error: "Missing campaign event" }, 400);

  const admin = supabaseAdmin();
  const { data: campaign } = await admin
    .from("app_ad_campaigns")
    .select("id,status,starts_at,ends_at,destination_url,placements,video_url")
    .eq("id", campaignId)
    .maybeSingle();
  if (!campaign || campaign.status !== "active") {
    return json({ error: "Campaign is not active" }, 404);
  }
  const allowedPlacements = (campaign.placements as string[] | null) ?? ["in-list"];
  if (!allowedPlacements.includes(placement)) {
    return json({ error: "Campaign is not enabled for this placement" }, 400);
  }
  if (placement === "home-video" && !campaign.video_url) {
    return json({ error: "Campaign has no video" }, 400);
  }
  const now = Date.now();
  if (campaign.starts_at && Date.parse(campaign.starts_at) > now) {
    return json({ error: "Campaign has not started" }, 400);
  }
  if (campaign.ends_at && Date.parse(campaign.ends_at) <= now) {
    await admin.from("app_ad_campaigns").update({ status: "expired" }).eq("id", campaignId);
    return json({ error: "Campaign expired" }, 400);
  }

  const ip = requestIp(req.headers);
  const ua = req.headers.get("user-agent") ?? "";
  const salt = process.env.ANALYTICS_SALT ?? "desystem-ads";
  const visitor = createHash("sha256").update(`${ip}|${ua}|${salt}`).digest("hex").slice(0, 32);
  const day = new Date().toISOString().slice(0, 10);
  const dedupeKey = `${campaignId}:${placement}:${kind}:${visitor}:${day}`;

  const { error } = await admin.from("app_ad_events").insert({
    campaign_id: campaignId,
    placement,
    kind,
    visitor_hash: visitor,
    dedupe_key: dedupeKey,
  });
  if (error && error.code !== "23505") {
    return json({ error: "Could not record event" }, 500);
  }
  return json({ ok: true, destination: kind === "click" ? campaign.destination_url : undefined });
}
