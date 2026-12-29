import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "How it works",
  description: `How ${SITE.name} works: join a room, let the founder and admins review requests, settle proposals at 80% in 48 hours, publish ebooks and courses, and get paid through Paystack.`,
  path: "/how-it-works",
});

const STEPS = [
  {
    number: "01",
    heading: "One account",
    body: "Create an account with an email address and a password, or ask for a one-time sign-in link. There is no separate profile for each room. Your groups, books, courses and apps sit on the same account, and your public profile shows the work you have published.",
  },
  {
    number: "02",
    heading: "Pick an interest",
    body: "Guilds lists twelve interests: business, trading, tech, content, design, music, fitness, books, gaming, marketing, mindset and faith. Each one holds the rooms that members have created inside it.",
  },
  {
    number: "03",
    heading: "Ask to join a room",
    body: "A room is a group, not a feed. You send a join request with a reason. The founder and admins review requests and decide; members see the request in Inbox. A founder can also let members add people from the same interest.",
  },
  {
    number: "04",
    heading: "Vote on what happens",
    body: "In-room signals are settled by member vote. A proposal needs 80% yes among the votes cast, measured after the 48 hour window closes. If every member has voted before the window ends, it can pass early. The room leader breaks an exact tie. A no vote can carry a reason, and the reason is kept with the result.",
  },
  {
    number: "05",
    heading: "Publish your work",
    body: "Members can publish an ebook, upload a course, or list an app. Shelf holds free and paid books — knowledge worth keeping. De-Course holds free courses played from YouTube or Vimeo, with optional notes attached. The Apps directory lists member-built software with the story behind it.",
  },
  {
    number: "06",
    heading: "Get paid",
    body: "Paid ebooks are priced in US dollars with a $2.99 minimum. Authors keep 90% of each sale and the platform keeps 10%. App listings are free. Paystack processes payments; payouts are requested from your dashboard once your balance clears the payout minimum.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <div id="help" className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <Breadcrumbs
        path="/how-it-works"
        items={[
          { name: "Home", href: "/" },
          { name: "How it works", href: "/how-it-works" },
        ]}
      />

      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
        How it works
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
        Join a room. Do the work. Let the room decide.
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-300">
        {SITE.name} is built around small, member-run rooms and a single voting
        rule. This page explains exactly what happens at each step.
      </p>

      <ol className="mt-12 space-y-3">
        {STEPS.map((step) => (
          <li key={step.number} className="card flex gap-4 p-5 sm:p-6">
            <span className="font-mono text-[11px] text-zinc-400">
              {step.number}
            </span>
            <div>
              <h2 className="text-base font-medium text-zinc-100">
                {step.heading}
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-14 text-2xl font-semibold tracking-[-0.03em]">
        The details people ask about
      </h2>

      <div className="mt-6 space-y-8">
        <section>
          <h3 className="text-base font-medium text-zinc-100">
            What counts as a vote?
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            Every member of the room gets one vote on a proposal. The result is
            the share of yes votes among the votes actually cast, not among all
            members. A room where three of five members vote, all three yes,
            passes the proposal.
          </p>
        </section>

        <section>
          <h3 className="text-base font-medium text-zinc-100">
            What happens to dissent?
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            A no vote can include a reason. The reason is stored with the
            proposal and stays visible with the result, so a decision carries
            the objection that was raised with it.
          </p>
        </section>

        <section>
          <h3 className="text-base font-medium text-zinc-100">
            Is the rest of the site public?
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            The landing pages, the interest list, the ebook library, the course
            catalogue and the app directory are public. Rooms, messages,
            Inbox, dashboards and account settings require an account.
            Private files are served through time-limited signed links.
          </p>
        </section>

        <section>
          <h3 className="text-base font-medium text-zinc-100">
            What does it cost?
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            An account is free. Reading free ebooks and watching courses is
            free. Paid ebooks are set by the author, with a $2.99 minimum, and
            the platform takes 10%. Listing an app is free; paid promotion is shown
            at checkout. Accounts start on Basic ($0); Pro is $4.60/month or
            $45.84/year and Plus is $10.76/month or $107.40/year. Plans change
            limits and tools, not votes.
          </p>
        </section>

        <section>
          <h3 className="text-base font-medium text-zinc-100">
            What about privacy?
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            App analytics are first-party, aggregate and cookie-free. There are
            no advertising trackers. The{" "}
            <Link
              href="/privacy"
              className="text-zinc-300 underline underline-offset-4 hover:text-white"
            >
              Privacy Policy
            </Link>{" "}
            lists what is stored and how to request deletion.
          </p>
        </section>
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
          href="/findem"
          className="btn-pill inline-flex min-h-11 items-center border border-white/[0.16] px-5 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Browse interests
        </Link>
        <Link
          href="/contact"
          className="btn-pill inline-flex min-h-11 items-center border border-white/[0.16] px-5 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Ask a question
        </Link>
      </div>
    </div>
  );
}
