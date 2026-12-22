"use client";

import { useRef, useState } from "react";
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flag,
  Link2,
  MessageCircle,
  Share,
  Star,
} from "lucide-react";
import { SITE } from "@/lib/site";
import {
  formatRelativeTime,
  formatViewCount,
  passRatePct,
  signalShareUrl,
  type SuggyListItem,
  type SuggySignal,
} from "@/lib/suggy";

export function DoubleChevron({
  dir,
  size = 16,
}: {
  dir: "up" | "down";
  size?: number;
}) {
  const points =
    dir === "up"
      ? ["5,12.5 12,6 19,12.5", "5,19 12,12.5 19,19"]
      : ["5,5 12,11.5 19,5", "5,11.5 12,18 19,11.5"];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <polyline points={points[0]} />
      <polyline points={points[1]} />
    </svg>
  );
}

export function PassBadge({ signal }: { signal: SuggySignal }) {
  return (
    <span className="sg-pass">
      <Check size={10} strokeWidth={3} aria-hidden="true" />
      {passRatePct(signal.upvotes, signal.downvotes)}% pass rate
    </span>
  );
}

export function VotePill({
  signal,
  paused,
  joined = signal.group.isJoined,
  large = false,
  onVote,
}: {
  signal: SuggySignal;
  paused: boolean;
  joined?: boolean;
  large?: boolean;
  onVote: (dir: "up" | "down") => void;
}) {
  const disabled = !joined || paused;

  function segment(dir: "up" | "down", count: number) {
    const selected = signal.currentUserVote === dir;
    return (
      <button
        type="button"
        className={`sg-vote-seg${selected ? " is-on" : ""}${large ? " is-large" : ""}`}
        aria-label={dir === "up" ? "Upvote signal" : "Downvote signal"}
        aria-pressed={selected}
        disabled={disabled}
        title={!joined ? "Join the group to vote" : undefined}
        onClick={(event) => {
          event.stopPropagation();
          onVote(dir);
        }}
      >
        <DoubleChevron dir={dir} size={15} />
        <span className="sg-vote-count">{count}</span>
      </button>
    );
  }

  return (
    <span className={`sg-vote${large ? " is-large" : ""}`} role="group" aria-label="Signal votes">
      {segment("up", signal.upvotes)}
      <span
        className={`sg-vote-divider${signal.currentUserVote ? " is-on" : ""}`}
        aria-hidden="true"
      />
      {segment("down", signal.downvotes)}
    </span>
  );
}

export function SignalListRows({ items }: { items: SuggyListItem[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="sg-list">
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} className="sg-list-row">
          <span className="sg-list-label">{item.label}</span>
          {item.meta ? (
            <span className="sg-list-meta">
              {/star/i.test(item.meta) ? (
                <Star size={11} fill="currentColor" aria-hidden="true" />
              ) : null}
              {item.meta}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function MediaCarousel({
  signal,
  onOpen,
}: {
  signal: SuggySignal;
  onOpen: (index: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const moved = useRef(false);
  const total = signal.media.length;
  if (total === 0) return null;

  const safeIndex = Math.min(index, total - 1);
  const go = (next: number) => setIndex(((next % total) + total) % total);

  return (
    <div
      className="sg-media"
      onTouchStart={(event) => {
        touchX.current = event.touches[0].clientX;
        moved.current = false;
      }}
      onTouchEnd={(event) => {
        if (touchX.current === null || total < 2) return;
        const dx = event.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) moved.current = true;
        if (dx < -40) go(safeIndex + 1);
        if (dx > 40) go(safeIndex - 1);
        touchX.current = null;
      }}
    >
      <button
        type="button"
        className="sg-media-open"
        aria-label={`View image ${safeIndex + 1} of ${total} full screen`}
        onClick={(event) => {
          event.stopPropagation();
          if (!moved.current) onOpen(safeIndex);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={`${signal.id}-${safeIndex}`}
          src={signal.media[safeIndex]}
          alt={`${signal.title} — image ${safeIndex + 1} of ${total}`}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="sg-media-img"
        />
      </button>

      {total > 1 ? (
        <>
          <span className="sg-media-counter" aria-hidden="true">
            {safeIndex + 1}/{total}
          </span>
          <button
            type="button"
            className="sg-media-nav is-left"
            aria-label="Previous image"
            onClick={(event) => {
              event.stopPropagation();
              go(safeIndex - 1);
            }}
          >
            <ChevronLeft size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="sg-media-nav is-right"
            aria-label="Next image"
            onClick={(event) => {
              event.stopPropagation();
              go(safeIndex + 1);
            }}
          >
            <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <span className="sg-media-dots">
            {signal.media.map((_, dot) => (
              <button
                key={dot}
                type="button"
                className="sg-media-dot"
                aria-label={`Go to image ${dot + 1}`}
                aria-current={dot === safeIndex}
                onClick={(event) => {
                  event.stopPropagation();
                  setIndex(dot);
                }}
              >
                <span className={dot === safeIndex ? "is-on" : ""} />
              </button>
            ))}
          </span>
        </>
      ) : null}
    </div>
  );
}

export function HashtagRow({
  signal,
  onTag,
}: {
  signal: SuggySignal;
  onTag: (tag: string) => void;
}) {
  if (signal.hashtags.length === 0) return null;
  return (
    <div className="sg-tags">
      {signal.hashtags.map((tag) => (
        <button
          key={tag}
          type="button"
          className="sg-tag"
          onClick={(event) => {
            event.stopPropagation();
            onTag(tag);
          }}
        >
          #{tag}
        </button>
      ))}
    </div>
  );
}

export function SignalActions({
  signal,
  paused,
  large = false,
  saved,
  joined,
  justJoined,
  joinPending,
  onVote,
  onComments,
  onShare,
  onToggleSave,
  onJoin,
}: {
  signal: SuggySignal;
  paused: boolean;
  large?: boolean;
  saved: boolean;
  joined: boolean;
  justJoined: boolean;
  joinPending: boolean;
  onVote: (dir: "up" | "down") => void;
  onComments: () => void;
  onShare: () => void;
  onToggleSave: () => void;
  onJoin: () => void;
}) {
  return (
    <div className={`sg-actions${large ? " is-large" : ""}`}>
      <VotePill signal={signal} paused={paused} large={large} onVote={onVote} />

      <button
        type="button"
        className="sg-count-btn"
        aria-label={`${signal.commentCount} replies`}
        onClick={(event) => {
          event.stopPropagation();
          onComments();
        }}
      >
        <MessageCircle size={17} strokeWidth={1.9} aria-hidden="true" />
        <span>{signal.commentCount}</span>
      </button>

      <button
        type="button"
        className="sg-icon-action"
        aria-label="Share signal"
        onClick={(event) => {
          event.stopPropagation();
          onShare();
        }}
      >
        <Share size={17} strokeWidth={1.9} aria-hidden="true" />
      </button>

      <button
        type="button"
        className={`sg-icon-action${saved ? " is-on" : ""}`}
        aria-label={saved ? "Remove from saved" : "Save signal"}
        aria-pressed={saved}
        onClick={(event) => {
          event.stopPropagation();
          onToggleSave();
        }}
      >
        <Bookmark size={17} strokeWidth={1.9} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      </button>

      <span className="sg-views" aria-label={`${signal.viewCount} views`}>
        <Eye size={17} strokeWidth={1.9} aria-hidden="true" />
        {formatViewCount(signal.viewCount)}
      </span>

      {!joined ? (
        <button
          type="button"
          className="sg-join"
          disabled={joinPending}
          onClick={(event) => {
            event.stopPropagation();
            onJoin();
          }}
        >
          {joinPending ? "Joining…" : "Join group"}
        </button>
      ) : justJoined ? (
        <span className="sg-joined">
          <Check size={12} strokeWidth={3} aria-hidden="true" />
          Joined
        </span>
      ) : null}
    </div>
  );
}

export function SignalMeta({
  signal,
  now,
}: {
  signal: SuggySignal;
  now: number;
}) {
  return (
    <p className="sg-meta">
      {signal.group.handle} · {formatRelativeTime(signal.createdAt, now)} · by{" "}
      {signal.author.name}
    </p>
  );
}

export function SignalMenu({
  signal,
  saved,
  onSave,
  onCopy,
  onClose,
}: {
  signal: SuggySignal;
  saved: boolean;
  onSave: () => void;
  onCopy: () => void;
  onClose: () => void;
}) {
  const subject = encodeURIComponent(`Report signal: ${signal.title}`);
  const body = encodeURIComponent(
    `Signal: ${signalShareUrl(signal.id)}\nGroup: ${signal.group.name}\n\nWhy is this a problem?\n`
  );

  return (
    <div className="sg-menu" role="menu" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        role="menuitem"
        className="sg-menu-item"
        onClick={() => {
          onSave();
          onClose();
        }}
      >
        <Bookmark size={16} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        {saved ? "Remove from saved" : "Save"}
      </button>
      <button
        type="button"
        role="menuitem"
        className="sg-menu-item"
        onClick={() => {
          onCopy();
          onClose();
        }}
      >
        <Link2 size={16} aria-hidden="true" />
        Copy link
      </button>
      <a
        role="menuitem"
        className="sg-menu-item"
        href={`mailto:${SITE.email}?subject=${subject}&body=${body}`}
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
      >
        <Flag size={16} aria-hidden="true" />
        Report
      </a>
    </div>
  );
}
