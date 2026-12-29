"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, Megaphone } from "lucide-react";
import type { ActiveAdCampaign } from "@/lib/data/app-ads";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  if (document.documentElement.classList.contains("reduce-motion")) return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function HomeVideoAdCard({
  campaign,
  variant = "desktop",
}: {
  campaign: ActiveAdCampaign;
  variant?: "desktop" | "mobile";
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const impressionRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const sendImpression = () => {
      if (impressionRef.current) return;
      impressionRef.current = true;
      void fetch("/api/apps/ads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          campaignId: campaign.id,
          kind: "impression",
          placement: "home-video",
        }),
      }).catch(() => {});
    };
    if (typeof IntersectionObserver === "undefined") {
      sendImpression();
      if (!prefersReducedMotion()) void video.play().catch(() => {});
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          sendImpression();
          if (!prefersReducedMotion()) void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [campaign.id]);

  const trackClick = () => {
    void fetch("/api/apps/ads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        campaignId: campaign.id,
        kind: "click",
        placement: "home-video",
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const isMobile = variant === "mobile";

  return (
    <aside
      className={
        isMobile
          ? "border-b border-[#2f3336] bg-black px-4 py-3"
          : "card static-card relative overflow-hidden p-4 sm:p-5"
      }
      aria-label="Sponsored video ad"
      data-home-ad="true"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-zinc-400">
          <Megaphone size={12} aria-hidden="true" /> Sponsored
        </p>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[9.5px] font-semibold text-zinc-400">
          Ad
        </span>
      </div>

      <div className={isMobile ? "mt-2" : "mt-2.5 flex items-start justify-between gap-3"}>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold tracking-tight text-white">
            {campaign.brand_name}
          </p>
          <p
            className={
              isMobile
                ? "mt-0.5 text-[13px] leading-snug text-zinc-300"
                : "mt-0.5 text-[13px] leading-relaxed text-zinc-300"
            }
          >
            {campaign.pitch}
          </p>
        </div>
      </div>

      {campaign.video_url ? (
        <div
          className={
            isMobile
              ? "mt-2.5 overflow-hidden rounded-2xl border border-white/10 bg-black"
              : "mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black"
          }
        >
          <video
            ref={videoRef}
            src={campaign.video_url}
            muted
            loop
            playsInline
            controls
            preload="metadata"
            aria-label={`Sponsored video from ${campaign.brand_name}`}
            className="max-h-[420px] w-full bg-black object-contain"
          />
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-3">
        <a
          href={campaign.destination_url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={trackClick}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          {campaign.cta || "Learn more"}
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <span className="text-[10.5px] text-zinc-500">
          Shown on Basic · hidden for Pro and Plus
        </span>
      </div>
    </aside>
  );
}
