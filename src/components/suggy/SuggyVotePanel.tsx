"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ChevronsDown, ChevronsUp } from "lucide-react";
import type { GroupSignal } from "@/lib/data/suggy";
import { voteSuggy, type FormState } from "@/lib/actions/suggy";

const initial: FormState = {};

function VoteButtons({ myVote }: { myVote: boolean | null }) {
  const { pending } = useFormStatus();
  const base =
    "inline-flex h-8 w-9 items-center justify-center rounded-full transition disabled:opacity-50";
  return (
    <span className="inline-flex items-center rounded-full border border-[var(--line-strong)] bg-black/40 p-0.5">
      <button
        name="vote"
        value="up"
        aria-label="Vote for this signal"
        aria-pressed={myVote === true}
        disabled={pending || myVote !== null}
        className={`${base} ${
          myVote === true ? "bg-white text-zinc-950" : "text-zinc-200 hover:bg-[var(--surface-3)]"
        }`}
      >
        <ChevronsUp size={17} strokeWidth={2.6} aria-hidden />
      </button>
      <button
        name="vote"
        value="down"
        aria-label="Vote against this signal"
        aria-pressed={myVote === false}
        disabled={pending || myVote !== null}
        className={`${base} ${
          myVote === false ? "bg-white text-zinc-950" : "text-zinc-200 hover:bg-[var(--surface-3)]"
        }`}
      >
        <ChevronsDown size={17} strokeWidth={2.6} aria-hidden />
      </button>
    </span>
  );
}

function hoursLeft(decideBy: string) {
  const ms = new Date(decideBy).getTime() - Date.now();
  if (ms <= 0) return "ended";
  return `${Math.ceil(ms / 3600000)}h left`;
}

function SignalRow({ slug, signal }: { slug: string; signal: GroupSignal }) {
  const [state, action] = useActionState(voteSuggy, initial);
  const voting = signal.status === "voting";

  return (
    <form action={action} className="card p-4">
      <input type="hidden" name="suggy_id" value={signal.id} />
      <input type="hidden" name="slug" value={slug} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium">{signal.title}</p>
          {signal.description && (
            <p className="mt-1 text-xs text-zinc-400">{signal.description}</p>
          )}
          {signal.hashtags?.length ? (
            <p className="mt-1 text-xs text-zinc-500">
              {signal.hashtags.map((h) => `#${h}`).join(" ")}
            </p>
          ) : null}
        </div>
        <span className="shrink-0 text-xs text-zinc-500">
          {voting
            ? `${signal.votes_yes} yes · ${signal.votes_no} no · ${hoursLeft(signal.decide_by)}`
            : signal.status}
        </span>
      </div>

      {voting && (
        <div className="mt-3 flex items-center gap-3">
          <VoteButtons myVote={signal.my_vote} />
          <input
            name="reason"
            placeholder="Reason if no (required to downvote)"
            className="flex-1 rounded-md border hairline bg-black px-2 py-1 text-xs"
          />
        </div>
      )}

      {signal.my_vote !== null && voting && (
        <p className="mt-2 text-xs text-zinc-500">
          You voted {signal.my_vote ? "yes" : "no"}.
        </p>
      )}
      {signal.status === "rejected" && signal.outcome_reason && (
        <p className="mt-2 text-xs text-zinc-500">Dissenter: {signal.outcome_reason}</p>
      )}
      {state.error && <p className="mt-2 text-xs text-red-400">{state.error}</p>}
    </form>
  );
}

export function SuggyVotePanel({
  slug,
  signals,
}: {
  slug: string;
  signals: GroupSignal[];
}) {
  if (signals.length === 0) {
    return <p className="text-sm text-zinc-500">No signals yet.</p>;
  }
  return (
    <div className="space-y-3">
      {signals.map((s) => (
        <SignalRow key={s.id} slug={slug} signal={s} />
      ))}
    </div>
  );
}
