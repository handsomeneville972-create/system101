import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: `What ${SITE.name} collects, why it is collected, who else sees it, and how to ask for a copy of your data or for your account to be deleted.`,
  path: "/privacy",
});

const SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: "Who we are",
    body: [
      `${SITE.name} is a project of ${SITE.legalName}. This policy explains what we collect when you use the service, why we collect it, and the choices you have.`,
    ],
  },
  {
    heading: "What we collect",
    body: [
      "Account and sign-in: your email address and, if you set one, a password stored in hashed form by our auth provider. You can also request a one-time email link instead of a password, or continue with Google.",
      "Google sign-in: if you choose Continue with Google, Google shares your name, email address and profile picture with us. We use them to create or match your account and to fill your profile. Google never shares your Google password with us. You can remove or replace the picture at any time in Settings.",
      "Profile: the display name, interest, bio and goals you enter, plus an avatar image if you upload one.",
      "Community activity: the groups you join, join requests you send or receive, votes you cast (including any reason you leave for a no vote), signal up and down votes, and the invite links created inside your groups.",
      "Content: books you upload or buy, the descriptions and prices you set, reviews and ratings you write, and courses you upload or watch.",
      "Payments: for paid books we keep the transaction reference, amount, status and the email used, processed by Paystack.",
      "Waitlist: if you ask to be notified about the desktop apps, we store your email and which list you joined.",
      "Downloads: we issue time-limited signed links to files, and we log that a download was issued.",
      "App analytics: if you publish an app, we record aggregate listing events (views, outbound clicks, country, device, referring site and campaign tags) tied to a daily rotating anonymous hash. We never store the raw IP address or browser string for analytics.",
      "Technical: server logs such as IP address, browser and timestamps, kept for security and reliability.",
    ],
  },
  {
    heading: "How we use it",
    body: [
      "To run the service: accounts, groups, votes, uploads, downloads and payments.",
      "To send you the messages the service owes you: sign-in links, password resets and, if you asked for them, launch notifications. We do not send marketing email.",
      "To keep the community safe: investigating reports, fraud and abuse.",
      "To show developers aggregate traffic on their own app listings. These analytics are first-party, cookie-free and never used for advertising.",
      "To understand what works, in aggregate only.",
    ],
  },
  {
    heading: "Who else sees it",
    body: [
      "Supabase provides sign-in, including Google sign-in, the database and file storage. Files are private and served through signed links.",
      "Paystack processes payments. Card details never touch our servers.",
      "Our hosting provider serves the site and its static assets.",
      "YouTube and Vimeo host course videos. Loading a course or notes page contacts them, so they see your request like any other site you visit.",
      "We do not sell data, and we do not share it with advertisers.",
    ],
  },
  {
    heading: "Your choices",
    body: [
      "You can edit your profile and avatar at any time from Settings.",
      "You can ask us to delete your account and data. We will delete your profile, groups, content and uploads. Records we must keep for legal or tax reasons, such as payment records, are retained for as long as the law requires.",
      "You can ask what we hold about you, or correct anything inaccurate, by emailing us.",
    ],
  },
  {
    heading: "Cookies",
    body: [
      "We use one essential cookie family: the session cookie that keeps you signed in. App analytics are aggregate and cookie-free; they use a daily rotating anonymous hash, not a stored identifier. We do not run advertising trackers, and we do not build profiles across other websites.",
    ],
  },
  {
    heading: "Changes and contact",
    body: [
      "We will update this page when the policy changes and revise the date below.",
      `Questions, requests or complaints: ${SITE.email}`,
    ],
  },
];

export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <Breadcrumbs
        path="/privacy"
        items={[
          { name: "Home", href: "/" },
          { name: "Privacy", href: "/privacy" },
        ]}
      />
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">Legal</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">Privacy</h1>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
        Last updated: 17 November 2026
      </p>

      <div className="mt-10 space-y-3">
        {SECTIONS.map((s) => (
          <section key={s.heading} className="rounded-xl border border-white/[0.07] bg-[#0a0a0a] p-6 sm:p-7">
            <h2 className="text-sm font-medium text-zinc-100">{s.heading}</h2>
            <div className="mt-3 space-y-2.5">
              {s.body.map((p) => (
                <p key={p} className="text-sm leading-6 text-zinc-400">
                  {p}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
        {SITE.name} · From {SITE.legalName}
      </p>
    </div>
  );
}
