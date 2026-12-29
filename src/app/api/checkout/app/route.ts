import { NextResponse } from "next/server";

export const maxDuration = 15;
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST() {
  return NextResponse.json(
    { error: "App listings are free. No payment is required to submit an app." },
    { status: 400, headers: NO_STORE },
  );
}
