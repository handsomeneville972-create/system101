import type { Metadata } from "next";
import Link from "next/link";
import { Mail, ShieldCheck, UserRound } from "lucide-react";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: `Contact ${SITE.name} by email for account help, privacy requests, payment questions, and security reports. ${SITE.email}.`,
  path: "/contact",
});

const TOPICS = [
  {
    icon: UserRound,
    title: "Account and access",
    body: "Sign-in trouble, a locked account, a username change, or help getting into a room you were voted into.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy, safety and security",
    body: "Data access or deletion requests, reports about a member or a room, or a vulnerability you want to disclose privately.",
  },
  {
    icon: Mail,
    title: "Payments and publishing",
    body: "A Paystack charge, an ebook download, an app listing, or a payout that does not look right.",
  },
] as const;

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <Breadcrumbs
        path="/contact"
        items={[
          { name: "Home", href: "/" },
          { name: "Contact", href: "/contact" },
        ]}
      />

      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
        Contact
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
        Talk to a person.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-zinc-400">
        Email is the support channel for {SITE.name}. Include the email on your
        account and, where it helps, the page you were on. Do not send
        passwords, card numbers or one-time sign-in links.
      </p>

      <div className="card mt-8 p-6 sm:p-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          Support email
        </p>
        <a
          href={`mailto:${SITE.email}`}
          className="mt-2 inline-flex min-h-11 items-center text-xl font-medium text-white underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:text-2xl"
        >
          {SITE.email}
        </a>
        <p className="mt-3 text-sm leading-6 text-zinc-400">
          {SITE.name} is a members' network for builders. There is no public
          phone line or walk-in address.
        </p>
      </div>

      <h2 className="mt-14 text-2xl font-semibold tracking-[-0.03em]">
        What to write about
      </h2>
      <div className="mt-6 space-y-3">
        {TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <section key={topic.title} className="card flex gap-4 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03]">
                <Icon className="h-5 w-5 text-zinc-300" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-medium text-zinc-100">
                  {topic.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-zinc-400">
                  {topic.body}
                </p>
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-10 text-sm leading-6 text-zinc-400">
        Before you write, the{" "}
        <Link
          href="/how-it-works"
          className="text-zinc-300 underline underline-offset-4 hover:text-white"
        >
          How it works
        </Link>{" "}
        page covers rooms, voting windows and payouts. The{" "}
        <Link
          href="/privacy"
          className="text-zinc-300 underline underline-offset-4 hover:text-white"
        >
          Privacy Policy
        </Link>{" "}
        explains what is stored and how to ask for it back.
      </p>
    </div>
  );
}
