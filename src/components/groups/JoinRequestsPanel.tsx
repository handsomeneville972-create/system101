"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { reviewJoinRequest, type FormState } from "@/lib/actions/groups";
import { profileHref } from "@/lib/urls";

const initial: FormState = {};

function DecisionButtons() {
  const { pending } = useFormStatus();
  return (
    <div className="flex items-center gap-2">
      <button
        name="decision"
        value="approve"
        disabled={pending}
        className="btn-pill bg-white px-4 py-1.5 text-xs font-medium text-black disabled:opacity-50"
      >
        {pending ? "Saving…" : "Approve"}
      </button>
      <button
        name="decision"
        value="decline"
        disabled={pending}
        className="btn-pill border hairline px-4 py-1.5 text-xs text-zinc-200 disabled:opacity-50"
      >
        Decline
      </button>
    </div>
  );
}

function RequestRow({
  slug,
  req,
}: {
  slug: string;
  req: {
    id: string;
    display_name: string | null;
    username: string | null;
    user_id: string;
    reason: string;
  };
}) {
  const [state, action] = useActionState(reviewJoinRequest, initial);
  return (
    <form action={action} className="rounded-lg border hairline p-4">
      <input type="hidden" name="request_id" value={req.id} />
      <input type="hidden" name="slug" value={slug} />
      <p className="text-sm font-medium">
        <Link
          href={profileHref(req.username, req.user_id) ?? `/u/${req.user_id}`}
          className="hover:underline"
        >
          {req.display_name ?? (req.username ? `@${req.username}` : "Applicant")}
        </Link>
      </p>
      <p className="mt-1 whitespace-pre-wrap text-xs text-zinc-400">{req.reason}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <DecisionButtons />
        <input
          name="reason"
          placeholder="Decline reason (optional)"
          className="min-w-[180px] flex-1 rounded-md border hairline bg-black px-2 py-1 text-xs"
        />
      </div>
      {state.error && <p className="mt-2 text-xs text-red-400">{state.error}</p>}
    </form>
  );
}

export function JoinRequestsPanel({
  slug,
  requests,
}: {
  slug: string;
  requests: {
    id: string;
    display_name: string | null;
    username: string | null;
    user_id: string;
    reason: string;
  }[];
}) {
  if (requests.length === 0) {
    return <p className="text-sm text-zinc-500">No open requests.</p>;
  }
  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <RequestRow key={request.id} slug={slug} req={request} />
      ))}
    </div>
  );
}
