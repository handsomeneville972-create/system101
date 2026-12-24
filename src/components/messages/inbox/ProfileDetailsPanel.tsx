"use client";

import Link from "next/link";
import {
  Check,
  Flag,
  PanelRightClose,
  UserRound,
  VolumeX,
} from "lucide-react";
import { OctAvatar } from "@/components/messages/messages-ui";
import { MessagesMenuItem } from "@/components/messages/messages-ui";
import { presenceText } from "@/lib/messages-reference";
import type { ConversationView } from "./types";

export function ProfileDetailsPanel({
  view,
  now,
  onClose,
  onMute,
  onBlock,
}: {
  view: ConversationView;
  now: number | null;
  onClose: () => void;
  onMute: () => void;
  onBlock: () => void;
}) {
  const presence = presenceText(view, now);
  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[64] bg-black/60 backdrop-blur-[2px] lg:hidden"
      />
      <aside
        id="messages-details-panel"
        aria-label="Conversation details"
        className="chat-scroll drawer-right fixed inset-y-0 right-0 z-[65] flex w-[300px] max-w-[88vw] shrink-0 flex-col overflow-y-auto overflow-x-clip overscroll-contain border-l border-[var(--line-strong)] bg-[#101013] p-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))] shadow-2xl lg:static lg:z-auto lg:min-h-0 lg:w-[260px] lg:rounded-[20px] lg:border lg:border-[var(--line)] lg:bg-[var(--surface)] lg:pt-4 lg:shadow-none"
      >
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 text-[15px] font-bold tracking-tight">
            Conversation
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile details"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <PanelRightClose size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <OctAvatar
            src={view.avatar}
            name={view.name}
            size={72}
            badge={view.activeNow}
          />
          <p className="mt-2.5 text-[16px] font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">
            {view.name}
          </p>
          <p className="text-[13px] text-[var(--muted)]">{view.handle}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-[var(--silver)]">
            {presence ? `${presence} · ` : ""}
            {view.note}
          </p>
          {view.realProfileHref ? (
            <Link
              href={view.realProfileHref}
              className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <UserRound size={14} aria-hidden="true" />
              View profile
            </Link>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col gap-1 border-t border-[var(--line)] pt-3">
          <MessagesMenuItem
            label={view.muted ? "Unmute notifications" : "Mute notifications"}
            icon={<VolumeX size={16} aria-hidden="true" />}
            onClick={onMute}
          />
          <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
          <MessagesMenuItem
            label={view.blocked ? "Unblock" : "Block"}
            icon={<Flag size={16} aria-hidden="true" />}
            danger
            onClick={onBlock}
          />
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-[13px] text-[var(--muted)]">
          <Check size={14} aria-hidden="true" /> {view.messages.length} messages
          in this thread
        </p>
      </aside>
    </>
  );
}
