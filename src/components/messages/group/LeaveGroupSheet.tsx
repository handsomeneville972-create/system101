"use client";

import { useActionState, useState } from "react";
import { LogOut, X } from "lucide-react";
import type { FormState } from "@/lib/actions/groups";
import { BottomSheet } from "./BottomSheet";

export function LeaveGroupSheet({
  groupId,
  groupName,
  onClose,
  leaveAction,
}: {
  groupId: string;
  groupName: string;
  onClose: () => void;
  leaveAction: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction, leaving] = useActionState(leaveAction, {});
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <BottomSheet
      kind="group"
      titleId="gc-leave-title"
      onClose={onClose}
      busy={leaving}
    >
      <div className="relative">
        <div className="flex items-center gap-3.5">
          <h2
            id="gc-leave-title"
            className="min-w-0 flex-1 text-[24px] font-bold leading-tight text-white"
          >
            Leave {groupName}?
          </h2>
          <button
            type="button"
            aria-label="Close leave group"
            disabled={leaving}
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(235,235,235,0.38)] text-white active:scale-95 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-[#a3a3a3]">
          You will lose access to this chat, its signals and the group shelf.
        </p>
        {state.error ? (
          <p
            role="alert"
            className="mt-4 rounded-[12px] border border-[rgba(248,113,113,0.4)] bg-[rgba(127,29,29,0.25)] px-3.5 py-2.5 text-[13px] text-[#fecaca]"
          >
            {state.error}
          </p>
        ) : null}
        <label className="mt-4 flex items-start gap-2.5 rounded-[12px] bg-[#171717] px-3.5 py-3 text-[13.5px] text-white">
          <input
            type="checkbox"
            checked={acknowledged}
            disabled={leaving}
            onChange={(event) => setAcknowledged(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-white"
          />
          <span>I understand I will be removed from this group.</span>
        </label>
        <form action={formAction} className="mt-5 flex gap-2.5">
          <input type="hidden" name="group_id" value={groupId} />
          <button
            type="button"
            disabled={leaving}
            onClick={onClose}
            className="flex-1 rounded-full border border-[rgba(235,235,235,0.38)] py-3.5 text-[14.5px] font-bold text-white active:scale-[0.98] disabled:opacity-50"
          >
            Stay
          </button>
          <button
            type="submit"
            disabled={leaving || !acknowledged}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white py-3.5 text-[14.5px] font-bold text-black active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {leaving ? (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent"
                aria-hidden
              />
            ) : (
              <LogOut size={16} aria-hidden />
            )}
            {leaving ? "Leaving…" : "Leave group"}
          </button>
        </form>
      </div>
    </BottomSheet>
  );
}
