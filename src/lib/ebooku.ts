import type { EbookListItem } from "@/lib/data/ebooks";

export type EbookTagCount = {
  tag: string;
  count: number;
};

export type EbookQuery = {
  q?: string;
  price?: string;
  tag?: string;
  view?: string;
};

export function ebookFormatOf(path: string | null | undefined): string | null {
  const ext = path?.split(".").pop()?.trim().toUpperCase();
  if (!ext) return null;
  return ext === "PDF" || ext === "EPUB" ? ext : ext.slice(0, 8);
}

export function formatBookPrice(cents: number): string {
  return cents === 0 ? "Free" : `$${(cents / 100).toFixed(2)}`;
}

export function collectEbookTags(books: Pick<EbookListItem, "tags">[]): EbookTagCount[] {
  const counts = new Map<string, { tag: string; count: number }>();
  for (const book of books) {
    const seen = new Set<string>();
    for (const raw of book.tags ?? []) {
      const tag = raw.trim();
      if (!tag) continue;
      const key = tag.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const current = counts.get(key);
      if (current) current.count += 1;
      else counts.set(key, { tag, count: 1 });
    }
  }
  return Array.from(counts.values()).sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag),
  );
}

export function topRatedEbooks(books: EbookListItem[], limit = 8): EbookListItem[] {
  return books
    .filter((book) => book.rating_count > 0 && book.rating_avg !== null)
    .sort(
      (a, b) =>
        (b.rating_avg ?? 0) - (a.rating_avg ?? 0) ||
        b.rating_count - a.rating_count,
    )
    .slice(0, limit);
}

export function filterEbooks(books: EbookListItem[], query: EbookQuery): EbookListItem[] {
  const q = query.q?.trim().toLowerCase() ?? "";
  const price = query.price === "free" || query.price === "paid" ? query.price : "";
  const tag = query.tag?.trim().toLowerCase() ?? "";
  const view = query.view === "top" || query.view === "new" ? query.view : "";

  const scored = books
    .filter((book) => {
      if (price === "free" && book.price_cents !== 0) return false;
      if (price === "paid" && book.price_cents <= 0) return false;
      if (
        tag &&
        !(book.tags ?? []).some((entry) => entry.trim().toLowerCase() === tag)
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        book.title,
        book.author ?? "",
        book.description ?? "",
        ...(book.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return q
        .split(/\s+/)
        .filter(Boolean)
        .every((token) => haystack.includes(token));
    })
    .map((book) => {
      let score = 0;
      if (q) {
        const title = book.title.toLowerCase();
        if (title === q) score += 30;
        if (title.startsWith(q)) score += 16;
        if (title.includes(q)) score += 10;
        if ((book.author ?? "").toLowerCase().includes(q)) score += 8;
        if ((book.tags ?? []).some((entry) => entry.toLowerCase().includes(q))) score += 6;
      }
      return { book, score };
    });

  if (q) {
    scored.sort(
      (a, b) =>
        b.score - a.score ||
        (b.book.rating_avg ?? 0) - (a.book.rating_avg ?? 0) ||
        Date.parse(b.book.created_at) - Date.parse(a.book.created_at),
    );
  } else if (view === "top") {
    scored.sort(
      (a, b) =>
        (b.book.rating_avg ?? 0) - (a.book.rating_avg ?? 0) ||
        b.book.rating_count - a.book.rating_count ||
        Date.parse(b.book.created_at) - Date.parse(a.book.created_at),
    );
  } else {
    scored.sort(
      (a, b) => Date.parse(b.book.created_at) - Date.parse(a.book.created_at),
    );
  }

  return scored.map((entry) => entry.book);
}
