import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  LayoutGrid,
  Wallet,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { getProfile, getUser } from "@/lib/auth";
import { analyticsFor, ctr } from "@/lib/data/analytics";
import { maskedPayoutAccount } from "@/lib/payout-types";
import { payoutAccount, payoutMinimumCents, sellerEarnings } from "@/lib/data/earnings";
import { usd } from "@/lib/money";

export const instant = false;

const LINK_PILL =
  "btn-pill inline-flex items-center gap-1.5 border hairline px-4 py-2 text-[13px] font-semibold text-zinc-200 transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

/**
 * Profile dashboard. Apps and earnings used to sit in the sidebar; they now
 * live here, reachable from the profile, and link to the detailed pages.
 */
export default async function DashboardPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/dashboard");

  const [profile, analytics, earnings, account] = await Promise.all([
    getProfile(),
    analyticsFor(null, 30),
    sellerEarnings(),
    payoutAccount(),
  ]);

  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "you";
  const handle = profile?.username ? `@${profile.username}` : null;
  const profileHref = profile?.username ? `/@${profile.username}` : "/home";

  const apps = analytics?.apps.slice(0, 4) ?? [];
  const pending = earnings?.payouts.find((payout) => payout.status === "requested");
  const minimum = payoutMinimumCents();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <header className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className="fm-glyph h-11 w-11 rounded-[12px] ring-1 ring-inset ring-white/15"
        >
          <BarChart3 className="h-5 w-5" strokeWidth={1.6} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[32px]">
            Dashboard
          </h1>
          <p className="truncate text-sm text-zinc-400">
            Apps, reach and earnings for {name}
            {handle ? ` · ${handle}` : ""}
          </p>
        </div>
        <Link href={profileHref} className={LINK_PILL}>
          View profile <ArrowRight size={14} aria-hidden />
        </Link>
      </header>

      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Views 30d"
          value={(analytics?.totals.views ?? 0).toLocaleString("en-US")}
          hint="App listing views"
        />
        <StatCard
          label="Clicks 30d"
          value={(analytics?.totals.clicks ?? 0).toLocaleString("en-US")}
          hint="Outbound to your apps"
        />
        <StatCard
          label="CTR 30d"
          value={`${ctr(analytics?.totals.clicks ?? 0, analytics?.totals.views ?? 0).toFixed(1)}%`}
          hint="Clicks ÷ views"
        />
        <StatCard
          label="Available"
          value={usd(earnings?.available_cents ?? 0)}
          hint={
            pending
              ? `${usd(pending.amount_cents)} in review`
              : `Net ${usd(earnings?.net_cents ?? 0)} from book sales`
          }
        />
      </div>

      {!analytics && (
        <p className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          App analytics did not load. Refresh the page to try again.
        </p>
      )}

      <section aria-labelledby="dash-apps" className="card mt-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="dash-apps"
            className="flex items-center gap-2 text-base font-semibold"
          >
            <LayoutGrid size={17} aria-hidden /> My apps
          </h2>
          <Link
            href="/dashboard/apps"
            className="text-[13px] text-zinc-400 hover:text-white"
          >
            Full analytics
          </Link>
        </div>

        {apps.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed hairline px-5 py-8 text-center">
            <p className="text-sm text-zinc-300">No listings yet.</p>
            <p className="mt-1 text-[13px] text-zinc-500">
              Share an app and see who finds it.
            </p>
            <Link
              href="/apps/publish"
              className="btn-pill mt-4 inline-flex bg-white px-5 py-2 text-[13px] font-semibold text-black hover:bg-zinc-200"
            >
              Share your app
            </Link>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {apps.map((app) => (
              <li key={app.id}>
                <Link
                  href={`/apps/${app.slug ?? app.id}`}
                  className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-white/[0.03]"
                >
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border hairline bg-white/5">
                    {app.icon_url ? (
                      <Image
                        src={app.icon_url}
                        alt=""
                        fill
                        unoptimized
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
                        {app.title.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-zinc-100">
                      {app.title}
                    </span>
                    <span className="block truncate text-xs text-zinc-500">
                      {app.views.toLocaleString("en-US")} views ·{" "}
                      {app.clicks.toLocaleString("en-US")} clicks
                    </span>
                  </span>
                  <ArrowRight size={14} className="text-zinc-600" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t hairline pt-4">
          <Link href="/dashboard/apps" className={LINK_PILL}>
            Manage listings
          </Link>
          <Link href="/apps/publish" className={LINK_PILL}>
            Share an app
          </Link>
        </div>
      </section>

      <section aria-labelledby="dash-earnings" className="card mt-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="dash-earnings"
            className="flex items-center gap-2 text-base font-semibold"
          >
            <Wallet size={17} aria-hidden /> Earnings
          </h2>
          <Link
            href="/dashboard/earnings"
            className="text-[13px] text-zinc-400 hover:text-white"
          >
            Sales and payouts
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["Gross", usd(earnings?.gross_cents ?? 0)],
            ["Fee", usd(earnings?.fee_cents ?? 0)],
            ["Net", usd(earnings?.net_cents ?? 0)],
            ["Available", usd(earnings?.available_cents ?? 0)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl bg-white/[0.03] px-3.5 py-3"
            >
              <p className="truncate text-[18px] font-semibold tabular-nums">
                {value}
              </p>
              <p className="text-[11px] text-zinc-500">{label}</p>
            </div>
          ))}
        </div>

        <p className="mt-3 text-[13px] text-zinc-400">
          {maskedPayoutAccount(account)
            ? `Payouts go to ${maskedPayoutAccount(account)}.`
            : "Add payout details to request a payout."}{" "}
          Minimum {usd(minimum)}.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t hairline pt-4">
          <Link href="/dashboard/earnings" className={LINK_PILL}>
            Open earnings
          </Link>
          <Link href="/settings/payouts" className={LINK_PILL}>
            Payout details
          </Link>
          <Link href="/ebooku/upload" className={LINK_PILL}>
            <BookOpen size={14} aria-hidden /> Upload a book
          </Link>
        </div>
      </section>
    </div>
  );
}
