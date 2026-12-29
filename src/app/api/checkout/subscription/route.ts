import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { createSubscriptionCheckout } from "@/lib/subscription-billing";
import type { BillingInterval } from "@/lib/subscription-types";

export const maxDuration = 30;
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401, headers: NO_STORE });
  }
  const limited = await actionRateLimit("subscription.checkout.api", user.id, {
    limit: 20,
    windowMs: 10 * 60_000,
  });
  if (limited) {
    return NextResponse.json({ ok: false, error: limited }, { status: 429, headers: NO_STORE });
  }
  const body = (await req.json().catch(() => null)) as
    | { planCode?: unknown; interval?: unknown }
    | null;
  const planCode = typeof body?.planCode === "string" ? body.planCode : "";
  const interval = body?.interval === "annual" ? "annual" : body?.interval === "monthly" ? "monthly" : null;
  if (!planCode || !interval) {
    return NextResponse.json(
      { ok: false, error: "Choose a plan and billing interval." },
      { status: 400, headers: NO_STORE },
    );
  }
  const result = await createSubscriptionCheckout({
    userId: user.id,
    email: user.email,
    planCode,
    interval: interval as BillingInterval,
  });
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error, mode: result.mode ?? null },
      { status: result.mode === "not_configured" ? 503 : 400, headers: NO_STORE },
    );
  }
  return NextResponse.json(
    { ok: true, authorizationUrl: result.authorizationUrl, reference: result.reference },
    { headers: NO_STORE },
  );
}
