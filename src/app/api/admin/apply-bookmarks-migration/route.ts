import { NextResponse } from "next/server";
import { Client } from "pg";
import { MIGRATION_SQL } from "./sql";

export const maxDuration = 60;

export async function POST(req: Request) {
  if (req.headers.get("x-migrate-secret") !== "ds-bookmarks-v1-7c3e9a1b") {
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
    const check = await client.query(
      "select table_name from information_schema.tables where table_schema = 'public' and table_name in ('home_post_saves','ebook_saves') order by table_name"
    );
    return NextResponse.json({ ok: true, tables: check.rows });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Migration failed" },
      { status: 500 }
    );
  } finally {
    await client.end().catch(() => {});
  }
}
