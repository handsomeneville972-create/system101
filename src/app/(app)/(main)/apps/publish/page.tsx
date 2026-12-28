import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getProfile } from "@/lib/auth";
import { AppWizard } from "@/components/apps/AppWizard";

export const instant = false;

export const metadata: Metadata = {
  title: "Share your app",
  robots: { index: false, follow: false },
};

function feeLabel() {
  const cents = Number(process.env.APP_LISTING_FEE_CENTS ?? 499);
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function PublishPage() {
  const profile = await getProfile();

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-zinc-400">
          Please{" "}
          <Link href="/auth/sign-in?next=%2Fapps%2Fpublish" className="underline">
            sign in
          </Link>{" "}
          to share your app.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-zinc-400">One-time listing · {feeLabel()}</p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
            Share your app.
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-400">
            Four short steps. Everything you enter appears in the preview on the right,
            and again in full before you pay.
          </p>
        </div>
        <Link
          href="/apps"
          className="inline-flex shrink-0 items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-zinc-300"
        >
          Browse the directory
          <ArrowUpRight className="h-3 w-3" aria-hidden />
        </Link>
      </div>

      <div className="mt-6">
        <AppWizard feeLabel={feeLabel()} />
      </div>
    </div>
  );
}
