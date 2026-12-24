"use server";

import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import {
  giphyIdFromUrl,
  type GiphyMedia,
  type GiphySurface,
} from "@/lib/giphy-types";

/** Not exported: "use server" files may only export async functions. */
const RECENT_LIMIT = 30;

export type RecentGiphyResult = {
  items: GiphyMedia[];
  error?: string;
};

type RecentRow = {
  attachment_path: string | null;
  attachment_width: number | null;
  attachment_height: number | null;
  body: string;
};

/**
 * The member's latest GIFs and stickers, newest first.
 *
 * The history is read straight from the messages they already sent, so it
 * works on every device, needs no extra table, no extra write and no GIPHY
 * request. Repeated media collapses to one entry.
 */
export async function recentGiphyMedia(): Promise<RecentGiphyResult> {
  const user = await getUser();
  if (!user) return { items: [], error: "Please sign in first." };

  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("messages")
    .select("attachment_path, attachment_width, attachment_height, body")
    .eq("sender_id", user.id)
    .eq("attachment_mime", "image/gif")
    .ilike("attachment_path", "https://%")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(RECENT_LIMIT * 3);

  if (error) {
    console.error("[giphy] recent read failed", error.message);
    return { items: [], error: "Could not load your recent media." };
  }

  const seen = new Set<string>();
  const items: GiphyMedia[] = [];
  for (const row of (data ?? []) as RecentRow[]) {
    const url = row.attachment_path?.trim();
    if (!url) continue;
    const id = giphyIdFromUrl(url);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const surface: GiphySurface = /\/stickers\//.test(url) ? "stickers" : "gifs";
    items.push({
      id,
      provider: "giphy",
      surface,
      url,
      previewUrl: url,
      width: row.attachment_width,
      height: row.attachment_height,
      title: row.body.trim().slice(0, 120) || "GIF",
    });
    if (items.length >= RECENT_LIMIT) break;
  }

  return { items };
}
