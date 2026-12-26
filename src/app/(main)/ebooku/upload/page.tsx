import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, BookOpen } from "lucide-react";
import { UploadForm } from "@/components/ebooku/UploadForm";
import { Honeycomb } from "@/components/ui/honeycomb";

export const instant = false;

export const metadata: Metadata = {
  title: "Upload book",
  robots: { index: false, follow: false },
};

export default function UploadEbook() {
  return (
    <div className="mx-auto w-full max-w-2xl px-3 pb-8 pt-3 sm:px-4">
      <Link
        href="/ebooku"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft size={14} aria-hidden /> Ebooku
      </Link>
      <section className="relative mt-3 overflow-hidden rounded-[22px] border border-[var(--line)] bg-gradient-to-br from-[#18181d] via-[#0c0c0e] to-black p-4 sm:p-5">
        <Honeycomb
          cell={30}
          className="pointer-events-none absolute -right-12 -top-16 h-[200px] w-[220px] opacity-30"
        />
        <div className="relative z-10 flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-zinc-100">
            <BookOpen size={18} aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="text-[24px] font-extrabold leading-none tracking-tight text-white">
              Upload book
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
              Share your book. Free or paid — you keep 90% of every sale. PDF or EPUB up to 20MB.
            </p>
          </div>
        </div>
      </section>
      <UploadForm />
    </div>
  );
}
