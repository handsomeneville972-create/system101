"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2, Search, Send, UserRound, Users, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  forwardMessageAction,
  listForwardTargetsAction,
  type ForwardTarget,
} from "@/lib/actions/message-share";

export function ForwardMessageDialog({
  open,
  messageId,
  onClose,
  onForwarded,
  onNotify,
}: {
  open: boolean;
  messageId: string;
  onClose: () => void;
  onForwarded?: () => void;
  onNotify?: (message: string) => void;
}) {
  const [targets, setTargets] = useState<ForwardTarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      try {
        const result = await listForwardTargetsAction();
        if (!active) return;
        if (!result.ok) {
          setLoadError(result.error);
          setTargets([]);
          return;
        }
        setTargets(result.targets);
      } catch {
        if (active) setLoadError("Could not load conversations.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    const timer = window.setTimeout(() => searchRef.current?.focus(), 50);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return targets;
    return targets.filter((target) =>
      `${target.title} ${target.subtitle}`.toLowerCase().includes(needle)
    );
  }, [query, targets]);

  const toggleTarget = (id: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setError(null);
  };

  const submit = async () => {
    if (submitting || selected.size === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await forwardMessageAction({
        messageId,
        targetConversationIds: Array.from(selected),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const forwarded = result.forwarded;
      const failed = result.failed;
      if (forwarded.length > 0) {
        const names = forwarded.map((item) => item.title).join(", ");
        onNotify?.(
          failed.length > 0
            ? `Forwarded to ${names}. ${failed.length} failed.`
            : `Forwarded to ${names}`
        );
        onForwarded?.();
        onClose();
        return;
      }
      setError(
        failed[0]?.error ?? "Could not forward to those conversations."
      );
    } catch {
      setError("Could not forward that message. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[130] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Forward message"
        onClick={(event) => event.stopPropagation()}
        className="sheet-in flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[24px] border border-[var(--line-strong)] bg-[#111113] text-zinc-100 shadow-2xl sm:rounded-[24px]"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <h2 className="text-[15px] font-bold tracking-tight">
              Forward message
            </h2>
            <p className="text-[11.5px] text-zinc-500">
              Choose one or more conversations
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close forward dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X size={17} aria-hidden />
          </button>
        </header>

        <div className="shrink-0 px-4 pt-3">
          <label className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
            <Search size={15} className="shrink-0 text-zinc-500" aria-hidden />
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people or groups"
              aria-label="Search recipients"
              className="w-full min-w-0 bg-transparent text-[13.5px] text-zinc-100 outline-none placeholder:text-zinc-600"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="shrink-0 text-zinc-500 hover:text-white"
              >
                <X size={14} aria-hidden />
              </button>
            ) : null}
          </label>
        </div>

        <div className="chat-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-zinc-500">
              <Loader2 size={15} className="animate-spin" aria-hidden />
              Loading conversations…
            </div>
          ) : loadError ? (
            <p role="alert" className="px-2 py-8 text-center text-[13px] text-red-300">
              {loadError}
            </p>
          ) : filtered.length === 0 ? (
            <p className="px-2 py-8 text-center text-[13px] text-zinc-500">
              No conversations match that search.
            </p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((target) => {
                const active = selected.has(target.id);
                return (
                  <li key={target.id}>
                    <button
                      type="button"
                      onClick={() => toggleTarget(target.id)}
                      aria-pressed={active}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                        active
                          ? "bg-white/[0.09]"
                          : "hover:bg-white/[0.05]"
                      )}
                    >
                      {target.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={target.avatarUrl}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1d1d20] text-zinc-300">
                          {target.kind === "group" ? (
                            <Users size={16} aria-hidden />
                          ) : (
                            <UserRound size={16} aria-hidden />
                          )}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold text-zinc-100">
                          {target.title}
                        </span>
                        <span className="block truncate text-[11.5px] text-zinc-500">
                          {target.subtitle}
                        </span>
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          active
                            ? "border-white bg-white text-black"
                            : "border-white/20 text-transparent"
                        )}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {error ? (
          <p
            role="alert"
            className="mx-4 mb-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-[12px] text-red-200"
          >
            {error}
          </p>
        ) : null}

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
          <span className="text-[11.5px] text-zinc-500">
            {selected.size > 0
              ? `${selected.size} selected`
              : "Select a conversation"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full px-3.5 py-2 text-[12.5px] font-semibold text-zinc-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={selected.size === 0 || submitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? (
                <Loader2 size={14} className="animate-spin" aria-hidden />
              ) : (
                <Send size={14} aria-hidden />
              )}
              {submitting ? "Forwarding…" : "Forward"}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}

export default ForwardMessageDialog;
