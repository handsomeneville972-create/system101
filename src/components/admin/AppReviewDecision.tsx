"use client";

import { useState, useTransition } from "react";
import { approveApp } from "@/lib/actions/apps";

export function AppReviewDecision({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function approve() {
    setError(null);
    startTransition(async () => {
      const result = await approveApp(id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={approve}
        className="rounded-full bg-white px-3 py-1 text-xs font-medium text-black disabled:opacity-50"
      >
        {pending ? "Approving…" : "Approve"}
      </button>
      {error && <span className="text-[11px] text-red-400">{error}</span>}
    </div>
  );
}
