import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { initTransaction, readPaymentConfig } from "@/lib/paystack";
import { RATE_LIMITS, rateLimit, requestIp } from "@/lib/rate-limit";
import { tooManyRequests } from "@/lib/http";

const NO_STORE = { "Cache-Control": "no-store" };

export const maxDuration = 30;

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return json({ error: "Sign in required" }, 401);
  if (!user.email) return json({ error: "Account has no email" }, 400);
  const limited = rateLimit(
    `checkout:card-setup:${requestIp(req.headers)}:${user.id}`,
    RATE_LIMITS.checkout
  );
  if (!limited.ok) return tooManyRequests(limited);

  const admin = supabaseAdmin();
  const { count } = await admin
    .from("payment_methods")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if ((count ?? 0) >= 6) {
    return json({ error: "Remove a saved card before adding another." }, 400);
  }

  let amountCents: number;
  try {
    amountCents = readPaymentConfig().cardSetupAmountCents;
  } catch (error) {
    return json({ error: (error as Error).message }, 500);
  }

  const reference = `card_${randomUUID().replace(/-/g, "")}`;
  const { data: payment, error: insertError } = await admin
    .from("payments")
    .insert({
      reference,
      buyer_id: user.id,
      amount_cents: amountCents,
      currency: "USD",
      status: "pending",
      kind: "card_setup",
      platform_fee_cents: 0,
      metadata: { kind: "card_setup" },
    })
    .select("id")
    .single();
  if (insertError || !payment) {
    return json({ error: "Could not start card setup." }, 500);
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  try {
    const data = await initTransaction({
      email: user.email,
      amountCents,
      currency: "USD",
      reference,
      callbackUrl: `${site}/api/payments/card-setup/callback`,
      metadata: {
        kind: "card_setup",
        payment_id: payment.id,
        buyer_id: user.id,
      },
    });
    return json({
      url: data.authorization_url,
      reference: data.reference,
      amountCents,
    });
  } catch (error) {
    await admin
      .from("payments")
      .update({
        status: "failed",
        failure_reason: (error as Error).message,
      })
      .eq("id", payment.id);
    return json({ error: (error as Error).message }, 500);
  }
}
