import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { EbookCard } from "@/components/ebooku/EbookCard";
import { LoadingRegion } from "@/components/ui/skeleton";
import { EbookCardSkeleton } from "@/components/ui/skeletons";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { listEbooks, type EbookListItem, type PriceFilter } from "@/lib/data/ebooks";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Ebooku library",
  description: `Read free and paid ebooks written by ${SITE.name} members. Paid books start at $2.99, authors keep 90%, and readers can leave a review.`,
  path: "/ebooku",
});

const TABS: { key: PriceFilter; label: string; href: string }[] = [
  { key: "all", label: "All", href: "/ebooku" },
  { key: "free", label: "Free", href: "/ebooku?price=free" },
  { key: "paid", label: "Paid", href: "/ebooku?price=paid" },
];

async function EbookGrid({ books }: { books: Promise<EbookListItem[]> }) {
  const list = await books;

  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {list.length === 0 && (
        <div className="card p-6 text-sm text-zinc-400">
          No books yet. Upload the first.
        </div>
      )}
      {list.map((b) => (
        <EbookCard key={b.id} ebook={b} />
      ))}
    </div>
  );
}

function EbookGridSkeleton() {
  return (
    <LoadingRegion label="Loading books…" className="mt-6 grid gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <EbookCardSkeleton key={index} />
      ))}
    </LoadingRegion>
  );
}

export default async function Ebooku({
  searchParams,
}: {
  searchParams: Promise<{ price?: string }>;
}) {
  const { price } = await searchParams;
  const filter: PriceFilter = price === "free" || price === "paid" ? price : "all";
  const books = listEbooks(filter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Breadcrumbs
        path="/ebooku"
        items={[
          { name: "Home", href: "/" },
          { name: "Ebooku", href: "/ebooku" },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[32px]">
            Ebooku
          </h1>
          <p className="mt-1.5 text-sm text-[var(--silver)]">
            Books from members. Free or paid. Read and review.
          </p>
        </div>
        <Link href="/ebooku/upload" className="ds-post-btn">
          Upload
        </Link>
      </div>

      <div className="mt-5 inline-flex gap-1 rounded-full border border-[var(--line)] bg-black/30 p-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition ${
              filter === t.key
                ? "bg-white text-[#0a0a0c]"
                : "text-[var(--silver)] hover:text-white"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <Suspense fallback={<EbookGridSkeleton />}>
        <EbookGrid books={books} />
      </Suspense>
    </div>
  );
}
