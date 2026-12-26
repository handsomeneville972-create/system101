import { NextResponse } from "next/server";
import { Client } from "pg";
import { MIGRATION_SQL } from "./sql";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (req.headers.get("x-migrate-secret") !== "ds-apps-v3-9f4a7c2e") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const connectionString =
    process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL || "";
  if (!connectionString) {
    return NextResponse.json({ error: "No database URL" }, { status: 500 });
  }
  const cleaned = connectionString
    .replace(/([?&])sslmode=[^&]*/g, "$1")
    .replace(/[?&]$/, "");
  const client = new Client({
    connectionString: cleaned,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });
  try {
    await client.connect();
    await client.query(MIGRATION_SQL);
    const check = await client.query("select status, count(*)::int as n from public.apps group by status");
    return NextResponse.json({ ok: true, apps: check.rows });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Migration failed" },
      { status: 500 }
    );
  } finally {
    await client.end().catch(() => {});
  }
}
