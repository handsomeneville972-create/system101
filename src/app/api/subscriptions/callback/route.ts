import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { completeSubscriptionPayment } from "@/lib/subscription-billing";

export const maxDuration = 30;

function redirectTo(req: Request, path: string) {
  const url = new URL(path, req.url);
  return NextResponse.redirect(url);
}

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) {
    return redirectTo(req, "/auth/sign-in?next=/subscription");
  }
  const reference = new URL(req.url).searchParams.get("reference")?.trim() ?? "";
  if (!reference) {
    return redirectTo(req, "/subscription?checkout=error");
  }
  const { data: payment } = await supabaseAdmin()
    .from("payments")
    .select("buyer_id")
    .eq("reference", reference)
    .maybeSingle();
  if (!payment || payment.buyer_id !== user.id) {
    return redirectTo(req, "/subscription?checkout=error");
  }
  const result = await completeSubscriptionPayment(reference);
  if (!result.ok) {
    return redirectTo(req, "/subscription?checkout=failed");
  }
  return redirectTo(req, "/subscription?checkout=success");
}
