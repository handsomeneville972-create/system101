import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { completeCardSetup } from "@/lib/payments";

export const maxDuration = 30;

const NO_STORE = { "Cache-Control": "no-store" };

function settingsRedirect(origin: string, params: Record<string, string>) {
  const url = new URL("/settings", origin);
  url.searchParams.set("tab", "payments");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return NextResponse.redirect(url, { headers: NO_STORE });
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const reference =
    searchParams.get("reference") ?? searchParams.get("trxref") ?? "";
  const user = await getUser();
  if (!user) {
    const next = new URL("/auth/sign-in", origin);
    next.searchParams.set("next", "/settings?tab=payments");
    return NextResponse.redirect(next, { headers: NO_STORE });
  }
  if (!reference) return settingsRedirect(origin, { card: "failed" });

  const { data: payment } = await supabaseAdmin()
    .from("payments")
    .select("id, buyer_id, kind")
    .eq("reference", reference)
    .maybeSingle();
  if (
    !payment ||
    payment.buyer_id !== user.id ||
    payment.kind !== "card_setup"
  ) {
    return settingsRedirect(origin, { card: "failed" });
  }

  const result = await completeCardSetup(reference);
  if (!result.ok) {
    return settingsRedirect(origin, { card: "failed" });
  }
  revalidatePath("/settings");
  return settingsRedirect(origin, { card: "added" });
}
