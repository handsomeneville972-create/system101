import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { ensureFreshGithubCaches } from "@/lib/apps-github";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: NO_STORE });
  }
  const { searchParams } = new URL(req.url);
  const ids = (searchParams.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 30);
  const rows = await ensureFreshGithubCaches(ids);
  return NextResponse.json({ apps: rows }, { headers: NO_STORE });
}
