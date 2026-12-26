import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Check,
  FileText,
  Heart,
  UserRound,
} from "lucide-react";
import { BuyButton } from "@/components/ebooku/BuyButton";
import { EbookCard } from "@/components/ebooku/EbookCard";
import { ReviewsSection } from "@/components/ebooku/ReviewsSection";
import { SaveEbookButton } from "@/components/ebooku/SaveEbookButton";
import { DownloadButton } from "@/components/ui/download-button";
import { Honeycomb } from "@/components/ui/honeycomb";
import { ShareButton } from "@/components/ui/share-button";
import { Stars } from "@/components/ui/stars";
import { SubmitButton } from "@/components/ui/submit-button";
import { ebookDetail, ebookLibraryViewer, relatedEbooks } from "@/lib/data/ebooks";
import { formatBookPrice } from "@/lib/ebooku";
import { getProfile } from "@/lib/auth";
import { removeEbook } from "@/lib/actions/ebooks";
import { clampDescription, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { ebookPath, profileHref } from "@/lib/urls";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const ebook = await ebookDetail(id);
  if (!ebook) return {};

  return pageMetadata({
    title: ebook.title,
    description: clampDescription(
      ebook.description,
      `A ${ebook.price_cents === 0 ? "free" : "paid"} ebook by ${ebook.author ?? `a ${SITE.name} member`} on the ${SITE.name} member library.`,
    ),
    path: `/ebooku/${ebook.id}`,
  });
}

export default async function EbookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ bought?: string; reference?: string; trxref?: string }>;
}) {
  const { id } = await params;
  const { bought, reference, trxref } = await searchParams;
  const returned = bought === "1" || Boolean(reference || trxref);
  const ebook = await ebookDetail(id);
  if (!ebook) notFound();
  const [relatedBooks, viewer, profile] = await Promise.all([
    relatedEbooks(ebook, 4),
    ebookLibraryViewer(),
    getProfile(),
  ]);

  const price = formatBookPrice(ebook.price_cents);
  const canDownload = ebook.owned || ebook.is_uploader;
  const authorHref = profileHref(ebook.author_username, ebook.uploader_id);
  const sharePath = ebookPath(ebook.id);
  const savedIds = viewer.savedIds;

  return (
    <div className="mx-auto w-full max-w-2xl px-3 pb-8 pt-3 sm:px-4">
      <Link
        href="/ebooku"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft size={14} aria-hidden /> Ebooku
      </Link>

      {returned && !ebook.owned && (
        <div className="mt-3 rounded-2xl border border-[var(--line)] bg-[#0a0a0a] p-3.5 text-[13px] text-zinc-300">
          Payment received. If the book is not unlocked yet, refresh in a few seconds.
        </div>
      )}

      {/* Buy box header */}
      <header className="card relative mt-3 overflow-hidden p-4 sm:p-5">
        <Honeycomb
          cell={30}
          className="pointer-events-none absolute -right-12 -top-16 h-[200px] w-[220px] opacity-30"
        />
        <div className="relative z-10 grid gap-4 sm:grid-cols-[150px_minmax(0,1fr)]">
          <div className="relative mx-auto aspect-[2/3] w-32 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#24242a] to-[#0b0b0d] shadow-[0_16px_40px_rgba(0,0,0,.45)] sm:mx-0 sm:w-full">
            {ebook.cover_url ? (
              <Image
                src={ebook.cover_url}
                alt={ebook.title}
                fill
                unoptimized
                sizes="(min-width: 640px) 150px, 128px"
                className="object-cover"
                priority
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-zinc-600">
                <BookOpen size={34} aria-hidden />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  ebook.price_cents === 0
                    ? "bg-emerald-300/10 text-emerald-200"
                    : "bg-white text-zinc-950"
                }`}
              >
                {price}
              </span>
              {ebook.format ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[10px] font-bold text-zinc-300">
                  <FileText size={10} aria-hidden /> {ebook.format}
                </span>
              ) : null}
              {ebook.owned && !ebook.is_uploader ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  <Check size={10} aria-hidden /> Owned
                </span>
              ) : null}
              {ebook.is_uploader ? (
                <span className="rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[10px] font-bold text-zinc-300">
                  Your listing
                </span>
              ) : null}
            </div>

            <h1 className="mt-2 text-[22px] font-bold leading-tight tracking-tight text-white [overflow-wrap:anywhere] sm:text-[26px]">
              {ebook.title}
            </h1>
            <p className="mt-1 text-[13px] text-zinc-400">
              {authorHref ? (
                <Link href={authorHref} className="font-semibold hover:text-white">
                  {ebook.author ?? "Unknown author"}
                </Link>
              ) : (
                ebook.author ?? "Unknown author"
              )}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
              {ebook.rating_avg !== null ? (
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <Stars rating={ebook.rating_avg} size={12} />
                  <span className="font-semibold">{ebook.rating_avg}</span>
                  <span>({ebook.rating_count})</span>
                </span>
              ) : (
                <span>No ratings yet</span>
              )}
            </div>

            {(ebook.tags ?? []).length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {ebook.tags!.map((tag) => (
                  <Link
                    key={tag}
                    href={`/ebooku?tag=${encodeURIComponent(tag)}`}
                    className="rounded-full bg-[var(--surface-3)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--silver)] transition hover:bg-zinc-700 hover:text-white"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {canDownload ? (
                <DownloadButton endpoint={`/ebooku/${ebook.id}/download`} />
              ) : (
                <BuyButton ebookId={ebook.id} label={`Buy ${price}`} />
              )}
              <SaveEbookButton ebookId={ebook.id} initialSaved={ebook.saved} />
              <ShareButton
                path={sharePath}
                title={ebook.title}
                text={ebook.author ?? null}
                label="Share book"
                className="min-h-0 px-3 py-1 text-xs"
              />
            </div>

            {ebook.owned && ebook.price_cents > 0 && !ebook.is_uploader && (
              <p className="mt-2 text-[11px] text-zinc-500">
                You own this book. Download it again any time.
              </p>
            )}

            {ebook.is_uploader && (
              <form action={removeEbook} className="mt-2">
                <input type="hidden" name="ebook_id" value={ebook.id} />
                <SubmitButton
                  pendingText="Removing…"
                  className="text-[11px] text-zinc-500 hover:text-red-400"
                >
                  Remove listing
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
      </header>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {ebook.description && (
          <section className="card p-4" aria-label="About this book">
            <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-white">
              <BookOpen size={15} aria-hidden /> About this book
            </h2>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-zinc-400">
              {ebook.description}
            </p>
          </section>
        )}

        {ebook.author_bio && (
          <section className="card p-4" aria-label="About the author">
            <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-white">
              <UserRound size={15} aria-hidden /> About the author
            </h2>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-zinc-400">
              {ebook.author_bio}
            </p>
          </section>
        )}
      </div>

      <ReviewsSection
        ebookId={ebook.id}
        reviews={ebook.reviews}
        myReview={ebook.my_review}
        ratingAvg={ebook.rating_avg}
        ratingCount={ebook.rating_count}
        signedIn={!!profile}
      />

      {relatedBooks.length > 0 ? (
        <section aria-label="More like this" className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-3 px-0.5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-white">
              <Heart size={15} aria-hidden /> More like this
            </h2>
            <Link
              href="/ebooku"
              className="text-[12px] font-bold text-[var(--silver)] hover:text-white"
            >
              Browse library
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedBooks.map((book) => (
              <EbookCard key={book.id} ebook={book} saved={savedIds.has(book.id)} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
