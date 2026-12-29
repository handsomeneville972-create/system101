"use client";

import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  MessageCircle,
  Share2,
} from "lucide-react";
import { formatViewCount, type SuggySignal } from "@/lib/suggy";

export function SignalActionBar({
  signal,
  paused,
  saved,
  joined,
  isAuthor = false,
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
  saved: boolean;
  joined: boolean;
  isAuthor?: boolean;
  justJoined: boolean;
  joinPending: boolean;
  onVote: (dir: "up" | "down") => void;
  onComments: () => void;
  onShare: () => void;
  onToggleSave: () => void;
  onJoin: () => void;
}) {
  const disabled = !joined || paused || isAuthor;

  function voteButton(dir: "up" | "down", count: number) {
    const selected = signal.currentUserVote === dir;
    return (
      <button
        type="button"
        className={`sgl-vote-btn${selected ? " is-on" : ""} is-${dir}`}
        aria-label={dir === "up" ? "Upvote signal" : "Downvote signal"}
        aria-pressed={selected}
        disabled={disabled}
        title={
          isAuthor
            ? "You cannot vote on your own signal"
            : !joined
              ? "Join the group to vote"
              : undefined
        }
        onClick={(event) => {
          event.stopPropagation();
          onVote(dir);
        }}
      >
        {dir === "up" ? (
          <ChevronUp size={16} strokeWidth={2.4} aria-hidden="true" />
        ) : (
          <ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
        )}
        <span key={count} className="sgl-vote-count">
          {count}
        </span>
      </button>
    );
  }

  return (
    <div
      className="sgl-actions"
      data-signal-no-open
      onClick={(event) => event.stopPropagation()}
    >
      <div className="sgl-vote" role="group" aria-label="Signal votes">
        {voteButton("up", signal.upvotes)}
        <span className="sgl-vote-sep" aria-hidden="true" />
        {voteButton("down", signal.downvotes)}
      </div>

      <button
        type="button"
        className="sgl-action"
        aria-label={`View ${signal.commentCount} ${
          signal.commentCount === 1 ? "comment" : "comments"
        }`}
        onClick={(event) => {
          event.stopPropagation();
          onComments();
        }}
      >
        <MessageCircle size={16} strokeWidth={1.9} aria-hidden="true" />
        <span key={signal.commentCount} className="sgl-action-count">
          {signal.commentCount}
        </span>
      </button>

      <button
        type="button"
        className="sgl-action"
        aria-label="Share signal"
        onClick={(event) => {
          event.stopPropagation();
          onShare();
        }}
      >
        <Share2 size={16} strokeWidth={1.9} aria-hidden="true" />
        <span className="sgl-action-label">Share</span>
      </button>

      <button
        type="button"
        className={`sgl-action sgl-bookmark${saved ? " is-on" : ""}`}
        aria-label={saved ? "Remove bookmark" : "Bookmark signal"}
        aria-pressed={saved}
        onClick={(event) => {
          event.stopPropagation();
          onToggleSave();
        }}
      >
        <Bookmark
          size={16}
          strokeWidth={1.9}
          fill={saved ? "currentColor" : "none"}
          aria-hidden="true"
        />
        <span className="sgl-action-label">{saved ? "Saved" : "Bookmark"}</span>
      </button>

      <span className="sgl-views" aria-label={`${signal.viewCount} views`}>
        <Eye size={15} strokeWidth={1.9} aria-hidden="true" />
        {formatViewCount(signal.viewCount)}
      </span>

      {!joined ? (
        <button
          type="button"
          className="sgl-join"
          disabled={joinPending}
          onClick={(event) => {
            event.stopPropagation();
            onJoin();
          }}
        >
          {joinPending ? "Joining..." : "Join group"}
        </button>
      ) : justJoined ? (
        <span className="sgl-joined">
          <Check size={12} strokeWidth={3} aria-hidden="true" />
          Joined
        </span>
      ) : null}
    </div>
  );
}
