import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { listAppsForViewer } from "@/lib/data/apps";

export const instant = false;

export const metadata: Metadata = {
  title: "Bookmarks",
};

export default async function BookmarksPage() {
  const apps = await listAppsForViewer();
  const saved = apps.filter((app) => app.saved);

  return (
    <div className="min-h-screen w-full">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-neutral-800 bg-black/85 px-4 py-3 backdrop-blur-xl">
        <Bookmark size={20} aria-hidden />
        <h1 className="text-xl font-bold tracking-tight">Bookmarks</h1>
      </header>

      <div className="p-4">
        {saved.length === 0 ? (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
            <BookmarkCheck className="mx-auto h-7 w-7 text-neutral-500" aria-hidden />
            <h2 className="mt-3 text-lg font-bold">No saved apps yet</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Save apps from Discover to find them here later.
            </p>
            <Link
              href="/apps"
              className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black transition hover:bg-neutral-200"
            >
              Browse apps
            </Link>
          </section>
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950">
            {saved.map((app) => (
              <li key={app.id} className="border-b border-neutral-800 last:border-b-0">
                <Link
                  href={`/apps/${app.slug ?? app.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-neutral-900"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-800 text-sm font-bold">
                    {app.icon_url ? (
                      // Signed Supabase URLs are short-lived, so next/image is not a fit.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={app.icon_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      app.title.charAt(0).toUpperCase()
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold text-white">
                      {app.title}
                    </span>
                    <span className="block truncate text-sm text-neutral-500">
                      {app.tagline || app.category || "App"}
                    </span>
                  </span>
                  <BookmarkCheck size={18} className="shrink-0 text-sky-400" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
