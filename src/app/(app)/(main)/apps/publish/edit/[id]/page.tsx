import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Rocket } from "lucide-react";
import { AppWizard } from "@/components/apps/AppWizard";
import { getUser } from "@/lib/auth";
import { appForOwner } from "@/lib/data/apps";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit your app",
  robots: { index: false, follow: false },
};

function feeLabel() {
  const cents = Number(process.env.APP_LISTING_FEE_CENTS ?? 499);
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function EditAppPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-sm text-zinc-400">
          Please{" "}
          <Link
            href={`/auth/sign-in?next=${encodeURIComponent(`/apps/publish/edit/${id}`)}`}
            className="underline"
          >
            sign in
          </Link>{" "}
          to edit your listing.
        </p>
      </div>
    );
  }

  const app = await appForOwner(id);
  if (!app) notFound();

  const canonical = app.slug ?? app.id;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href={`/apps/${canonical}${(app.status === "approved" || app.status === "live_under_review") ? "" : "?preview=1"}`}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-zinc-300"
          >
            <ArrowLeft className="h-3 w-3" aria-hidden />
            Back to listing
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
            Edit “{app.title}”.
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-zinc-400">
            {app.status === "live_under_review"
              ? "Saving updates the live listing. It stays live to the public under review until approved, and you are never charged again."
              : app.status === "approved"
                ? "Saving updates the live listing. It stays live and you are never charged again."
                : "This listing is still private and unpaid. Saving keeps it private until you pay the listing fee."}
          </p>
        </div>
        {(app.status === "approved" || app.status === "live_under_review") ? (
          <Link
            href={`/apps/${canonical}`}
            className="inline-flex shrink-0 items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-zinc-300"
          >
            <Rocket className="h-3 w-3" aria-hidden />
            View live listing
          </Link>
        ) : null}
      </div>

      <div className="mt-6">
        <AppWizard existing={app} feeLabel={feeLabel()} />
      </div>
    </div>
  );
}
