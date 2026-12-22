"use client";

import Link from "next/link";
import { ChevronsDown, ChevronsUp, ShieldCheck } from "lucide-react";
import type { GroupChatSignal } from "@/lib/data/group-chat";
import {
  OctFrame,
  OwnAvatar,
  SpiderWeb,
  endsInLabel,
  passThresholdLabel,
  signalHasEnded,
  signalPassPct,
  signalTotal,
} from "./group-ui";

type SignalCardProps = {
  signal: GroupChatSignal;
  now: number;
  highlighted?: boolean;
  busy?: "up" | "down" | null;
  onVote: (signal: GroupChatSignal, side: "up" | "down") => void;
  onPhoto?: (url: string) => void;
};

export function SignalCard({
  signal,
  now,
  highlighted,
  busy,
  onVote,
  onPhoto,
}: SignalCardProps) {
  const total = signalTotal(signal);
  const pct = signalPassPct(signal);
  const passed = signal.status === "published";
  const expired = signalHasEnded(signal, now);
  const rejected = signal.status === "rejected" || (!passed && expired);
  const canVote = !signal.own && !passed && !expired && !busy;
  const media = signal.media[0] ?? null;
  const tags = signal.hashtags.map((tag) => (tag.startsWith("#") ? tag : `#${tag}`));

  const segment = (side: "up" | "down", count: number) => {
    const selected = signal.currentUserVote === side;
    const Icon = side === "up" ? ChevronsUp : ChevronsDown;
    const label =
      side === "up"
        ? `Vote for ${signal.title}. ${count} upvotes`
        : `Vote against ${signal.title}. ${count} downvotes`;
    return (
      <button
        type="button"
        disabled={!canVote}
        onClick={() => onVote(signal, side)}
        aria-label={label}
        aria-pressed={selected}
        className="flex flex-1 items-center justify-center gap-2.5 py-3 transition-colors active:scale-[0.98] disabled:cursor-default"
        style={{
          background: selected ? "#ffffff" : "transparent",
          color: selected ? "#000000" : "#f5f5f4",
          opacity: signal.own ? 0.55 : expired && !passed ? 0.6 : 1,
        }}
      >
        {busy === side ? (
          <span
            className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden
          />
        ) : (
          <Icon size={30} strokeWidth={3.4} />
        )}
        <span className="text-[21px] font-extrabold leading-none">{count}</span>
      </button>
    );
  };

  return (
    <article
      id={`signal-${signal.id}`}
      data-signal-id={signal.id}
      className={`rounded-[18px] border border-[rgba(235,235,235,0.38)] bg-[#151515] p-4 ${
        highlighted ? "gc-card-highlight" : ""
      }`}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <OctFrame size={30} fill="#202020">
          <SpiderWeb size={18} className="text-white" />
        </OctFrame>
        <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#a3a3a3]">
          Suggy signal
        </span>
        <span className="ml-auto shrink-0 text-[12px] text-[#a3a3a3]">
          by {signal.own ? "You" : signal.authorName}
        </span>
        {signal.own ? <OwnAvatar name={signal.authorName} size={30} /> : null}
      </div>

      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="whitespace-pre-line text-[19px] font-bold leading-snug text-white [overflow-wrap:anywhere]">
            {signal.title}
          </h3>
          {signal.body ? (
            <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-[#a3a3a3] [overflow-wrap:anywhere]">
              {signal.body}
            </p>
          ) : null}
        </div>
        {media ? (
          <button
            type="button"
            aria-label={`View photo on ${signal.title}`}
            onClick={() => onPhoto?.(media)}
            className="shrink-0 active:scale-95"
          >
            <img
              src={media}
              alt={signal.title}
              loading="lazy"
              className="h-[68px] w-[68px] rounded-[14px] border border-[rgba(235,235,235,0.14)] object-cover"
            />
          </button>
        ) : null}
      </div>

      {tags.length > 0 ? (
        <p className="mt-2 text-[13px] font-semibold text-[#f5f5f4] [overflow-wrap:anywhere]">
          {tags.join(" ")}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(235,235,235,0.38)] px-3 py-1.5 text-[12.5px] font-semibold text-white">
          <ShieldCheck size={15} />
          {total > 0 ? `${pct}% pass rate` : passThresholdLabel()}
        </span>
        {signal.own ? (
          <span className="text-[12px] text-[#737373]">Your signal</span>
        ) : null}
      </div>

      <div
        className="mt-3.5 flex overflow-hidden rounded-[12px] border border-[rgba(235,235,235,0.38)] bg-black/30"
        role="group"
        aria-label={`Vote on ${signal.title}`}
      >
        {segment("up", signal.upvotes)}
        <span className="w-px self-stretch bg-[rgba(235,235,235,0.38)]" />
        {segment("down", signal.downvotes)}
      </div>

      <div className="mt-3 flex items-center text-[12.5px] text-[#a3a3a3]">
        {passed ? (
          <>
            <span className="flex items-center gap-1.5">
              Passed ·
              <Link
                href={`/suggy?signal=${encodeURIComponent(signal.id)}`}
                className="font-bold text-white underline decoration-[rgba(235,235,235,0.38)] underline-offset-4"
              >
                View in Suggy
              </Link>
            </span>
            <span className="ml-auto">{total} votes</span>
          </>
        ) : rejected ? (
          <span>Ended · {total} votes</span>
        ) : (
          <>
            <span>Ends in {endsInLabel(signal.deadline, now)}</span>
            <span className="ml-auto">{total} votes</span>
          </>
        )}
      </div>
    </article>
  );
}
