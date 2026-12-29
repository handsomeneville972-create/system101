import { NextResponse } from "next/server";
import { expireAndPublishDue } from "@/lib/subscription-billing";

export const maxDuration = 60;
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503, headers: NO_STORE },
    );
  }
  const auth = req.headers.get("authorization") ?? "";
  const provided = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  try {
    const result = await expireAndPublishDue();
    return NextResponse.json({ ok: true, ...result }, { headers: NO_STORE });
  } catch (cause) {
    console.error("[cron/subscriptions] failed", cause);
    return NextResponse.json(
      { ok: false, error: "Subscription reconcile failed." },
      { status: 500, headers: NO_STORE },
    );
  }
}
