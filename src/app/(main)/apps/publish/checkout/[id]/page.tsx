import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, Check, Eye } from "lucide-react";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { signPaths } from "@/lib/data/apps";
import { PublishPayButton } from "@/components/apps/PublishPayButton";
import { categoryLabel, pricingLabel } from "@/lib/app-fields";

export const instant = false;

export const metadata: Metadata = {
  title: "Publish your app",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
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
            href={`/auth/sign-in?next=${encodeURIComponent(`/apps/publish/checkout/${id}`)}`}
            className="underline"
          >
            sign in
          </Link>{" "}
          to continue.
        </p>
      </div>
    );
  }

  const sb = await supabaseServer();
  const { data: app } = await sb
    .from("apps")
    .select(
      "id,slug,title,tagline,category,pricing,platforms,icon_path,screenshot_paths,status,uploader_id"
    )
    .eq("id", id)
    .maybeSingle();

  if (!app || app.uploader_id !== user.id) notFound();
  if (app.status === "approved" || app.status === "live_under_review") {
    redirect(`/apps/${app.slug ?? app.id}`);
  }
  if (app.status !== "unpaid") notFound();

  const canonical = app.slug ?? app.id;
  const iconPath = (app.icon_path as string | null) ?? null;
  const icons = await signPaths("app-icons", iconPath ? [iconPath] : []);
  const iconUrl = iconPath ? icons[iconPath] ?? null : null;
  const screenshots = ((app.screenshot_paths as string[] | null) ?? []).length;
  const platforms = ((app.platforms as string[] | null) ?? []).length;

  const feeCents = Number(process.env.APP_LISTING_FEE_CENTS ?? 499);
  const fee = `$${(feeCents / 100).toFixed(2)}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-xs text-zinc-400">Final step</p>
      <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
        Publish “{app.title}”.
      </h1>
      <p className="mt-1.5 text-sm leading-6 text-zinc-400">
        Your listing is private until this one-time fee clears.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-[minmax(0,1fr)_260px]">
        <div className="card p-5">
          <div className="flex items-start gap-4">
            <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-white/[0.04]">
              {iconUrl ? (
                <Image
                  src={iconUrl}
                  alt=""
                  fill
                  unoptimized
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-lg font-semibold text-zinc-400">
                  {app.title.charAt(0).toUpperCase()}
                </span>
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-medium text-zinc-100">{app.title}</p>
              {app.tagline ? (
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-400">
                  {app.tagline}
                </p>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {app.category ? (
                  <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                    {categoryLabel(app.category)}
                  </span>
                ) : null}
                {app.pricing ? (
                  <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                    {pricingLabel(app.pricing)}
                  </span>
                ) : null}
                <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                  {screenshots} screenshot{screenshots === 1 ? "" : "s"}
                </span>
                {platforms > 0 ? (
                  <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                    {platforms} platform{platforms === 1 ? "" : "s"}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <Link
              href={`/apps/${canonical}?preview=1`}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-zinc-200"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden />
              Preview the full listing
            </Link>
            <Link
              href={`/apps/publish/edit/${app.id}`}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-zinc-300"
            >
              Edit details
              <ArrowUpRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
        </div>

        <div className="card p-5">
          <dl className="space-y-2 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-zinc-400">Listing fee</dt>
              <dd className="text-lg font-medium tabular-nums text-zinc-100">{fee}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <dt className="text-zinc-400">Billing</dt>
              <dd className="text-zinc-400">One-time</dd>
            </div>
          </dl>
          <ul className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 text-[11px] leading-4 text-zinc-400">
            <li className="flex gap-2">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-zinc-400" aria-hidden />
              Listing goes live to the public the moment payment clears, with an Under
              review badge until approved.
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-zinc-400" aria-hidden />
              Edits after publishing are free and keep it live.
            </li>
            <li className="flex gap-2">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-zinc-400" aria-hidden />
              The fee is non-refundable once the listing is live.
            </li>
          </ul>
          <PublishPayButton appId={app.id} fee={fee} />
        </div>
      </div>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-400">
        Review guideline: your app is live to the public while under review. Payments are
        processed by Paystack in USD.
      </p>
    </div>
  );
}
