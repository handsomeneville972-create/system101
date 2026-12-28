import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  CreditCard,
  Hash,
  Library,
  Plus,
  Search,
  Star,
  Tag,
  X,
} from "lucide-react";
import { EbookCard } from "@/components/ebooku/EbookCard";
import { EbookShelf } from "@/components/ebooku/EbookShelf";
import { Honeycomb } from "@/components/ui/honeycomb";
import { EbookCardSkeleton } from "@/components/ui/skeletons";
import { ebookLibraryViewer, listEbooks } from "@/lib/data/ebooks";
import {
  collectEbookTags,
  filterEbooks,
  topRatedEbooks,
} from "@/lib/ebooku";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Shelf",
  description: `Knowledge worth keeping. Read free and paid ebooks written by ${SITE.name} members. Paid books start at $2.99, authors keep 90%, and readers can leave a review.`,
  path: "/ebooku",
});

type EbookuQuery = {
  q?: string;
  price?: string;
  tag?: string;
  view?: string;
};

const VIEWS = new Set(["top", "new", "owned", "saved", "uploads"]);

function CatalogGrid({
  books,
  savedIds,
}: {
  books: Awaited<ReturnType<typeof listEbooks>>;
  savedIds: Set<string>;
}) {
  if (books.length === 0) {
    return (
      <div className="mt-4 rounded-2xl border border-[var(--line)] bg-[#0a0a0a] p-8 text-center">
        <BookOpen size={26} className="mx-auto text-zinc-600" aria-hidden />
        <h3 className="mt-3 text-[15px] font-bold text-white">No books found</h3>
        <p className="mt-1 text-[13px] text-zinc-500">
          Try a different search or clear the filters.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link
            href="/ebooku"
            className="rounded-full bg-white px-4 py-2 text-[12px] font-bold text-zinc-950 hover:bg-zinc-200"
          >
            Clear filters
          </Link>
          <Link
            href="/ebooku/upload"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-4 py-2 text-[12px] font-bold text-zinc-100 hover:bg-zinc-700"
          >
            <Plus size={14} aria-hidden /> Upload book
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {books.map((book) => (
        <EbookCard key={book.id} ebook={book} saved={savedIds.has(book.id)} />
      ))}
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <EbookCardSkeleton key={index} />
      ))}
    </div>
  );
}

async function LibraryContent({
  q,
  price,
  tag,
  view,
}: {
  q: string;
  price: string;
  tag: string;
  view: string;
}) {
  const [allBooks, viewer] = await Promise.all([
    listEbooks("all", 200),
    ebookLibraryViewer(),
  ]);
  const tags = collectEbookTags(allBooks);

  let base = allBooks;
  if (view === "owned") {
    base = base.filter(
      (book) =>
        viewer.ownedIds.has(book.id) ||
        viewer.uploadIds.has(book.id) ||
        book.price_cents === 0,
    );
  } else if (view === "saved") {
    base = base.filter((book) => viewer.savedIds.has(book.id));
  } else if (view === "uploads") {
    base = base.filter((book) => viewer.uploadIds.has(book.id));
  }

  const filtered = filterEbooks(base, {
    q,
    price,
    tag,
    view: view === "top" || view === "new" ? view : undefined,
  });

  const newest = filterEbooks(allBooks, { view: "new" }).slice(0, 8);
  const rated = topRatedEbooks(allBooks, 8);
  const free = allBooks.filter((book) => book.price_cents === 0).slice(0, 8);
  const paid = allBooks.filter((book) => book.price_cents > 0).slice(0, 8);

  const activePrice = price === "free" || price === "paid" ? price : "";
  const activeView = VIEWS.has(view) ? view : "";
  const activeTag = tag.trim();
  const activeQ = q.trim();
  const hasFilter = Boolean(activeQ || activePrice || activeView || activeTag);

  const hrefFor = (
    patch: Partial<Record<"q" | "price" | "tag" | "view", string | null>>,
  ) => {
    const next = {
      q: activeQ,
      price: activePrice,
      tag: activeTag,
      view: activeView,
      ...patch,
    };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
    }
    const query = params.toString();
    return query ? `/ebooku?${query}` : "/ebooku";
  };

  const filterChip = (
    label: string,
    icon: ReactNode,
    active: boolean,
    href: string,
    count?: number,
    duplicate = false,
  ) => (
    <Link
      key={label}
      href={href}
      aria-current={active ? "page" : undefined}
      aria-hidden={duplicate || undefined}
      tabIndex={duplicate ? -1 : undefined}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold transition ${
        active
          ? "bg-white text-zinc-950"
          : "bg-[var(--surface-3)] text-zinc-300 hover:text-white"
      }`}
    >
      {icon}
      {label}
      {typeof count === "number" ? (
        <span className={active ? "text-zinc-600" : "text-zinc-500"}>{count}</span>
      ) : null}
    </Link>
  );

  const renderFilterChips = (duplicate = false) => (
    <>
      {filterChip(
        "All",
        <Library size={13} aria-hidden />,
        !activePrice && !activeView && !activeTag,
        hrefFor({ price: null, tag: null, view: null }),
        allBooks.length,
        duplicate,
      )}
      {filterChip(
        "Free",
        <Tag size={13} aria-hidden />,
        activePrice === "free",
        hrefFor({ price: activePrice === "free" ? null : "free" }),
        allBooks.filter((b) => b.price_cents === 0).length,
        duplicate,
      )}
      {filterChip(
        "Paid",
        <CreditCard size={13} aria-hidden />,
        activePrice === "paid",
        hrefFor({ price: activePrice === "paid" ? null : "paid" }),
        allBooks.filter((b) => b.price_cents > 0).length,
        duplicate,
      )}
      {filterChip(
        "Top rated",
        <Star size={13} aria-hidden />,
        activeView === "top",
        hrefFor({ view: activeView === "top" ? null : "top" }),
        undefined,
        duplicate,
      )}
      {filterChip(
        "New",
        <Clock size={13} aria-hidden />,
        activeView === "new",
        hrefFor({ view: activeView === "new" ? null : "new" }),
        undefined,
        duplicate,
      )}
      {tags.slice(0, 8).map((entry) =>
        filterChip(
          `#${entry.tag}`,
          <Hash size={12} aria-hidden />,
          activeTag.toLowerCase() === entry.tag.toLowerCase(),
          hrefFor({
            tag:
              activeTag.toLowerCase() === entry.tag.toLowerCase()
                ? null
                : entry.tag,
          }),
          entry.count,
          duplicate,
        ),
      )}
    </>
  );

  const filterSummary = [
    activeQ ? `“${activeQ}”` : null,
    activePrice ? (activePrice === "free" ? "Free" : "Paid") : null,
    activeView
      ? activeView === "top"
        ? "Top rated"
        : activeView === "new"
          ? "New"
          : activeView === "owned"
            ? "Owned"
            : activeView === "saved"
              ? "Saved"
              : "Your uploads"
      : null,
    activeTag ? `#${activeTag}` : null,
  ].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-2xl px-3 pb-8 pt-3 sm:px-4">
      {/* Compact library hero */}
      <section
        aria-label="Shelf"
        className="relative overflow-hidden rounded-[22px] border border-[var(--line)] bg-gradient-to-br from-[#18181d] via-[#0c0c0e] to-black p-4 sm:p-5"
      >
        <Honeycomb
          cell={30}
          className="pointer-events-none absolute -right-12 -top-16 h-[220px] w-[240px] opacity-35"
        />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-[170px] w-[190px] rounded-full bg-white/[0.03] blur-2xl" />
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
                Member library
              </p>
              <h1 className="mt-1 text-[26px] font-extrabold leading-none tracking-tight text-white sm:text-[30px]">
                Shelf
              </h1>
              <p className="mt-1.5 max-w-[360px] text-[13px] leading-snug text-zinc-400">
                Knowledge worth keeping. Free or paid books from members — authors keep 90% of every sale.
              </p>
            </div>
            <Link
              href="/ebooku/upload"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12px] font-bold text-zinc-950 transition hover:bg-zinc-200"
            >
              <Plus size={14} aria-hidden /> Upload
            </Link>
          </div>

          <form action="/ebooku" className="relative mt-4">
            {activePrice ? <input type="hidden" name="price" value={activePrice} /> : null}
            {activeTag ? <input type="hidden" name="tag" value={activeTag} /> : null}
            {activeView ? <input type="hidden" name="view" value={activeView} /> : null}
            <Search
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
              aria-hidden
            />
            <input
              type="search"
              name="q"
              defaultValue={activeQ}
              aria-label="Search Shelf"
              placeholder="Search books, authors, tags"
              className="h-11 w-full rounded-full border border-white/10 bg-black/60 pl-11 pr-20 text-[14px] text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-white/30"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-white px-4 py-1.5 text-[12px] font-bold text-zinc-950 transition hover:bg-zinc-200"
            >
              Search
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Library size={12} aria-hidden /> {allBooks.length} book{allBooks.length === 1 ? "" : "s"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Tag size={12} aria-hidden /> {allBooks.filter((b) => b.price_cents === 0).length} free
            </span>
            <span className="inline-flex items-center gap-1">
              <CreditCard size={12} aria-hidden /> {allBooks.filter((b) => b.price_cents > 0).length} paid
            </span>
          </div>
        </div>
      </section>

      {/* Moving filter rail: right-to-left marquee, pauses on hover/focus. */}
      <div
        className="filter-marquee no-scrollbar -mx-3 mt-3 px-3 pb-1 sm:-mx-4 sm:px-4"
        role="group"
        aria-label="Book filters"
      >
        <div className="filter-marquee-track">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1 || undefined}
              className={`flex shrink-0 gap-2 pr-2 ${
                copy === 1 ? "filter-marquee-duplicate" : ""
              }`}
            >
              {renderFilterChips(copy === 1)}
            </div>
          ))}
        </div>
      </div>

      {hasFilter ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="text-[12px] font-semibold text-zinc-400" role="status">
            {filtered.length} result{filtered.length === 1 ? "" : "s"}
            {filterSummary.length > 0 ? ` for ${filterSummary.join(" · ")}` : ""}
          </p>
          <Link
            href={hrefFor({ q: null, price: null, tag: null, view: null })}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-3)] px-2.5 py-1 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700"
          >
            <X size={11} aria-hidden /> Clear
          </Link>
        </div>
      ) : null}

      {!hasFilter ? (
        <>
          {newest.length > 0 ? (
            <EbookShelf
              title="New on Shelf"
              subtitle="Latest member books"
              actionHref={hrefFor({ view: "new" })}
            >
              {newest.map((book) => (
                <div key={book.id} className="w-[258px] shrink-0 snap-start">
                  <EbookCard ebook={book} saved={viewer.savedIds.has(book.id)} />
                </div>
              ))}
            </EbookShelf>
          ) : null}

          {rated.length > 0 ? (
            <EbookShelf
              title="Top rated"
              subtitle="Reader-rated books"
              actionHref={hrefFor({ view: "top" })}
            >
              {rated.map((book) => (
                <div key={book.id} className="w-[258px] shrink-0 snap-start">
                  <EbookCard ebook={book} saved={viewer.savedIds.has(book.id)} />
                </div>
              ))}
            </EbookShelf>
          ) : null}

          {free.length > 0 ? (
            <EbookShelf
              title="Free reads"
              subtitle="No card required"
              actionHref={hrefFor({ price: "free" })}
            >
              {free.map((book) => (
                <div key={book.id} className="w-[258px] shrink-0 snap-start">
                  <EbookCard ebook={book} saved={viewer.savedIds.has(book.id)} />
                </div>
              ))}
            </EbookShelf>
          ) : null}

          {paid.length > 0 ? (
            <EbookShelf
              title="Member shelf"
              subtitle="Paid picks from makers"
              actionHref={hrefFor({ price: "paid" })}
            >
              {paid.map((book) => (
                <div key={book.id} className="w-[258px] shrink-0 snap-start">
                  <EbookCard ebook={book} saved={viewer.savedIds.has(book.id)} />
                </div>
              ))}
            </EbookShelf>
          ) : null}
        </>
      ) : null}

      <section aria-label="Books" className="mt-5">
        <div className="flex items-center justify-between gap-3 px-0.5">
          <div>
            <h2 className="text-[15px] font-bold tracking-tight text-white">
              {hasFilter ? "Results" : "All books"}
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">
              {hasFilter
                ? `${filtered.length} book${filtered.length === 1 ? "" : "s"}`
                : `${allBooks.length} book${allBooks.length === 1 ? "" : "s"} from members`}
            </p>
          </div>
          {!hasFilter && allBooks.length > 0 ? (
            <Link
              href={hrefFor({ view: "top" })}
              className="text-[12px] font-bold text-[var(--silver)] hover:text-white"
            >
              Top rated
            </Link>
          ) : null}
        </div>
        <Suspense fallback={<GridSkeleton />}>
          <CatalogGrid books={filtered} savedIds={viewer.savedIds} />
        </Suspense>
      </section>
    </div>
  );
}

export default async function Ebooku({
  searchParams,
}: {
  searchParams: Promise<EbookuQuery>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 120) : "";
  const price =
    sp.price === "free" || sp.price === "paid" ? sp.price : "";
  const tag = typeof sp.tag === "string" ? sp.tag.slice(0, 40) : "";
  const view =
    typeof sp.view === "string" && VIEWS.has(sp.view) ? sp.view : "";

  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-4 py-4">
          <div className="h-[220px] rounded-[22px] border border-[var(--line)] bg-[#0a0a0a]" />
          <GridSkeleton />
        </div>
      }
    >
      <LibraryContent q={q} price={price} tag={tag} view={view} />
    </Suspense>
  );
}
