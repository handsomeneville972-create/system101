import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Lightbulb, UsersRound } from "lucide-react";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description: `${SITE.name} is a members' network for builders, run by ${SITE.legalName}. Small rooms, visible decisions, and a place for the work you want to be known for.`,
  path: "/about",
});

const PRINCIPLES = [
  {
    icon: UsersRound,
    title: "Small on purpose",
    body: "Groups are rooms, not audiences. You request to join, and the people already there decide whether you belong.",
  },
  {
    icon: Lightbulb,
    title: "Decisions you can see",
    body: "A proposal passes at 80% of cast votes after 48 hours. If every member votes early, it can settle sooner. A no vote can carry a reason, and that reason stays on the record.",
  },
  {
    icon: BookOpen,
    title: "Work over noise",
    body: "Books, courses and apps live beside the rooms that produced them. The point is to finish something and show it, not to post for the sake of posting.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <Breadcrumbs
        path="/about"
        items={[
          { name: "Home", href: "/" },
          { name: "About", href: "/about" },
        ]}
      />

      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
        About
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
        A room for your ambition.
      </h1>
      <p className="mt-5 text-lg leading-8 text-zinc-300">{SITE.tagline}</p>

      <div className="mt-10 space-y-5 text-base leading-7 text-zinc-400">
        <p>
          {SITE.name} is a members&apos; network for people who are building
          something and want to do it around other people who are building
          something too. It is not a public feed, and it does not measure you in
          followers.
        </p>
        <p>
          The product is a small set of rooms organised by interest. Each room
          is member-run: you ask to join, the room votes, and once you are in,
          you help decide what the room does next. Alongside the rooms there is a
          library of member ebooks, a catalogue of member courses, and a
          directory of apps built by members.
        </p>
        <p>
          It is built and operated by {SITE.legalName}, which also owns the
          name. {SITE.name} began in {SITE.founded}. The rooms, the books, the
          courses and the apps are all member work; the platform provides the
          structure and stays out of the way.
        </p>
      </div>

      <h2 className="mt-14 text-2xl font-semibold tracking-[-0.03em]">
        What we believe
      </h2>
      <div className="mt-6 space-y-3">
        {PRINCIPLES.map((principle) => {
          const Icon = principle.icon;
          return (
            <section
              key={principle.title}
              className="card flex gap-4 p-5 sm:p-6"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03]">
                <Icon className="h-5 w-5 text-zinc-300" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-medium text-zinc-100">
                  {principle.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                  {principle.body}
                </p>
              </div>
            </section>
          );
        })}
      </div>

      <h2 className="mt-14 text-2xl font-semibold tracking-[-0.03em]">
        How it is run
      </h2>
      <div className="mt-4 space-y-4 text-base leading-7 text-zinc-400">
        <p>
          {SITE.name} is a project of {SITE.legalName}. Accounts are free. Paid
          ebooks are priced in US dollars with a $2.99 minimum, and authors keep
          90% of each sale. App listings carry a one-time fee. Payments are
          processed by Paystack.
        </p>
        <p>
          Private files are served through time-limited signed links. App
          analytics are aggregate and cookie-free. There are no advertising
          trackers.
        </p>
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          href="/auth/sign-up"
          className="btn-pill inline-flex min-h-11 items-center gap-2 bg-white px-5 text-sm font-medium text-black transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          Create your account
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/how-it-works"
          className="btn-pill inline-flex min-h-11 items-center border border-white/[0.16] px-5 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          How it works
        </Link>
        <Link
          href="/contact"
          className="btn-pill inline-flex min-h-11 items-center border border-white/[0.16] px-5 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Contact
        </Link>
      </div>
    </div>
  );
}
