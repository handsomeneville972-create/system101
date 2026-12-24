"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ChevronsDown, ChevronsUp } from "lucide-react";
import type { FeedSignal } from "@/lib/data/suggy";
import { voteGlobalSuggy, type FormState } from "@/lib/actions/suggy";

const initial: FormState = {};

function Score() {
  const { pending } = useFormStatus();
  return pending ? <span className="text-xs text-zinc-500">…</span> : null;
}

export function SuggyCard({ signal }: { signal: FeedSignal }) {
  const [state, action] = useActionState(voteGlobalSuggy, initial);
  const total = signal.ups + signal.downs;
  const rate = total === 0 ? 0 : Math.round((signal.ups / total) * 100);

  return (
    <form action={action} className="card static-card flex flex-col p-4">
      <input type="hidden" name="suggy_id" value={signal.id} />
      <div className="flex items-center gap-2">
        <span className="rounded-full border border-[var(--line)] bg-[var(--surface-3)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--silver)]">
          Passed signal
        </span>
        <span className="ml-auto truncate text-[12px] text-[var(--muted)]">
          {signal.group_slug ? (
            <a href={`/groups/${signal.group_slug}`} className="hover:text-white">
              {signal.group_name ?? "Group"}
            </a>
          ) : (
            "Group"
          )}
        </span>
      </div>

      <h3 className="card-title mt-3 text-[16px] font-bold leading-snug tracking-tight [overflow-wrap:anywhere]">
        {signal.title}
      </h3>
      {signal.description && (
        <p className="mt-1.5 flex-1 text-[14px] leading-relaxed text-[var(--silver)] [overflow-wrap:anywhere]">
          {signal.description}
        </p>
      )}
      {signal.hashtags?.length ? (
        <p className="mt-2 text-[13px] font-medium text-zinc-300">
          {signal.hashtags.map((h) => `#${h}`).join(" ")}
        </p>
      ) : null}

      <div className="card-stats mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-gradient-to-b from-zinc-100 to-zinc-400 px-2.5 py-1 text-[12px] font-bold text-zinc-950">
          {rate}% pass rate
        </span>
        <span className="inline-flex items-center rounded-full border border-[var(--line-strong)] bg-black/40 p-0.5">
          <button
            name="vote"
            value="up"
            aria-label={`Vote for ${signal.title}`}
            aria-pressed={signal.my_vote === true}
            disabled={signal.my_vote !== null}
            className={`inline-flex h-8 w-9 items-center justify-center rounded-full transition disabled:opacity-60 ${
              signal.my_vote === true
                ? "bg-white text-zinc-950"
                : "text-zinc-200 hover:bg-[var(--surface-3)]"
            }`}
          >
            <ChevronsUp size={17} strokeWidth={2.6} aria-hidden />
          </button>
          <button
            name="vote"
            value="down"
            aria-label={`Vote against ${signal.title}`}
            aria-pressed={signal.my_vote === false}
            disabled={signal.my_vote !== null}
            className={`inline-flex h-8 w-9 items-center justify-center rounded-full transition disabled:opacity-60 ${
              signal.my_vote === false
                ? "bg-white text-zinc-950"
                : "text-zinc-200 hover:bg-[var(--surface-3)]"
            }`}
          >
            <ChevronsDown size={17} strokeWidth={2.6} aria-hidden />
          </button>
        </span>
        <Score />
        {state.error && <p className="text-[11px] text-red-400">{state.error}</p>}
      </div>
    </form>
  );
}
