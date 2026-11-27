import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LIBRARY } from "@/components/marketing/landing/data";

export function LibraryGrid() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <div className="grid gap-6 lg:grid-cols-3">
        {LIBRARY.map((item) => (
          <div key={item.href} className="card p-6 sm:p-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              {item.eyebrow}
            </p>
            <h2 className="mt-3 text-xl font-semibold tracking-[-0.03em]">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">{item.body}</p>
            <Link
              href={item.href}
              className="mt-5 inline-flex items-center gap-1.5 text-sm text-zinc-200 hover:text-white"
            >
              {item.link}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
