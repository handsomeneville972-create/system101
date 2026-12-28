import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { DEFAULT_PREFERENCES, getUserPreferences } from "@/lib/data/settings";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ preferences: DEFAULT_PREFERENCES }, { headers: NO_STORE });
  }
  const preferences = await getUserPreferences(user.id);
  return NextResponse.json({ preferences }, { headers: NO_STORE });
}
