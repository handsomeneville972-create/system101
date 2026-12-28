import { NextResponse } from "next/server";

export const maxDuration = 60;

// Temporary internal SQL runner for applying the reviewed chat-rooms migration.
// Removed before shipping the feature commit.
export async function POST(req: Request) {
  try {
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
    const { Client } = require("pg") as {
      Client: new (config: Record<string, unknown>) => {
        connect: () => Promise<void>;
        query: (sql: string) => Promise<unknown>;
        end: () => Promise<void>;
      };
    };
    if (!Client) return NextResponse.json({ error: "no pg client" }, { status: 500 });
    const client = new Client({ connectionString: url.replace(/([?&])sslmode=[^&]+(&|$)/, "$1").replace(/[?&]$/, ""), ssl: { rejectUnauthorized: false } });
    await client.connect();
    try {
      const result = await client.query(sql);
      const list = Array.isArray(result) ? result : [result];
      return NextResponse.json({ ok: true, results: list.map((r) => ({ command: (r as { command?: string }).command, rowCount: (r as { rowCount?: number }).rowCount, rows: (r as { rows?: unknown[] }).rows?.slice(0, 30) })) });
    } finally {
      await client.end().catch(() => {});
    }
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.stack ?? error.message : String(error) }, { status: 500 });
  }
}
