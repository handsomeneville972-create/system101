import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { verifyWebhookSignature } from "@/lib/paystack";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { TAGS } from "@/lib/cache";
import { RATE_LIMITS, rateLimit, requestIp } from "@/lib/rate-limit";
import { parseJson, readBody, tooManyRequests } from "@/lib/http";
import { logSlow } from "@/lib/monitoring";
import { campaignEndsAt, type AdBilling } from "@/lib/app-ads";
import { completeCardSetup } from "@/lib/payments";

type ChargeData = {
  id?: number;
  reference?: string;
  amount?: number;
  currency?: string;
  status?: string;
  channel?: string;
  receipt_number?: string | null;
  paid_at?: string | null;
  gateway_response?: string | null;
  message?: string | null;
  customer?: { email?: string };
  metadata?: Record<string, unknown>;
  transaction?: { reference?: string };
  transaction_reference?: string;
};

type PaystackEvent = { event: string; data: ChargeData };

export const maxDuration = 30;

const MAX_BODY_BYTES = 64 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const started = performance.now();

  const limited = rateLimit(
    `webhook.paystack:${requestIp(req.headers)}`,
    RATE_LIMITS.webhook
  );
  if (!limited.ok) return tooManyRequests(limited);

  const raw = await readBody(req, MAX_BODY_BYTES);
  if (raw === null) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413, headers: NO_STORE });
  }

  const signature = req.headers.get("x-paystack-signature");
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 401, headers: NO_STORE }
    );
  }

  const event = parseJson<PaystackEvent>(raw);
  if (!event || typeof event.event !== "string") {
    return NextResponse.json(
      { error: "Invalid payload" },
      { status: 400, headers: NO_STORE }
    );
  }

  const admin = supabaseAdmin();
  const d = event.data ?? {};
  const reference = String(d.reference ?? "");

  switch (event.event) {
    case "charge.success": {
      if (!reference) break;

      const amount = Number(d.amount ?? 0);
      const currency = String(d.currency ?? "");

      const { data: payment, error: payError } = await admin
        .from("payments")
        .select("id,amount_cents,currency,status,kind,buyer_id")
        .eq("reference", reference)
        .maybeSingle();
      if (payError) {
        console.error("paystack webhook payment read failed:", payError.message);
        return NextResponse.json(
          { error: "Database error" },
          { status: 500, headers: NO_STORE }
        );
      }

      // Unknown, failed or refunded references are acknowledged so Paystack
      // stops retrying. A settled payment may still be missing its publish
      // side effect, so duplicate charge.success deliveries are allowed
      // through to repair it.
      if (!payment || (payment.status !== "pending" && payment.status !== "success")) break;
      if (
        !currency ||
        currency !== payment.currency ||
        amount !== payment.amount_cents
      ) {
        console.warn(
          JSON.stringify({
            level: "warn",
            event: "webhook_mismatch",
            reference,
            expected: payment.amount_cents,
            received: amount,
            expectedCurrency: payment.currency,
            receivedCurrency: currency,
          })
        );
        break;
      }

      const paidAt = d.paid_at ?? new Date().toISOString();
      if (payment.status === "pending") {
        // Atomic compare-and-set: concurrent duplicate webhooks cannot both win.
        const { data: updated, error } = await admin
          .from("payments")
          .update({
            status: "success",
            channel: d.channel ?? null,
            receipt_number: d.receipt_number ?? null,
            paid_at: paidAt,
            failure_reason: null,
          })
          .eq("id", payment.id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (error) {
          console.error("paystack webhook payment update failed:", error.message);
          return NextResponse.json(
            { error: "Database error" },
            { status: 500, headers: NO_STORE }
          );
        }
        if (!updated) break;
      }

      const meta =
        d.metadata && typeof d.metadata === "object" ? d.metadata : {};
      const paymentKind = String(meta.kind ?? payment.kind ?? "");

      if (paymentKind === "card_setup") {
        // Ensure the reusable card is stored even when the shopper never
        // returns to the callback route.
        await completeCardSetup(reference).catch(() => {});
      }
      if (paymentKind === "app_listing") {
        const appId = String(meta.app_id ?? "");
        if (appId) {
          const nowIso = new Date().toISOString();
          const { data: publishedRow, error: publishError } = await admin
            .from("apps")
            .update({ status: "live_under_review", paid_at: nowIso })
            .eq("id", appId)
            .eq("status", "unpaid")
            .select("slug")
            .maybeSingle();
          if (publishError) {
            console.error("paystack webhook publish failed:", publishError.message);
            return NextResponse.json(
              { error: "Publish failed" },
              { status: 500, headers: NO_STORE }
            );
          }
          if (publishedRow) {
            revalidateTag(TAGS.apps, "max");
            revalidatePath("/apps");
            revalidatePath("/");
            if (publishedRow.slug) revalidatePath(`/apps/${publishedRow.slug}`);
            revalidatePath("/dashboard/apps");
          }
        }
      }
      if (paymentKind === "app_ad") {
        const campaignId = String(meta.campaign_id ?? "");
        if (campaignId) {
          const { data: campaign } = await admin
            .from("app_ad_campaigns")
            .select("id,billing,status")
            .eq("id", campaignId)
            .maybeSingle();
          if (campaign && campaign.status !== "active") {
            const start = new Date();
            const end = campaignEndsAt(
              campaign.billing === "yearly" ? "yearly" : "monthly",
              start
            );
            const { error: campaignError } = await admin
              .from("app_ad_campaigns")
              .update({
                status: "active",
                payment_reference: reference,
                starts_at: start.toISOString(),
                ends_at: end.toISOString(),
              })
              .eq("id", campaignId);
            if (campaignError) {
              console.error("paystack webhook campaign activation failed:", campaignError.message);
              return NextResponse.json(
                { error: "Campaign activation failed" },
                { status: 500, headers: NO_STORE }
              );
            }
            revalidatePath("/apps");
            revalidatePath("/settings");
          }
        }
      }
      if (paymentKind === "app_ad_extend") {
        const campaignId = String(meta.campaign_id ?? "");
        if (campaignId) {
          const { data: campaign } = await admin
            .from("app_ad_campaigns")
            .select("id,status,starts_at,ends_at")
            .eq("id", campaignId)
            .maybeSingle();
          if (campaign) {
            const now = new Date();
            const currentEnd = campaign.ends_at
              ? new Date(campaign.ends_at)
              : null;
            const base =
              currentEnd && currentEnd.getTime() > now.getTime()
                ? currentEnd
                : now;
            const extendBilling: AdBilling =
              meta.billing === "yearly" ? "yearly" : "monthly";
            const end = campaignEndsAt(extendBilling, base);
            const nextStatus =
              campaign.status === "paused" ? "paused" : "active";
            const { error: campaignError } = await admin
              .from("app_ad_campaigns")
              .update({
                status: nextStatus,
                starts_at: campaign.starts_at ?? now.toISOString(),
                ends_at: end.toISOString(),
              })
              .eq("id", campaignId);
            if (campaignError) {
              console.error("paystack webhook campaign extend failed:", campaignError.message);
              return NextResponse.json(
                { error: "Campaign extension failed" },
                { status: 500, headers: NO_STORE }
              );
            }
            revalidatePath("/apps");
            revalidatePath("/settings");
          }
        }
      }
      break;
    }
    case "charge.failed": {
      if (!reference) break;
      const reason =
        d.gateway_response || d.message || "Payment failed";
      const { error } = await admin
        .from("payments")
        .update({ status: "failed", failure_reason: reason })
        .eq("reference", reference)
        .eq("status", "pending");
      if (error) {
        console.error("paystack webhook fail update failed:", error.message);
        return NextResponse.json(
          { error: "Database error" },
          { status: 500, headers: NO_STORE }
        );
      }
      break;
    }
    case "charge.refunded":
    case "refund.processed": {
      const refundRef =
        reference || String(d.transaction?.reference ?? d.transaction_reference ?? "");
      if (!refundRef) break;
      const { error } = await admin
        .from("payments")
        .update({ status: "refunded" })
        .eq("reference", refundRef)
        .eq("status", "success");
      if (error) {
        console.error("paystack webhook refund update failed:", error.message);
        return NextResponse.json(
          { error: "Database error" },
          { status: 500, headers: NO_STORE }
        );
      }
      break;
    }
    case "transfer.success":
      break;
    case "transfer.failed": {
      if (!reference) break;
      await admin
        .from("payout_requests")
        .update({
          status: "requested",
          transfer_reference: null,
          transfer_code: null,
          decided_at: null,
          note: "Paystack transfer failed — review and retry.",
        })
        .eq("transfer_reference", reference)
        .eq("status", "paid");
      revalidatePath("/admin/payouts");
      revalidatePath("/dashboard/earnings");
      break;
    }
  }

  logSlow("webhook.paystack", started, { event: event.event });
  return NextResponse.json({ received: event.event }, { headers: NO_STORE });
}
