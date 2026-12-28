import Link from "next/link";
import {
  BookOpen,
  Bookmark,
  FolderOpen,
  Search,
  Star,
  Upload,
} from "lucide-react";
import { Stars } from "@/components/ui/stars";
import { topRatedEbooks, type EbookTagCount } from "@/lib/ebooku";
import type { EbookLibraryViewer, EbookListItem } from "@/lib/data/ebooks";

export function EbookRightRail({
  books,
  tags,
  viewer,
}: {
  books: EbookListItem[];
  tags: EbookTagCount[];
  viewer: EbookLibraryViewer;
}) {
  const topRated = topRatedEbooks(books, 4);

  return (
    <aside
      aria-label="Shelf search and library"
      className="hidden lg:block w-[350px] shrink-0 pl-7 py-3"
    >
      <div className="sticky top-0 flex flex-col gap-4">
        <form action="/ebooku" className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500"
            aria-hidden
          />
          <input
            type="search"
            name="q"
            aria-label="Search books"
            placeholder="Search books, authors, tags"
            className="h-11 w-full rounded-full border border-neutral-800 bg-neutral-950 pl-11 pr-4 text-[14px] text-zinc-100 outline-none placeholder:text-neutral-500 focus:border-sky-500"
          />
        </form>

        <div className="flex items-center justify-between px-1">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">
            Your library
          </h2>
          <span className="text-[11px] font-semibold text-zinc-600">
            {viewer.signedIn ? "Member" : "Guest"}
          </span>
        </div>

        <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-2">
          <Link
            href="/bookmarks?type=books"
            className="flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition hover:bg-neutral-900"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-200">
              <Bookmark size={15} aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-[13px] font-bold text-white">
              Saved books
            </span>
            <span className="text-[12px] font-semibold text-zinc-500">
              {viewer.savedCount}
            </span>
          </Link>
          <Link
            href="/ebooku?view=owned"
            className="flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition hover:bg-neutral-900"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-200">
              <FolderOpen size={15} aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-[13px] font-bold text-white">
              Owned books
            </span>
            <span className="text-[12px] font-semibold text-zinc-500">
              {viewer.ownedCount}
            </span>
          </Link>
          <Link
            href="/ebooku?view=uploads"
            className="flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition hover:bg-neutral-900"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-200">
              <Upload size={15} aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-[13px] font-bold text-white">
              Your uploads
            </span>
            <span className="text-[12px] font-semibold text-zinc-500">
              {viewer.uploadCount}
            </span>
          </Link>
          <Link
            href="/ebooku/upload"
            className="mt-1.5 flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
          >
            <Upload size={14} aria-hidden /> Upload a book
          </Link>
        </section>

        {tags.length > 0 ? (
          <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-4">
            <h3 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-white">
              <BookOpen size={15} aria-hidden /> Categories
            </h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tags.slice(0, 10).map((tag) => (
                <Link
                  key={tag.tag}
                  href={`/ebooku?tag=${encodeURIComponent(tag.tag)}`}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 transition hover:bg-zinc-700 hover:text-white"
                >
                  <span className="truncate">#{tag.tag}</span>
                  <span className="text-zinc-500">{tag.count}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {topRated.length > 0 ? (
          <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-4">
            <h3 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-white">
              <Star size={15} aria-hidden /> Top rated
            </h3>
            <ul className="mt-3 flex flex-col gap-3">
              {topRated.map((book) => (
                <li key={book.id} className="flex items-center gap-2.5">
                  <Link
                    href={`/ebooku/${book.id}`}
                    className="relative block h-[52px] w-[36px] shrink-0 overflow-hidden rounded-md border border-[var(--line)] bg-white/5"
                  >
                    {book.cover_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={book.cover_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-zinc-600">
                        <BookOpen size={14} aria-hidden />
                      </span>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/ebooku/${book.id}`}
                      className="block truncate text-[13px] font-bold text-white hover:underline"
                    >
                      {book.title}
                    </Link>
                    <p className="truncate text-[11px] text-zinc-500">
                      {book.author ?? "Member"}
                    </p>
                    <span className="mt-0.5 inline-flex items-center gap-1.5 text-[10px] text-zinc-400">
                      <Stars rating={book.rating_avg ?? 0} size={9} />
                      {book.rating_avg}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="px-3 text-xs leading-relaxed text-neutral-600">
          Shelf · Knowledge worth keeping. Authors keep 90% of every sale.
        </p>
      </div>
    </aside>
  );
}
