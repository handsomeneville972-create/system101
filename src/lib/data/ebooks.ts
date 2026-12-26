import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabasePublic } from "@/lib/supabase-public";
import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { PUBLIC_FEED_CACHE, TAGS } from "@/lib/cache";
import { ebookFormatOf } from "@/lib/ebooku";

export type PriceFilter = "all" | "free" | "paid";

export type EbookListItem = {
  id: string;
  title: string;
  description: string | null;
  price_cents: number;
  currency: string;
  tags: string[] | null;
  cover_url: string | null;
  format: string | null;
  created_at: string;
  author: string | null;
  author_username: string | null;
  rating_avg: number | null;
  rating_count: number;
};

export type EbookReview = {
  id: string;
  rating: number;
  body: string | null;
  verified_purchase: boolean;
  created_at: string;
  user_id: string;
  author: string | null;
  username: string | null;
};

export type EbookDetail = EbookListItem & {
  author_bio: string | null;
  uploader_id: string | null;
  file_path: string | null;
  owned: boolean;
  is_uploader: boolean;
  saved: boolean;
  reviews: EbookReview[];
  my_review: EbookReview | null;
};

type ProfileRow = { display_name: string | null; username?: string | null };
type ProfileJoin = ProfileRow | ProfileRow[] | null;

function rowOf(p: ProfileJoin): ProfileRow | null {
  return Array.isArray(p) ? p[0] ?? null : p;
}

function nameOf(p: ProfileJoin): string | null {
  return rowOf(p)?.display_name ?? null;
}

function usernameOf(p: ProfileJoin): string | null {
  return rowOf(p)?.username ?? null;
}

async function signCovers(paths: (string | null)[]): Promise<Record<string, string>> {
  const uniq = Array.from(new Set(paths.filter((p): p is string => !!p)));
  if (uniq.length === 0) return {};
  const admin = supabaseAdmin();
  const { data } = await admin.storage.from("ebook-covers").createSignedUrls(uniq, 3600);
  const map: Record<string, string> = {};
  (data ?? []).forEach((d) => {
    if (d.signedUrl && d.path) map[d.path] = d.signedUrl;
  });
  return map;
}

function ratingOf(reviews: { rating: number }[] | null): { avg: number | null; count: number } {
  const list = reviews ?? [];
  if (list.length === 0) return { avg: null, count: 0 };
  const sum = list.reduce((acc, r) => acc + r.rating, 0);
  return { avg: Math.round((sum / list.length) * 10) / 10, count: list.length };
}

export async function listEbooks(
  filter: PriceFilter = "all",
  limit = 60,
  uploaderId?: string
): Promise<EbookListItem[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.ebooks);

  const sb = supabasePublic();
  let q = sb
    .from("ebooks")
    .select(
      "id,title,description,price_cents,currency,tags,cover_path,file_path,created_at,uploader_id,profiles!ebooks_uploader_id_fkey(display_name,username),reviews(rating)"
    )
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filter === "free") q = q.eq("price_cents", 0);
  if (filter === "paid") q = q.gt("price_cents", 0);
  if (uploaderId) q = q.eq("uploader_id", uploaderId);

  const { data } = await q;
  const rows = (data ?? []) as Record<string, unknown>[];
  const covers = await signCovers(rows.map((r) => (r.cover_path as string | null) ?? null));

  return rows.map((r) => {
    const { avg, count } = ratingOf((r.reviews as { rating: number }[] | null) ?? null);
    const coverPath = (r.cover_path as string | null) ?? null;
    return {
      id: r.id as string,
      title: r.title as string,
      description: (r.description as string | null) ?? null,
      price_cents: r.price_cents as number,
      currency: (r.currency as string) ?? "USD",
      tags: (r.tags as string[] | null) ?? null,
      cover_url: coverPath ? covers[coverPath] ?? null : null,
      format: ebookFormatOf((r.file_path as string | null) ?? null),
      created_at: r.created_at as string,
      author: nameOf(r.profiles as ProfileJoin),
      author_username: usernameOf(r.profiles as ProfileJoin),
      rating_avg: avg,
      rating_count: count,
    };
  });
}

export const ebookDetail = cache(async (id: string): Promise<EbookDetail | null> => {
  const sb = await supabaseServer();
  const { data } = await sb
    .from("ebooks")
    .select(
      "id,title,description,author_bio,price_cents,currency,tags,cover_path,file_path,uploader_id,status,created_at,profiles!ebooks_uploader_id_fkey(display_name,username),reviews(id,rating,body,verified_purchase,created_at,user_id,profiles!reviews_user_id_fkey(display_name,username))"
    )
    .eq("id", id)
    .maybeSingle();

  if (!data) return null;
  const row = data as Record<string, unknown>;
  const user = await getUser();
  const isUploader = !!user && row.uploader_id === user.id;

  let owned = (row.price_cents as number) === 0;
  let saved = false;
  if (user) {
    const [payResult, saveResult] = await Promise.all([
      owned
        ? Promise.resolve({ data: null })
        : sb
            .from("payments")
            .select("id")
            .eq("ebook_id", id)
            .eq("buyer_id", user.id)
            .eq("status", "success")
            .maybeSingle(),
      sb
        .from("ebook_saves")
        .select("ebook_id")
        .eq("ebook_id", id)
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    if (!owned) owned = Boolean(payResult.data);
    saved = !saveResult.error && Boolean(saveResult.data);
  }

  const coverPath = (row.cover_path as string | null) ?? null;
  const covers = await signCovers([coverPath]);
  const { avg, count } = ratingOf((row.reviews as { rating: number }[] | null) ?? null);

  const reviews: EbookReview[] = ((row.reviews as Record<string, unknown>[] | null) ?? [])
    .map((rv) => ({
      id: rv.id as string,
      rating: rv.rating as number,
      body: (rv.body as string | null) ?? null,
      verified_purchase: !!rv.verified_purchase,
      created_at: rv.created_at as string,
      user_id: rv.user_id as string,
      author: nameOf(rv.profiles as ProfileJoin),
      username: usernameOf(rv.profiles as ProfileJoin),
    }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

  return {
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string | null) ?? null,
    author_bio: (row.author_bio as string | null) ?? null,
    price_cents: row.price_cents as number,
    currency: (row.currency as string) ?? "USD",
    tags: (row.tags as string[] | null) ?? null,
    cover_url: coverPath ? covers[coverPath] ?? null : null,
    format: ebookFormatOf((row.file_path as string | null) ?? null),
    created_at: row.created_at as string,
    author: nameOf(row.profiles as ProfileJoin),
    author_username: usernameOf(row.profiles as ProfileJoin),
    rating_avg: avg,
    rating_count: count,
    uploader_id: (row.uploader_id as string | null) ?? null,
    file_path: (row.file_path as string | null) ?? null,
    owned,
    is_uploader: isUploader,
    saved,
    reviews,
    my_review: user ? reviews.find((r) => r.user_id === user.id) ?? null : null,
  };
});

export async function recentEbooks(limit = 3): Promise<EbookListItem[]> {
  const list = await listEbooks("all", limit);
  return list.slice(0, limit);
}


export type EbookLibraryViewer = {
  signedIn: boolean;
  savedIds: Set<string>;
  ownedIds: Set<string>;
  uploadIds: Set<string>;
  savedCount: number;
  ownedCount: number;
  uploadCount: number;
};

/** Request-scoped viewer library state for Ebooku cards, detail and right rail. */
export const ebookLibraryViewer = cache(async (): Promise<EbookLibraryViewer> => {
  const user = await getUser();
  if (!user) {
    return {
      signedIn: false,
      savedIds: new Set(),
      ownedIds: new Set(),
      uploadIds: new Set(),
      savedCount: 0,
      ownedCount: 0,
      uploadCount: 0,
    };
  }
  const sb = await supabaseServer();
  const [savesResult, paysResult, uploadsResult] = await Promise.all([
    sb.from("ebook_saves").select("ebook_id").eq("user_id", user.id),
    sb
      .from("payments")
      .select("ebook_id")
      .eq("buyer_id", user.id)
      .eq("status", "success")
      .not("ebook_id", "is", null),
    sb
      .from("ebooks")
      .select("id")
      .eq("uploader_id", user.id)
      .neq("status", "removed"),
  ]);
  const savedIds = new Set(
    savesResult.error
      ? []
      : ((savesResult.data ?? []) as { ebook_id: string }[]).map((row) => row.ebook_id),
  );
  const ownedIds = new Set(
    paysResult.error
      ? []
      : ((paysResult.data ?? []) as { ebook_id: string | null }[])
          .map((row) => row.ebook_id)
          .filter((id): id is string => Boolean(id)),
  );
  const uploadIds = new Set(
    uploadsResult.error
      ? []
      : ((uploadsResult.data ?? []) as { id: string }[]).map((row) => row.id),
  );
  return {
    signedIn: true,
    savedIds,
    ownedIds,
    uploadIds,
    savedCount: savedIds.size,
    ownedCount: ownedIds.size,
    uploadCount: uploadIds.size,
  };
});

/** Compact related books from real tags, author and recency. */
export async function relatedEbooks(
  book: Pick<EbookDetail, "id" | "tags" | "author" | "author_username" | "uploader_id">,
  limit = 4,
): Promise<EbookListItem[]> {
  const all = await listEbooks("all", 120);
  const wantedTags = new Set(
    (book.tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean),
  );
  const scored = all
    .filter((entry) => entry.id !== book.id)
    .map((entry) => {
      let score = 0;
      for (const tag of entry.tags ?? []) {
        if (wantedTags.has(tag.trim().toLowerCase())) score += 3;
      }
      if (book.author && entry.author === book.author) score += 5;
      if (
        book.author_username &&
        entry.author_username &&
        book.author_username === entry.author_username
      ) {
        score += 4;
      }
      return { entry, score };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.entry.rating_avg ?? 0) - (a.entry.rating_avg ?? 0) ||
        Date.parse(b.entry.created_at) - Date.parse(a.entry.created_at),
    )
    .slice(0, limit)
    .map(({ entry }) => entry);

  if (scored.length >= limit) return scored;
  const seen = new Set(scored.map((entry) => entry.id));
  for (const entry of all) {
    if (scored.length >= limit) break;
    if (entry.id === book.id || seen.has(entry.id)) continue;
    seen.add(entry.id);
    scored.push(entry);
  }
  return scored;
}
