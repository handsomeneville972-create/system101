import type { Metadata } from "next";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  LayoutGrid,
  Lightbulb,
  Newspaper,
} from "lucide-react";
import { listBookmarks } from "@/lib/data/bookmarks";
import { LinkifiedText } from "@/components/ui/linkified-text";

export const instant = false;

export const metadata: Metadata = {
  title: "Bookmarks",
};

type BookmarkType = "all" | "apps" | "suggy" | "posts" | "books";

const TABS: { id: BookmarkType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "apps", label: "Apps" },
  { id: "suggy", label: "Suggy" },
  { id: "posts", label: "Posts" },
  { id: "books", label: "Books" },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function BookmarksPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const active: BookmarkType = TABS.some((tab) => tab.id === type)
    ? (type as BookmarkType)
    : "all";
  const data = await listBookmarks();
  const total = data.apps.length + data.suggys.length + data.posts.length + data.books.length;
  const show = (kind: Exclude<BookmarkType, "all">) => active === "all" || active === kind;
  const counts: Record<BookmarkType, number> = {
    all: total,
    apps: data.apps.length,
    suggy: data.suggys.length,
    posts: data.posts.length,
    books: data.books.length,
  };

  return (
    <div className="min-h-screen w-full">
      <header className="sticky top-0 z-30 border-b border-neutral-800 bg-black/85 backdrop-blur-xl">
        <div className="flex items-center gap-3 px-4 py-3">
          <Bookmark size={20} aria-hidden />
          <h1 className="text-xl font-bold tracking-tight">Bookmarks</h1>
          <span className="ml-auto text-[12px] font-semibold text-neutral-500">
            {total} saved
          </span>
        </div>
        <nav aria-label="Bookmark types" className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
          {TABS.map((tab) => (
            <Link
              key={tab.id}
              href={tab.id === "all" ? "/bookmarks" : `/bookmarks?type=${tab.id}`}
              aria-current={active === tab.id ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition ${
                active === tab.id
                  ? "bg-white text-zinc-950"
                  : "bg-[var(--surface-3)] text-zinc-300 hover:text-white"
              }`}
            >
              {tab.label}
              <span className="opacity-60">{counts[tab.id]}</span>
            </Link>
          ))}
        </nav>
      </header>

      <div className="flex flex-col gap-5 p-4">
        {total === 0 ? (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
            <BookmarkCheck className="mx-auto h-7 w-7 text-neutral-500" aria-hidden />
            <h2 className="mt-3 text-lg font-bold">Nothing saved yet</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Use the bookmark button on apps, Suggy signals, posts and books to keep them here.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href="/apps" className="rounded-full bg-white px-4 py-2 text-[13px] font-bold text-black hover:bg-neutral-200">
                Browse apps
              </Link>
              <Link href="/suggy" className="rounded-full bg-neutral-900 px-4 py-2 text-[13px] font-bold text-zinc-100 hover:bg-neutral-800">
                Browse Suggy
              </Link>
            </div>
          </section>
        ) : null}

        {show("apps") && data.apps.length > 0 ? (
          <section aria-label="Saved apps">
            <h2 className="flex items-center gap-2 px-1 text-[15px] font-bold tracking-tight">
              <LayoutGrid size={16} aria-hidden /> Apps
              <span className="text-[12px] font-semibold text-neutral-500">{data.apps.length}</span>
            </h2>
            <ul className="mt-2 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950">
              {data.apps.map((app) => (
                <li key={app.id} className="border-b border-neutral-800 last:border-b-0">
                  <Link href={`/apps/${app.slug ?? app.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-neutral-900">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-800 text-sm font-bold">
                      {app.icon_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={app.icon_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        app.title.charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-bold text-white">{app.title}</span>
                      <span className="block truncate text-[12px] text-neutral-500">
                        {app.tagline || app.category || "App"}
                      </span>
                    </span>
                    <BookmarkCheck size={17} className="shrink-0 text-amber-300" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {show("suggy") && data.suggys.length > 0 ? (
          <section aria-label="Saved Suggy signals">
            <h2 className="flex items-center gap-2 px-1 text-[15px] font-bold tracking-tight">
              <Lightbulb size={16} aria-hidden /> Suggy
              <span className="text-[12px] font-semibold text-neutral-500">{data.suggys.length}</span>
            </h2>
            <ul className="mt-2 flex flex-col gap-2">
              {data.suggys.map((signal) => (
                <li key={signal.id}>
                  <Link href="/suggy" className="card block p-3.5 transition hover:bg-neutral-900">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 text-[14px] font-bold text-white">{signal.title}</p>
                      <BookmarkCheck size={16} className="mt-0.5 shrink-0 text-amber-300" aria-hidden />
                    </div>
                    {signal.body ? (
                      <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-neutral-400">
                        <LinkifiedText text={signal.body} />
                      </p>
                    ) : null}
                    <p className="mt-2 text-[11px] text-neutral-500">
                      {signal.groupName || "Suggy"} · {formatDate(signal.createdAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {show("posts") && data.posts.length > 0 ? (
          <section aria-label="Saved posts">
            <h2 className="flex items-center gap-2 px-1 text-[15px] font-bold tracking-tight">
              <Newspaper size={16} aria-hidden /> Posts
              <span className="text-[12px] font-semibold text-neutral-500">{data.posts.length}</span>
            </h2>
            <ul className="mt-2 flex flex-col gap-2">
              {data.posts.map((post) => (
                <li key={post.id}>
                  <Link href="/home" className="card block p-3.5 transition hover:bg-neutral-900">
                    <div className="flex items-start justify-between gap-3">
                      <p className="line-clamp-2 min-w-0 text-[13px] leading-relaxed text-zinc-200">
                        {post.body || "Photo post"}
                      </p>
                      <BookmarkCheck size={16} className="mt-0.5 shrink-0 text-amber-300" aria-hidden />
                    </div>
                    <p className="mt-2 text-[11px] text-neutral-500">
                      {post.authorName}
                      {post.authorUsername ? ` @${post.authorUsername}` : ""} · {formatDate(post.createdAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {show("books") && data.books.length > 0 ? (
          <section aria-label="Saved books">
            <h2 className="flex items-center gap-2 px-1 text-[15px] font-bold tracking-tight">
              <BookOpen size={16} aria-hidden /> Books
              <span className="text-[12px] font-semibold text-neutral-500">{data.books.length}</span>
            </h2>
            <ul className="mt-2 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950">
              {data.books.map((book) => (
                <li key={book.id} className="border-b border-neutral-800 last:border-b-0">
                  <Link href={`/ebooku/${book.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-neutral-900">
                    <span className="flex h-12 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-neutral-800 text-[10px] text-neutral-500">
                      {book.cover_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={book.cover_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <BookOpen size={15} aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-bold text-white">{book.title}</span>
                      <span className="block truncate text-[12px] text-neutral-500">
                        {book.author ?? "Member"} · {book.price_cents === 0 ? "Free" : `$${(book.price_cents / 100).toFixed(2)}`}
                      </span>
                    </span>
                    <BookmarkCheck size={17} className="shrink-0 text-amber-300" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {total > 0 && show("apps") && data.apps.length === 0 && active === "apps" ? (
          <p className="rounded-2xl border border-neutral-800 bg-neutral-950 p-6 text-center text-sm text-neutral-500">
            No saved apps yet. Save apps from Discover to see them here.
          </p>
        ) : null}
      </div>
    </div>
  );
}
