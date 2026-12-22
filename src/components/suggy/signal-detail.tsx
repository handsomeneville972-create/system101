"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  formatRelativeTime,
  type SuggyPerson,
  type SuggySignal,
} from "@/lib/suggy";
import { SignalCopy } from "./signal-row";
import { PassBadge, SignalActions } from "./suggy-ui";

function commentHandle(author: SuggyPerson): string {
  return author.username ? `@${author.username}` : "member";
}

export function SignalDetail({
  signal,
  viewer,
  now,
  saved,
  paused,
  joined,
  justJoined,
  joinPending,
  replying,
  removing = false,
  onBack,
  onVote,
  onShare,
  onToggleSave,
  onJoin,
  onTag,
  onOpenMedia,
  onReply,
}: {
  signal: SuggySignal;
  viewer: SuggyPerson;
  now: number;
  saved: boolean;
  paused: boolean;
  joined: boolean;
  justJoined: boolean;
  joinPending: boolean;
  replying: boolean;
  removing?: boolean;
  onBack: () => void;
  onVote: (dir: "up" | "down") => void;
  onShare: () => void;
  onToggleSave: () => void;
  onJoin: () => void;
  onTag: (tag: string) => void;
  onOpenMedia: (index: number) => void;
  onReply: (body: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState("");
  const canReply = draft.trim().length > 0 && !replying;

  return (
    <div className="sg-detail">
      <div className="sg-detail-bar">
        <button
          type="button"
          className="sg-icon-btn"
          aria-label="Back to feed"
          onClick={onBack}
        >
          <ArrowLeft size={20} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <h1 className="sg-detail-title">Signal</h1>
        <PassBadge signal={signal} />
      </div>

      <div className={`sg-detail-signal${removing ? " is-removing" : ""}`}>
        <div className="sg-rail" aria-hidden="true">
          <Avatar name={signal.group.name} alt="" size={46} />
          <span className="sg-thread" />
        </div>

        <div className="sg-main">
          <div className="sg-headline">
            <p className="sg-group" title={signal.group.name}>
              {signal.group.name}
            </p>
            <PassBadge signal={signal} />
          </div>
          <p className="sg-meta">
            {signal.group.handle} · {formatRelativeTime(signal.createdAt, now)} · by{" "}
            {signal.author.name}
          </p>

          <SignalCopy
            signal={signal}
            detail
            onTag={onTag}
            onOpenMedia={onOpenMedia}
          />

          <SignalActions
            signal={signal}
            paused={paused}
            large
            saved={saved}
            joined={joined}
            justJoined={justJoined}
            joinPending={joinPending}
            onVote={onVote}
            onComments={() => {
              document
                .getElementById("sg-replies")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            onShare={onShare}
            onToggleSave={onToggleSave}
            onJoin={onJoin}
          />

          {signal.voters.length > 0 ? (
            <div className="sg-voters">
              <span className="sg-voter-stack">
                {signal.voters.map((voter) => (
                  <Avatar
                    key={voter.id || voter.name}
                    name={voter.name}
                    src={voter.avatarUrl}
                    alt=""
                    size={26}
                    title={voter.name}
                  />
                ))}
              </span>
              <span className="sg-voter-label">
                {signal.upvotes + signal.downvotes}{" "}
                {signal.upvotes + signal.downvotes === 1 ? "vote" : "votes"}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <section id="sg-replies" className="sg-replies" aria-label="Replies">
        <h2 className="sg-replies-title">
          Replies <span>{signal.commentCount}</span>
        </h2>

        {signal.comments.length === 0 ? (
          <p className="sg-replies-empty">No replies yet. Add your take.</p>
        ) : (
          <ul className="sg-comment-list">
            {signal.comments.map((comment) => (
              <li key={comment.id} className="sg-comment">
                <div className="sg-comment-rail" aria-hidden="true">
                  <Avatar
                    name={comment.author.name}
                    src={comment.author.avatarUrl}
                    alt=""
                    size={34}
                  />
                  <span className="sg-thread" />
                </div>
                <div className="sg-comment-main">
                  <p className="sg-comment-head">
                    <span className="sg-comment-name">{comment.author.name}</span>
                    <span className="sg-comment-time">
                      {commentHandle(comment.author)} ·{" "}
                      {formatRelativeTime(comment.createdAt, now)}
                    </span>
                  </p>
                  <p className="sg-comment-text">{comment.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form
        className="sg-reply"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!canReply) return;
          const body = draft.trim();
          const ok = await onReply(body);
          if (ok) setDraft("");
        }}
      >
        <Avatar
          name={viewer.name}
          src={viewer.avatarUrl}
          alt=""
          size={34}
          ariaLabel="You"
        />
        <input
          className="sg-reply-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add your take..."
          aria-label="Add your take"
          maxLength={1000}
        />
        <button type="submit" className="sg-reply-btn" disabled={!canReply}>
          {replying ? "Replying…" : "Reply"}
        </button>
      </form>
    </div>
  );
}
