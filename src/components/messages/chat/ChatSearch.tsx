"use client";

import { ChevronDown, ChevronUp, Search, X } from "lucide-react";

type ChatSearchProps = {
  query: string;
  onQueryChange: (value: string) => void;
  count: number;
  activeIndex: number;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
};

export function ChatSearch({
  query,
  onQueryChange,
  count,
  activeIndex,
  onNext,
  onPrev,
  onClose,
}: ChatSearchProps) {
  return (
    <div className="border-b border-[#1E1E1E] bg-[#0F0F0F]/95 px-3 py-2 backdrop-blur-xl sm:px-4">
      <div
        role="search"
        className="mx-auto flex w-full max-w-3xl items-center gap-1.5 rounded-xl border border-[#262626] bg-[#141414] px-2.5 py-1.5 focus-within:border-[#52525B]"
      >
        <Search className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (event.shiftKey) onPrev();
              else onNext();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              onClose();
            }
          }}
          placeholder="Search in conversation"
          aria-label="Search in conversation"
          className="min-w-0 flex-1 bg-transparent px-1 py-0.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
        />
        <span
          aria-live="polite"
          className="shrink-0 text-[11px] tabular-nums text-[#71717A]"
        >
          {query.trim() ? (count > 0 ? `${activeIndex + 1}/${count}` : "No matches") : ""}
        </span>
        <button
          type="button"
          onClick={onPrev}
          disabled={count === 0}
          aria-label="Previous match"
          title="Previous match"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <ChevronUp className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={count === 0}
          aria-label="Next match"
          title="Next match"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <ChevronDown className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          title="Close search"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
