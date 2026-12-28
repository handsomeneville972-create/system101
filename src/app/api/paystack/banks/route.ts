import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { listPaystackBanks } from "@/lib/paystack";

export const maxDuration = 15;

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in required" },
      { status: 401, headers: NO_STORE }
    );
  }
  const { searchParams } = new URL(req.url);
  const country = (searchParams.get("country") ?? "KE").toUpperCase();
  const currency = (searchParams.get("currency") ?? "USD").toUpperCase();
  if (!["KE", "NG", "GH", "ZA"].includes(country)) {
    return NextResponse.json(
      { error: "Unsupported country" },
      { status: 400, headers: NO_STORE }
    );
  }
  try {
    const banks = await listPaystackBanks({ country, currency });
    const seen = new Set<string>();
    const rows = (banks ?? [])
      .filter((bank) => bank && bank.code && bank.name)
      .filter((bank) => {
        const key = `${bank.code}:${bank.currency}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((bank) => ({
        name: bank.name,
        code: bank.code,
        currency: bank.currency,
        type: bank.type,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return NextResponse.json({ banks: rows }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: "Could not load banks" },
      { status: 502, headers: NO_STORE }
    );
  }
}
