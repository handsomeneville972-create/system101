"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Megaphone, Pause, Play } from "lucide-react";
import { setAdCampaignPaused } from "@/lib/actions/settings";
import { adPriceKesCents, formatKes, type AdCampaignRecord } from "@/lib/app-ads";

const PILL_BTN =
  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3.5 text-[12px] font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50";
const PILL_PRIMARY =
  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[12px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50";

function dateLabel(iso: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusLabel(status: AdCampaignRecord["status"]) {
  if (status === "pending_payment") return "Pending payment";
  if (status === "active") return "Active";
  if (status === "paused") return "Paused";
  return "Expired";
}

export function SettingsAdsSection({
  campaigns,
  onToast,
}: {
  campaigns: AdCampaignRecord[];
  onToast: (message: string) => void;
}) {
  const router = useRouter();
  const [now] = useState(() => Date.now());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const togglePaused = async (campaign: AdCampaignRecord) => {
    if (busy) return;
    const pause = campaign.status === "active";
    setBusy(`pause:${campaign.id}`);
    setError(null);
    try {
      const result = await setAdCampaignPaused(campaign.id, pause);
      if (!result.ok) {
        setError(result.error ?? "Could not update the campaign.");
        return;
      }
      onToast(pause ? "Campaign paused" : "Campaign resumed");
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const extend = async (
    campaign: AdCampaignRecord,
    billing: "monthly" | "yearly"
  ) => {
    if (busy) return;
    setBusy(`extend:${campaign.id}:${billing}`);
    setError(null);
    try {
      const res = await fetch("/api/checkout/app-ad", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ campaignId: campaign.id, billing }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Could not start the extension checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Could not start the extension checkout.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[16px] font-bold tracking-tight">
              <Megaphone size={17} aria-hidden />
              Sponsored placements
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
              Ad campaigns are prepaid for a fixed period. Pause or resume
              delivery while the period is active, or extend the end date by
              paying for another month or year. Auto-renewing subscriptions are
              not enabled.
            </p>
          </div>
          <Link href="/apps?tab=advertise" className={PILL_BTN}>
            Create campaign
            <ExternalLink size={13} aria-hidden />
          </Link>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-[13px] font-semibold text-red-300">
            {error}
          </p>
        ) : null}

        {campaigns.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-[var(--line-strong)] px-4 py-6 text-center text-[13px] text-[var(--muted)]">
            No ad campaigns yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {campaigns.map((campaign) => {
              const ended =
                Boolean(campaign.ends_at) &&
                Date.parse(String(campaign.ends_at)) <= now;
              const canPause =
                campaign.status === "active" && !ended;
              const canResume = campaign.status === "paused" && !ended;
              const canExtend =
                campaign.status !== "pending_payment";
              return (
                <article
                  key={campaign.id}
                  className="flex flex-col rounded-2xl border border-[var(--line)] bg-black/30 p-4"
                >
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold">
                        {campaign.brand_name}
                      </p>
                      <p className="truncate text-[12px] text-[var(--muted)]">
                        {campaign.pitch}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        campaign.status === "active" && !ended
                          ? "bg-emerald-400/15 text-emerald-300"
                          : campaign.status === "pending_payment"
                            ? "bg-amber-200/15 text-amber-200"
                            : "bg-[var(--surface-3)] text-[var(--silver)]"
                      }`}
                    >
                      {ended && campaign.status === "active"
                        ? "Expired"
                        : statusLabel(campaign.status)}
                    </span>
                  </div>
                  <p className="mt-2 text-[12px] font-semibold text-[var(--silver)]">
                    {campaign.tier[0].toUpperCase() + campaign.tier.slice(1)} ·{" "}
                    {campaign.billing} · {formatKes(campaign.price_kes_cents)}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                    {campaign.placements.includes("home-video") ? "Home feed video" : "Apps directory"}
                    {campaign.starts_at ? ` · Starts ${dateLabel(campaign.starts_at)}` : ""}
                    {campaign.ends_at ? ` · Ends ${dateLabel(campaign.ends_at)}` : ""}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-black/30 px-2 py-2">
                      <p className="text-[15px] font-bold">{campaign.impressions}</p>
                      <p className="text-[11px] font-semibold text-[var(--muted)]">
                        Impressions
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/30 px-2 py-2">
                      <p className="text-[15px] font-bold">{campaign.clicks}</p>
                      <p className="text-[11px] font-semibold text-[var(--muted)]">
                        Clicks
                      </p>
                    </div>
                  </div>

                  {campaign.status !== "pending_payment" ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {canPause ? (
                        <button
                          type="button"
                          disabled={Boolean(busy)}
                          onClick={() => void togglePaused(campaign)}
                          className={PILL_BTN}
                        >
                          <Pause size={13} aria-hidden />
                          Pause
                        </button>
                      ) : null}
                      {canResume ? (
                        <button
                          type="button"
                          disabled={Boolean(busy)}
                          onClick={() => void togglePaused(campaign)}
                          className={PILL_BTN}
                        >
                          <Play size={13} aria-hidden />
                          Resume
                        </button>
                      ) : null}
                      {canExtend ? (
                        <>
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => void extend(campaign, "monthly")}
                            className={PILL_PRIMARY}
                          >
                            +1 month ·{" "}
                            {formatKes(adPriceKesCents(campaign.tier, "monthly"))}
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(busy)}
                            onClick={() => void extend(campaign, "yearly")}
                            className={PILL_BTN}
                          >
                            +1 year ·{" "}
                            {formatKes(adPriceKesCents(campaign.tier, "yearly"))}
                          </button>
                        </>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-3 text-[12px] text-[var(--muted)]">
                      Finish the original checkout to activate this campaign.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
