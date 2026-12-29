import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { pickWeightedAd, type AdBilling, type AdCampaignRecord, type AdPlacement, type AdTierId } from "@/lib/app-ads";
export type { AdCampaignRecord } from "@/lib/app-ads";

export type ActiveAdCampaign = Pick<
  AdCampaignRecord,
  | "id"
  | "tier"
  | "brand_name"
  | "pitch"
  | "cta"
  | "destination_url"
  | "video_url"
  | "placements"
  | "ends_at"
>;

function normalize(row: Record<string, unknown>): Omit<AdCampaignRecord, "impressions" | "clicks"> {
  return {
    id: row.id as string,
    owner_id: row.owner_id as string,
    tier: row.tier as AdTierId,
    billing: row.billing as AdBilling,
    price_kes_cents: Number(row.price_kes_cents ?? 0),
    brand_name: row.brand_name as string,
    pitch: row.pitch as string,
    cta: (row.cta as string | null) ?? "Learn more",
    destination_url: row.destination_url as string,
    video_url: (row.video_url as string | null) ?? null,
    placements: ((row.placements as string[] | null) ?? ["in-list"]) as AdPlacement[],
    status: row.status as AdCampaignRecord["status"],
    payment_reference: (row.payment_reference as string | null) ?? null,
    starts_at: (row.starts_at as string | null) ?? null,
    ends_at: (row.ends_at as string | null) ?? null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

function eventStats(
  events: { campaign_id: string; kind: string }[],
): Map<string, { impressions: number; clicks: number }> {
  const map = new Map<string, { impressions: number; clicks: number }>();
  for (const event of events) {
    const current = map.get(event.campaign_id) ?? { impressions: 0, clicks: 0 };
    if (event.kind === "impression") current.impressions += 1;
    if (event.kind === "click") current.clicks += 1;
    map.set(event.campaign_id, current);
  }
  return map;
}

/** Advertiser dashboard: own campaigns with real impression/click counts. */
export async function listMyCampaigns(): Promise<AdCampaignRecord[]> {
  const user = await getUser();
  if (!user) return [];
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("app_ad_campaigns")
    .select(
      "id,owner_id,tier,billing,price_kes_cents,brand_name,pitch,cta,destination_url,video_url,placements,status,payment_reference,starts_at,ends_at,created_at,updated_at",
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as Record<string, unknown>[];
  const ids = rows.map((row) => row.id as string);
  let stats = new Map<string, { impressions: number; clicks: number }>();
  if (ids.length > 0) {
    const { data: events } = await admin
      .from("app_ad_events")
      .select("campaign_id,kind")
      .in("campaign_id", ids);
    stats = eventStats((events ?? []) as { campaign_id: string; kind: string }[]);
  }
  return rows.map((row) => {
    const base = normalize(row);
    const count = stats.get(base.id) ?? { impressions: 0, clicks: 0 };
    return { ...base, ...count };
  });
}

/** Active campaigns eligible for a placement (Apps directory card or Home video). */
export async function listActiveCampaigns(
  placement: AdPlacement = "in-list",
): Promise<ActiveAdCampaign[]> {
  const admin = supabaseAdmin();
  const nowIso = new Date().toISOString();
  const { data } = await admin
    .from("app_ad_campaigns")
    .select("id,tier,brand_name,pitch,cta,destination_url,video_url,placements,ends_at,status,starts_at")
    .eq("status", "active")
    .lte("starts_at", nowIso)
    .order("created_at", { ascending: false })
    .limit(30);
  const rows = (data ?? []) as Record<string, unknown>[];
  const active = rows.filter(
    (row) =>
      (!row.ends_at || String(row.ends_at) > nowIso) &&
      ((row.placements as string[] | null) ?? ["in-list"]).includes(placement) &&
      (placement !== "home-video" || Boolean(row.video_url)),
  );
  const expired = rows.filter((row) => row.ends_at && String(row.ends_at) <= nowIso);
  if (expired.length > 0) {
    await admin
      .from("app_ad_campaigns")
      .update({ status: "expired" })
      .in("id", expired.map((row) => row.id as string))
      .eq("status", "active");
  }
  return active.map((row) => ({
    id: row.id as string,
    tier: row.tier as AdTierId,
    brand_name: row.brand_name as string,
    pitch: row.pitch as string,
    cta: (row.cta as string | null) ?? "Learn more",
    destination_url: row.destination_url as string,
    video_url: (row.video_url as string | null) ?? null,
    placements: ((row.placements as string[] | null) ?? ["in-list"]) as AdPlacement[],
    ends_at: (row.ends_at as string | null) ?? null,
  }));
}

export async function listActiveHomeVideoCampaigns(): Promise<ActiveAdCampaign[]> {
  return listActiveCampaigns("home-video");
}

/** One weighted Home feed video campaign for the current UTC day. */
export async function activeHomeVideoAd(): Promise<ActiveAdCampaign | null> {
  const campaigns = await listActiveCampaigns("home-video");
  return pickWeightedAd(campaigns, Math.floor(Date.now() / 86_400_000));
}

export async function myCampaignsForServer(): Promise<AdCampaignRecord[]> {
  const sb = await supabaseServer();
  const user = await getUser();
  if (!user) return [];
  const { data } = await sb
    .from("app_ad_campaigns")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    ...normalize(row),
    impressions: 0,
    clicks: 0,
  }));
}
