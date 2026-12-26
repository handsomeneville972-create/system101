import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Star } from "lucide-react";
import { SaveEbookButton } from "@/components/ebooku/SaveEbookButton";
import { Stars } from "@/components/ui/stars";
import { formatBookPrice } from "@/lib/ebooku";
import type { EbookListItem } from "@/lib/data/ebooks";

export function EbookCard({
  ebook,
  saved = false,
}: {
  ebook: EbookListItem;
  saved?: boolean;
}) {
  const price = formatBookPrice(ebook.price_cents);
  const tags = (ebook.tags ?? []).filter(Boolean).slice(0, 2);

  return (
    <article className="card group relative flex min-w-0 gap-3 p-3 transition hover:border-white/20">
      <Link
        href={`/ebooku/${ebook.id}`}
        aria-label={`Open ${ebook.title}`}
        className="relative block h-[108px] w-[72px] shrink-0 overflow-hidden rounded-[10px] border border-[var(--line)] bg-gradient-to-br from-[#24242a] to-[#0b0b0d]"
      >
        {ebook.cover_url ? (
          <Image
            src={ebook.cover_url}
            alt=""
            fill
            unoptimized
            sizes="72px"
            className="object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-zinc-600">
            <BookOpen size={22} aria-hidden />
          </span>
        )}
        {ebook.format ? (
          <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-zinc-200 backdrop-blur-sm">
            {ebook.format}
          </span>
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-1.5">
          <Link
            href={`/ebooku/${ebook.id}`}
            className="min-w-0 flex-1 text-[14px] font-bold leading-snug tracking-tight text-white hover:underline [overflow-wrap:anywhere] line-clamp-2"
          >
            {ebook.title}
          </Link>
          <SaveEbookButton ebookId={ebook.id} initialSaved={saved} variant="icon" />
        </div>

        <p className="mt-0.5 truncate text-[12px] text-[var(--muted)]">
          {ebook.author ?? "Unknown author"}
        </p>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold">
          {ebook.rating_avg !== null ? (
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <Stars rating={ebook.rating_avg} size={11} />
              <span>{ebook.rating_avg}</span>
              <span className="font-normal text-zinc-500">({ebook.rating_count})</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-zinc-500">
              <Star size={11} aria-hidden /> New
            </span>
          )}
          <span
            className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
              ebook.price_cents === 0
                ? "bg-emerald-300/10 text-emerald-200"
                : "bg-white text-zinc-950"
            }`}
          >
            {price}
          </span>
        </div>

        {tags.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <Link
                key={tag}
                href={`/ebooku?tag=${encodeURIComponent(tag)}`}
                className="max-w-full truncate rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[10px] font-semibold text-[var(--silver)] transition hover:text-white"
              >
                #{tag}
              </Link>
            ))}
          </div>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-600">
            {ebook.format ?? "Ebooku"}
          </span>
          <Link
            href={`/ebooku/${ebook.id}`}
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-zinc-200 transition hover:text-white"
          >
            View book <ArrowRight size={12} aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
