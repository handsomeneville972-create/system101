import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";

/**
 * GIPHY proxy for the chat picker.
 *
 * The key stays on the server. Responses are never cached, in line with the
 * GIPHY API terms: no shared database cache and no downloaded media library.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GiphySurface = "gifs" | "stickers";

/** Curated collection terms. The app never offers a free-text search. */
const CATEGORIES = {
  funny: "funny",
  reactions: "reaction",
  celebration: "celebration",
  love: "love",
  sad: "sad",
  animals: "animals",
  entertainment: "entertainment",
  everyday: "everyday",
} as const;

type CategoryKey = keyof typeof CATEGORIES;

const PAGE_SIZE = 24;

type GiphyImage = {
  url?: string;
  webp?: string;
  width?: string;
  height?: string;
};

type GiphyItem = {
  id?: string;
  title?: string;
  images?: {
    fixed_width?: GiphyImage;
    fixed_width_still?: GiphyImage;
    original?: GiphyImage;
  };
};

export type GiphyMedia = {
  id: string;
  provider: "giphy";
  surface: GiphySurface;
  /** Full animation, used in the message. */
  url: string;
  /** Small rendition for the picker grid. */
  previewUrl: string;
  width: number | null;
  height: number | null;
  title: string;
};

function numberOrNull(value: string | undefined): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
}

function toMedia(item: GiphyItem, surface: GiphySurface): GiphyMedia | null {
  const id = item.id?.trim();
  const full = item.images?.original?.url ?? item.images?.fixed_width?.url ?? "";
  const preview = item.images?.fixed_width?.url ?? full;
  if (!id || !full.startsWith("https://") || !preview.startsWith("https://")) return null;
  return {
    id,
    provider: "giphy",
    surface,
    url: full,
    previewUrl: preview,
    width: numberOrNull(item.images?.fixed_width?.width),
    height: numberOrNull(item.images?.fixed_width?.height),
    title: item.title?.trim().slice(0, 120) || "GIF",
  };
}

export async function GET(request: Request) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const key = process.env.GIPHY_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "GIFs are not available yet. Add GIPHY_API_KEY to this environment." },
      { status: 503 },
    );
  }

  const params = new URL(request.url).searchParams;
  const rawSurface = params.get("surface");
  const surface: GiphySurface = rawSurface === "stickers" ? "stickers" : "gifs";
  const rawCategory = params.get("category") ?? "";
  const category = (Object.keys(CATEGORIES) as CategoryKey[]).find((item) => item === rawCategory);
  const offset = Math.max(0, Math.min(4999, Number(params.get("offset")) || 0));

  const search = new URLSearchParams({
    api_key: key,
    limit: String(PAGE_SIZE),
    offset: String(offset),
    rating: "pg-13",
    lang: "en",
  });

  let endpoint: string;
  if (category && surface === "gifs") {
    search.set("q", CATEGORIES[category]);
    endpoint = "https://api.giphy.com/v1/gifs/search";
  } else {
    // Stickers trending is the curated shelf; it needs no query.
    endpoint = `https://api.giphy.com/v1/${surface}/trending`;
  }

  let payload: { data?: GiphyItem[]; pagination?: { total_count?: number; count?: number } };
  try {
    const response = await fetch(`${endpoint}?${search.toString()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (response.status === 429) {
      return NextResponse.json(
        { error: "Giphy is busy right now. Try again in a moment." },
        { status: 429 },
      );
    }
    if (!response.ok) {
      return NextResponse.json({ error: "Could not load media." }, { status: 502 });
    }
    payload = (await response.json()) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Could not reach Giphy." }, { status: 502 });
  }

  const seen = new Set<string>();
  const items: GiphyMedia[] = [];
  for (const item of payload.data ?? []) {
    const media = toMedia(item, surface);
    if (!media || seen.has(media.id)) continue;
    seen.add(media.id);
    items.push(media);
  }

  const total = payload.pagination?.total_count ?? 0;
  const count = payload.pagination?.count ?? items.length;

  return NextResponse.json(
    { items, nextOffset: offset + count, hasMore: count > 0 && offset + count < total },
    { headers: { "Cache-Control": "no-store" } },
  );
}
