"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ChatMember, ChatMessage } from "@/lib/data/messages";
import { Avatar } from "@/components/ui/avatar";

type GroupInfoDrawerProps = {
  open: boolean;
  onClose: () => void;
  group: { name: string; active: boolean };
  slug: string;
  members: ChatMember[];
  meId: string;
  onlineIds: ReadonlySet<string>;
  messages: ChatMessage[];
  onOpenImage: (message: ChatMessage) => void;
};

type Tab = "members" | "media";

export function GroupInfoDrawer({
  open,
  onClose,
  group,
  slug,
  members,
  meId,
  onlineIds,
  messages,
  onOpenImage,
}: GroupInfoDrawerProps) {
  const [tab, setTab] = useState<Tab>("members");

  const media = useMemo(
    () =>
      messages
        .filter((message) => !message.deletedAt && message.attachmentUrl)
        .slice()
        .reverse(),
    [messages]
  );

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Group info"
        className="fixed inset-y-0 right-0 z-[60] flex w-[min(20rem,88vw)] flex-col border-l border-[#1E1E1E] bg-[#0A0A0A] shadow-2xl"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#1E1E1E] px-4">
          <h2 className="text-sm font-semibold text-zinc-100">Group info</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close group info"
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-b border-[#1E1E1E] px-4 py-4">
          <Avatar name={group.name} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-zinc-100">{group.name}</p>
            <p className="mt-0.5 text-[11px] text-[#71717A]">
              {members.length} {members.length === 1 ? "member" : "members"} ·{" "}
              {group.active ? "active" : "forming"}
            </p>
          </div>
          <Link
            href={`/groups/${slug}`}
            aria-label={`Open ${group.name} group page`}
            title="Open group page"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#262626] text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="flex shrink-0 gap-1 border-b border-[#1E1E1E] px-3 py-2">
          {(
            [
              ["members", `Members ${members.length}`],
              ["media", `Media ${media.length}`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              aria-pressed={tab === value}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                tab === value
                  ? "bg-white/[0.08] text-white"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
          {tab === "members" ? (
            <ul className="space-y-0.5">
              {members.map((member) => {
                const online = member.id === meId || onlineIds.has(member.id);
                return (
                  <li key={member.id}>
                    <Link
                      href={`/u/${member.id}`}
                      className="-mx-1 flex items-center gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                    >
                      <Avatar
                        name={member.name}
                        src={member.avatarUrl}
                        size={40}
                        status={online ? "online" : undefined}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-zinc-200">
                          {member.name}
                          {member.id === meId ? " (you)" : ""}
                        </span>
                        <span
                          className={cn(
                            "block text-[11px]",
                            online ? "text-emerald-400/80" : "text-[#71717A]"
                          )}
                        >
                          {online ? "Online" : "Offline"}
                        </span>
                      </span>
                      {member.role === "leader" && (
                        <span className="rounded-full border border-[#2E2E2E] px-2 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
                          Leader
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : media.length === 0 ? (
            <p className="px-2 py-8 text-center text-xs text-[#71717A]">
              No shared media yet.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1">
              {media.map((message) => (
                <button
                  key={message.id}
                  type="button"
                  onClick={() => onOpenImage(message)}
                  aria-label={`Open image from ${message.senderName}`}
                  className="aspect-square overflow-hidden rounded-md border border-[#262626] bg-[#0B0B0B] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={message.attachmentUrl as string}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
