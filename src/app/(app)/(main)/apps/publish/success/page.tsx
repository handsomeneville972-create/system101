import Link from "next/link";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "Listing status",
  robots: { index: false, follow: false },
};

export default function PublishSuccessPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold">App listings are free.</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Submit your app from the Apps directory. New listings go live to the public
        under review with an Under review badge. Basic and Pro include 1 listing;
        Plus includes up to 5. Paid promotion is optional and separate.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/dashboard/apps"
          className="btn-pill bg-white px-6 py-2.5 text-sm font-medium text-black"
        >
          My apps
        </Link>
        <Link
          href="/apps"
          className="btn-pill border hairline px-6 py-2.5 text-sm text-zinc-300 hover:text-white"
        >
          Back to Apps
        </Link>
      </div>
    </div>
  );
}
