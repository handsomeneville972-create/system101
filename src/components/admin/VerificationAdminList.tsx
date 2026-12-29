"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Loader2 } from "lucide-react";
import { setProfileVerificationAdmin } from "@/lib/actions/admin-verifications";

type Row = {
  id: string;
  name: string;
  username: string | null;
  verified: boolean;
  verifiedAt: string | null;
  createdAt: string;
};

export function VerificationAdminList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggle = async (row: Row) => {
    setBusy(row.id);
    setError(null);
    try {
      const result = await setProfileVerificationAdmin(row.id, !row.verified);
      if (!result.ok) throw new Error(result.error ?? "Could not update verification.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update verification.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="mt-5 rounded-[20px] border border-white/10 bg-[#08080a] p-4">
      {error ? (
        <p role="alert" className="mb-3 text-[12.5px] font-semibold text-red-300">
          {error}
        </p>
      ) : null}
      {rows.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-zinc-500">No members found.</p>
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-[14px] font-bold text-white">
                  {row.name}
                  {row.verified ? (
                    <BadgeCheck size={15} className="shrink-0 text-white" aria-label="Verified account" />
                  ) : null}
                </p>
                <p className="truncate text-[12.5px] text-zinc-500">
                  {row.username ? `@${row.username}` : "No username"}
                  {row.verified && row.verifiedAt
                    ? ` · verified ${new Date(row.verifiedAt).toLocaleDateString()}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={busy === row.id}
                onClick={() => void toggle(row)}
                className={
                  row.verified
                    ? "inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 px-4 text-[12.5px] font-bold text-zinc-200 hover:bg-white/[0.07] disabled:opacity-50"
                    : "inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-extrabold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
                }
              >
                {busy === row.id ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                {row.verified ? "Remove verification" : "Verify"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
