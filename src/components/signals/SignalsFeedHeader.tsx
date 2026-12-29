"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { formatResultCount, type SuggyPerson } from "@/lib/suggy";

export function SignalsFeedHeader({
  viewer,
  searchOpen,
  query,
  resultsCount,
  onQueryChange,
  onToggleSearch,
  onClearSearch,
  inputRef,
}: {
  viewer: SuggyPerson | null;
  searchOpen: boolean;
  query: string;
  resultsCount: number;
  onQueryChange: (value: string) => void;
  onToggleSearch: () => void;
  onClearSearch: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const trimmed = query.trim();

  return (
    <header className="sgl-header">
      <div className="sgl-header-row">
        <div className="sgl-header-copy">
          <h1 className="sgl-title">Signals</h1>
          <p className="sgl-subtitle">Ideas that deserve to travel further.</p>
        </div>
        <div className="sgl-header-actions">
          <button
            type="button"
            className={`sgl-search-toggle${searchOpen ? " is-on" : ""}`}
            aria-label={searchOpen ? "Close search" : "Search signals"}
            aria-expanded={searchOpen}
            aria-controls="sgl-search"
            onClick={onToggleSearch}
          >
            <Search size={19} strokeWidth={2} aria-hidden="true" />
          </button>
          {viewer ? (
            <Link
              href="/profile"
              className="sgl-header-avatar"
              aria-label="Open your profile"
            >
              <Avatar
                name={viewer.name}
                src={viewer.avatarUrl}
                alt=""
                size={34}
              />
            </Link>
          ) : null}
        </div>
      </div>

      {searchOpen ? (
        <div id="sgl-search" className="sgl-search">
          <div className="sgl-search-box">
            <Search
              size={16}
              strokeWidth={2}
              className="sgl-search-icon"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              className="sgl-search-input"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Search signals, groups, or tags"
              aria-label="Search signals, groups, or tags"
            />
            {trimmed ? (
              <button
                type="button"
                className="sgl-search-clear"
                aria-label="Clear search"
                onClick={onClearSearch}
              >
                <X size={14} strokeWidth={2.4} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {trimmed ? (
            <p className="sgl-search-count" role="status" aria-live="polite">
              {formatResultCount(resultsCount)} for &ldquo;{trimmed}&rdquo;
            </p>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
