"use client";

import { MessageCircle, X } from "lucide-react";
import type { GroupChatMember } from "@/lib/data/group-chat";
import { OctAvatar, OnlineWeb } from "./group-ui";

function roleLabel(role: string): string {
  return role.replace(/[_-]+/g, " ").trim() || "member";
}

export function MemberSheet({
  member,
  meId,
  online,
  busy,
  onClose,
  onToggleNetwork,
  onMessage,
}: {
  member: GroupChatMember;
  meId: string;
  online: boolean;
  busy: boolean;
  onClose: () => void;
  onToggleNetwork: (member: GroupChatMember) => void;
  onMessage: (member: GroupChatMember) => void;
}) {
  const self = member.id === meId;
  const showOnline = !self && online;
  const role = roleLabel(member.role);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Close member profile"
        onClick={onClose}
        className="absolute right-0 top-0 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(235,235,235,0.14)] bg-[#171717] text-[#a3a3a3] active:scale-95"
      >
        <X size={16} />
      </button>
      <div
        id="gc-member-sheet-title"
        className="flex flex-col items-center gap-3.5 pb-2 pt-3 text-center"
      >
        <OctAvatar name={member.name} size={82} online={showOnline} />
        <div className="min-w-0 max-w-full">
          <h2 className="flex flex-wrap items-center justify-center gap-2 text-[19px] font-bold text-white">
            <span className="min-w-0 [overflow-wrap:anywhere]">{member.name}</span>
            {self ? (
              <span className="rounded-full border border-[rgba(235,235,235,0.38)] px-2.5 py-px text-[10px] font-bold uppercase tracking-wide text-[#a3a3a3]">
                You
              </span>
            ) : (
              <span className="rounded-full border border-[rgba(235,235,235,0.38)] px-2.5 py-px text-[10px] font-bold uppercase tracking-wide text-[#a3a3a3]">
                {role}
              </span>
            )}
          </h2>
          <p className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-[13.5px] text-[#a3a3a3]">
            <span>{member.handle}</span>
            {!self ? (
              <>
                <span aria-hidden>·</span>
                {showOnline ? (
                  <>
                    <OnlineWeb size={13} />
                    <span>online</span>
                  </>
                ) : (
                  <span>offline</span>
                )}
              </>
            ) : null}
          </p>
        </div>

        <div className="flex w-full gap-2.5">
          {!self ? (
            <button
              type="button"
              disabled={busy}
              aria-pressed={member.networked}
              onClick={() => onToggleNetwork(member)}
              className="gc-swirl-edge flex flex-1 items-center justify-center gap-2 rounded-full py-3.5 text-[14.5px] font-bold text-white active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? (
                <span
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
                  aria-hidden
                />
              ) : null}
              {member.networked ? "Networked" : "Network"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onMessage(member)}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white py-3.5 text-[14.5px] font-bold text-black active:scale-[0.98]"
          >
            <MessageCircle size={16} aria-hidden /> Message
          </button>
        </div>

        <div className="grid w-full grid-cols-2 gap-2.5">
          <div className="rounded-[16px] bg-[#171717] px-3 py-4">
            <p className="text-[23px] font-bold leading-none text-white">
              {member.signalsPassed}
            </p>
            <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#a3a3a3]">
              Signals passed
            </p>
          </div>
          <div className="rounded-[16px] bg-[#171717] px-3 py-4">
            <p className="text-[23px] font-bold leading-none text-white">
              {member.booksShelved}
            </p>
            <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#a3a3a3]">
              Books shelved
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
