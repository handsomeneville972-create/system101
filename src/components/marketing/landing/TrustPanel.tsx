import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { SITE } from "@/lib/site";
import { TRUST_POINTS } from "@/components/marketing/landing/data";

export function TrustPanel() {
  return (
    <section className="border-t border-white/[0.08] bg-[#050505]">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            Who is behind it
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-balance">
            Built by {SITE.legalName}.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-zinc-400">
            {SITE.name} began in {SITE.founded} as a place for builders to find
            their people without shouting into another feed. It is built and
            operated by {SITE.legalName}. The reading, the courses, the apps and
            the rooms are all member work.
          </p>
          <div className="mt-6 flex flex-wrap gap-4 text-sm">
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-white"
            >
              About {SITE.name}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-white"
            >
              Contact
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="card p-6 sm:p-8">
          <ul className="space-y-3 text-sm leading-6 text-zinc-300">
            {TRUST_POINTS.map((item) => (
              <li key={item} className="flex gap-3">
                <Check
                  className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-400"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-5 text-zinc-400">
            Questions?{" "}
            <a
              href={`mailto:${SITE.email}`}
              className="text-zinc-300 underline underline-offset-4 hover:text-white"
            >
              {SITE.email}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
