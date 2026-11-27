import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STEPS } from "@/components/marketing/landing/data";

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-white/[0.08] bg-[#050505]"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              How it works
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl">
              Join a room. Do the work. Let the room decide.
            </h2>
            <p className="mt-4 text-sm leading-6 text-zinc-400">
              Every group is small on purpose. You are not joining an audience;
              you are joining a room with people who will see your work and vote
              on what happens next.
            </p>
            <Link
              href="/how-it-works"
              className="mt-6 inline-flex items-center gap-2 rounded-sm text-sm text-zinc-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              Read the full protocol
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <ol className="space-y-3">
            {STEPS.map((step) => (
              <li
                key={step.number}
                className="flex gap-4 rounded-xl border border-white/[0.08] bg-black/40 p-5"
              >
                <span className="font-mono text-[11px] text-zinc-400">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-sm font-medium text-zinc-100">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-zinc-400">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
