import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { initTransaction } from "@/lib/paystack";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { RATE_LIMITS, rateLimit, requestIp } from "@/lib/rate-limit";
import { parseJson, readBody, tooManyRequests } from "@/lib/http";
import { logSlow } from "@/lib/monitoring";
import { adPriceKesCents, adTier, type AdBilling } from "@/lib/app-ads";

const MAX_BODY_BYTES = 8 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

export const maxDuration = 30;

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function clean(value: unknown, max: number) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function validHttps(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const started = performance.now();
  const user = await getUser();
  if (!user) return json({ error: "Sign in required" }, 401);
  const limited = rateLimit(`checkout:ad:${requestIp(req.headers)}:${user.id}`, RATE_LIMITS.checkout);
  if (!limited.ok) return tooManyRequests(limited);
  if (!user.email) return json({ error: "Account has no email" }, 400);

  const raw = await readBody(req, MAX_BODY_BYTES);
  if (raw === null) return json({ error: "Payload too large" }, 413);
  const body = parseJson<Record<string, unknown>>(raw);
  if (!body) return json({ error: "Invalid request" }, 400);

  const billing = clean(body.billing, 20) as AdBilling;
  if (billing !== "monthly" && billing !== "yearly") {
    return json({ error: "Choose a valid billing period." }, 400);
  }
  const admin = supabaseAdmin();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  // Prepaid extension/top-up for an existing campaign.
  const extendId = clean(body.campaignId, 64);
  if (extendId) {
    const { data: existing } = await admin
      .from("app_ad_campaigns")
      .select("id, owner_id, tier, status")
      .eq("id", extendId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (!existing) return json({ error: "Campaign not found." }, 404);
    if (existing.status === "pending_payment") {
      return json({ error: "Finish the original payment before extending." }, 400);
    }
    const tier = adTier(String(existing.tier));
    if (!tier) return json({ error: "Campaign tier is invalid." }, 400);
    const price = adPriceKesCents(tier.id, billing);
    const reference = `ade_${randomUUID().replace(/-/g, "")}`;
    const { error: paymentError } = await admin.from("payments").insert({
      reference,
      app_id: null,
      buyer_id: user.id,
      campaign_id: existing.id,
      amount_cents: price,
      currency: "KES",
      status: "pending",
      kind: "app_ad_extend",
      platform_fee_cents: price,
      metadata: { kind: "app_ad_extend", campaign_id: existing.id, billing },
    });
    if (paymentError) return json({ error: "Could not start checkout." }, 500);
    try {
      const data = await initTransaction({
        email: user.email,
        amountCents: price,
        currency: "KES",
        reference,
        callbackUrl: `${site}/settings?tab=ads&extended=1`,
        metadata: {
          kind: "app_ad_extend",
          campaign_id: existing.id,
          buyer_id: user.id,
          tier: tier.id,
          billing,
        },
      });
      logSlow("checkout.app-ad-extend", started);
      return json({ url: data.authorization_url, reference: data.reference, campaignId: existing.id });
    } catch (error) {
      await admin.from("payments").update({ status: "failed" }).eq("reference", reference);
      return json({ error: (error as Error).message }, 500);
    }
  }

  const tier = adTier(clean(body.tier, 20));
  if (!tier) {
    return json({ error: "Choose a valid plan and billing period." }, 400);
  }
  const placement = clean(body.placement, 20) === "home-video" ? "home-video" : "in-list";
  const brandName = clean(body.brandName, 80);
  const pitch = clean(body.pitch, 220);
  const cta = clean(body.cta, 40) || "Learn more";
  const destinationUrl = clean(body.destinationUrl, 500);
  const videoUrl = clean(body.videoUrl, 1000);
  if (!brandName) return json({ error: "Brand name is required." }, 400);
  if (!pitch) return json({ error: "Ad pitch is required." }, 400);
  if (!validHttps(destinationUrl)) {
    return json({ error: "Destination URL must be a valid https:// link." }, 400);
  }
  if (placement === "home-video" && !validHttps(videoUrl)) {
    return json({ error: "A valid https:// video URL is required for Home feed video ads." }, 400);
  }

  const price = adPriceKesCents(tier.id, billing);
  const reference = `ad_${randomUUID().replace(/-/g, "")}`;

  const { data: campaign, error: campaignError } = await admin
    .from("app_ad_campaigns")
    .insert({
      owner_id: user.id,
      tier: tier.id,
      billing,
      price_kes_cents: price,
      brand_name: brandName,
      pitch,
      cta,
      destination_url: destinationUrl,
      video_url: placement === "home-video" ? videoUrl : null,
      placements: [placement],
      status: "pending_payment",
      payment_reference: reference,
    })
    .select("id")
    .single();
  if (campaignError || !campaign) {
    return json({ error: "Could not create campaign." }, 500);
  }

  const { error: paymentError } = await admin.from("payments").insert({
    reference,
    app_id: null,
    buyer_id: user.id,
    campaign_id: campaign.id,
    amount_cents: price,
    currency: "KES",
    status: "pending",
    kind: "app_ad",
    platform_fee_cents: price,
    metadata: { kind: "app_ad", campaign_id: campaign.id, billing, tier: tier.id, placement },
  });
  if (paymentError) {
    await admin.from("app_ad_campaigns").delete().eq("id", campaign.id);
    return json({ error: "Could not start checkout." }, 500);
  }

  try {
    const data = await initTransaction({
      email: user.email,
      amountCents: price,
      currency: "KES",
      reference,
      callbackUrl: `${site}/apps?tab=advertise&campaign=${campaign.id}`,
      metadata: {
        kind: "app_ad",
        campaign_id: campaign.id,
        buyer_id: user.id,
        tier: tier.id,
        billing,
        placement,
      },
    });
    logSlow("checkout.app-ad", started);
    return json({ url: data.authorization_url, reference: data.reference, campaignId: campaign.id });
  } catch (error) {
    await admin.from("payments").update({ status: "failed" }).eq("reference", reference);
    return json({ error: (error as Error).message }, 500);
  }
}
