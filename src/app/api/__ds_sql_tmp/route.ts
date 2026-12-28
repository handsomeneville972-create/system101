import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// Temporary internal SQL runner for applying the reviewed chat-rooms migration.
// Removed before shipping the feature commit.
export async function POST(req: Request) {
  const secret = req.headers.get("x-ds-sql-key");
  if (secret !== "ds-rooms-migrate-9f3a2c") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const body = (await req.json()) as { sql?: string };
  const sql = String(body.sql ?? "");
  if (!sql.trim()) return NextResponse.json({ error: "empty" }, { status: 400 });
  const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!url) return NextResponse.json({ error: "no db url" }, { status: 500 });
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Client } = require("pg") as typeof import("pg");
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    const result = await client.query(sql);
    const results = Array.isArray(result) ? result.map((r) => ({ command: r.command, rowCount: r.rowCount, rows: r.rows?.slice(0, 30) })) : { command: result.command, rowCount: result.rowCount, rows: result.rows?.slice(0, 30) };
    return NextResponse.json({ ok: true, results });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  } finally {
    await client.end().catch(() => {});
  }
}
