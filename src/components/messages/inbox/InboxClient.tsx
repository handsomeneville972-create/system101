"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, MessageSquarePlus, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { chatListTime } from "@/lib/chat";
import type { InboxThread, DirectPeer } from "@/lib/data/direct-messages";
import { startDirectConversation } from "@/lib/actions/direct-messages";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Avatar } from "@/components/ui/avatar";

function previewOf(thread: InboxThread): string {
  if (!thread.lastAt) return "No messages yet. Say hello.";
  const sender = thread.lastSender ?? "Member";
  if (thread.lastHasImage) {
    return thread.lastBody ? `${sender}: ${thread.lastBody}` : `${sender} sent a photo`;
  }
  return thread.lastBody ? `${sender}: ${thread.lastBody}` : "New conversation";
}

function threadHref(thread: InboxThread): string | null {
  if (thread.kind === "group") return thread.slug ? `/messages/${thread.slug}` : null;
  return thread.username ? `/messages/dm/${thread.username}` : null;
}

export function InboxClient({
  threads,
  candidates,
  directMessagesReady,
}: {
  threads: InboxThread[];
  candidates: DirectPeer[];
  directMessagesReady: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // New messages change unread counts and ordering. Refresh quietly.
  useEffect(() => {
    const sb = supabaseBrowser();
    const schedule = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => router.refresh(), 600);
    };
    const channel = sb
      .channel("inbox:updates")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, schedule)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversation_reads" },
        schedule
      )
      .subscribe();

    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      void sb.removeChannel(channel);
    };
  }, [router]);

  const unreadTotal = threads.reduce((sum, thread) => sum + thread.unreadCount, 0);
  const trimmed = query.trim().toLowerCase();

  const visible = useMemo(() => {
    return threads.filter((thread) => {
      if (unreadOnly && thread.unreadCount === 0) return false;
      if (!trimmed) return true;
      return (
        thread.title.toLowerCase().includes(trimmed) ||
        (thread.lastBody ?? "").toLowerCase().includes(trimmed) ||
        (thread.username ?? "").toLowerCase().includes(trimmed)
      );
    });
  }, [threads, trimmed, unreadOnly]);

  async function openWith(peer: DirectPeer) {
    if (startingId) return;
    setError(null);
    if (peer.username) {
      setPickerOpen(false);
      router.push(`/messages/dm/${peer.username}`);
      return;
    }
    setStartingId(peer.id);
    const result = await startDirectConversation(peer.id);
    setStartingId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const target = result.username ?? peer.username;
    if (!target) {
      setError("This member has no username yet.");
      return;
    }
    setPickerOpen(false);
    router.push(`/messages/dm/${target}`);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#f5f5f4]">Messages</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {unreadTotal > 0
              ? `${unreadTotal} unread across ${threads.length} conversation${threads.length === 1 ? "" : "s"}`
              : "Group chats and direct messages with your people."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setPickerOpen(true);
          }}
          disabled={!directMessagesReady}
          title={
            directMessagesReady
              ? "Start a direct message"
              : "Direct messages need the database update"
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(235,235,235,0.14)] px-4 py-2 text-xs text-zinc-300 transition-colors hover:bg-white/[0.04] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />
          New message
        </button>
      </div>

      {threads.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-[rgba(235,235,235,0.12)] p-1 text-sm">
            <button
              type="button"
              onClick={() => setUnreadOnly(false)}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                unreadOnly ? "text-zinc-400 hover:text-white" : "bg-white/10 text-white"
              )}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setUnreadOnly(true)}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                unreadOnly ? "bg-white/10 text-white" : "text-zinc-400 hover:text-white"
              )}
            >
              Unread{unreadTotal > 0 ? ` ${unreadTotal}` : ""}
            </button>
          </div>

          <label className="flex min-w-[12rem] flex-1 items-center gap-2 rounded-full border border-[rgba(235,235,235,0.12)] px-3 py-2 text-sm focus-within:border-white/30">
            <Search className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search conversations"
              aria-label="Search conversations"
              className="min-w-0 flex-1 bg-transparent text-sm text-zinc-200 outline-none placeholder:text-zinc-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="text-zinc-500 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </label>
        </div>
      )}

      {!directMessagesReady && (
        <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Direct messages are not enabled on this database yet. Run the
          <code className="mx-1 rounded bg-black/40 px-1">20261222_direct_messages.sql</code>
          migration, then reload. Group chats keep working.
        </p>
      )}

      <div className="mt-4 overflow-hidden rounded-xl border border-[rgba(235,235,235,0.1)] bg-[#0d0d0d]">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <MessageSquarePlus className="h-5 w-5 text-zinc-500" aria-hidden />
            <p className="mt-3 text-sm text-zinc-400">
              {threads.length === 0
                ? "No conversations yet."
                : unreadOnly
                  ? "No unread conversations."
                  : "No conversation matches that search."}
            </p>
            {threads.length === 0 ? (
              <>
                <p className="mt-1 max-w-xs text-xs text-zinc-500">
                  Join a group and its chat appears here, or message someone you are networked with.
                </p>
                <Link
                  href="/findem"
                  className="mt-5 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black"
                >
                  Find your people
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setUnreadOnly(false);
                  setQuery("");
                }}
                className="mt-3 text-xs text-zinc-500 underline hover:text-zinc-300"
              >
                Show all conversations
              </button>
            )}
          </div>
        ) : (
          visible.map((thread) => {
            const href = threadHref(thread);
            const unread = thread.unreadCount > 0;
            const body = (
              <>
                <Avatar name={thread.title} src={thread.avatarUrl} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={cn(
                        "truncate text-sm text-zinc-100",
                        unread ? "font-semibold" : "font-medium"
                      )}
                    >
                      {thread.title}
                    </span>
                    {thread.kind === "group" && !thread.active && (
                      <span className="shrink-0 rounded-full border border-[rgba(235,235,235,0.14)] px-1.5 py-0.5 text-[10px] text-zinc-500">
                        forming
                      </span>
                    )}
                    <span className="ml-auto shrink-0 text-[11px] text-zinc-500">
                      {chatListTime(thread.lastAt)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <p
                      className={cn(
                        "truncate text-xs",
                        unread ? "text-zinc-300" : "text-zinc-500"
                      )}
                    >
                      {previewOf(thread)}
                    </p>
                    {thread.lastHasImage && (
                      <ImageIcon className="h-3 w-3 shrink-0 text-zinc-600" aria-hidden />
                    )}
                    {unread && (
                      <span className="ml-auto min-w-5 shrink-0 rounded-full bg-white px-1.5 text-center text-[10px] font-medium leading-5 text-black">
                        {thread.unreadCount > 99 ? "99+" : thread.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </>
            );

            const className = cn(
              "group flex items-center gap-3 border-b border-white/[0.06] px-4 py-4 transition-colors last:border-b-0",
              unread && "bg-white/[0.015]"
            );

            if (!href) {
              return (
                <div key={thread.id} className={className}>
                  {body}
                </div>
              );
            }

            return (
              <Link
                key={thread.id}
                href={href}
                className={cn(
                  className,
                  "hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/40"
                )}
              >
                {body}
              </Link>
            );
          })
        )}
      </div>

      {threads.length > 0 && (
        <p className="mt-4 text-center text-[11px] text-zinc-600">
          Chats are visible to their members only.
        </p>
      )}

      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Start a direct message"
            className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-[rgba(235,235,235,0.12)] bg-[#111] sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
              <h2 className="text-sm font-semibold text-zinc-100">New message</h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {error && (
                <p role="alert" className="mx-2 mb-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              )}
              {candidates.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm text-zinc-300">No one to message yet.</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Direct messages are open to people in your network.
                  </p>
                  <Link
                    href="/network"
                    className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-xs font-medium text-black"
                  >
                    Go to Network
                  </Link>
                </div>
              ) : (
                candidates.map((peer) => (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => void openWith(peer)}
                    disabled={!!startingId}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-white/[0.05] disabled:opacity-60"
                  >
                    <Avatar name={peer.name} src={peer.avatarUrl} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-zinc-100">{peer.name}</span>
                      <span className="block truncate text-xs text-zinc-500">
                        @{peer.username}
                      </span>
                    </span>
                    <span className="text-xs text-zinc-400">
                      {startingId === peer.id ? "Opening…" : "Message"}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
