"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Send } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { LinkifiedText } from "@/components/ui/linkified-text";
import {
  formatRelativeTime,
  SUGGY_RULES,
  type SuggyPerson,
  type SuggySignal,
} from "@/lib/suggy";
import { SignalActionBar } from "./SignalActionBar";
import { SignalPostContent } from "./SignalPostContent";
import { SignalPostHeader } from "./SignalPostHeader";

function commentHandle(author: SuggyPerson): string {
  return author.username ? `@${author.username}` : "member";
}

function exactDate(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function SignalDetailView({
  signal,
  viewer,
  viewerId,
  now,
  saved,
  paused,
  joined,
  justJoined,
  joinPending,
  replying,
  removing = false,
  onVote,
  onShare,
  onToggleSave,
  onJoin,
  onTag,
  onCopy,
  onReply,
}: {
  signal: SuggySignal;
  viewer: SuggyPerson;
  viewerId?: string;
  now: number;
  saved: boolean;
  paused: boolean;
  joined: boolean;
  justJoined: boolean;
  joinPending: boolean;
  replying: boolean;
  removing?: boolean;
  onVote: (dir: "up" | "down") => void;
  onShare: () => void;
  onToggleSave: () => void;
  onJoin: () => void;
  onTag: (tag: string) => void;
  onCopy: () => void;
  onReply: (body: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState("");
  const canReply =
    draft.trim().length > 0 &&
    draft.length <= SUGGY_RULES.maxCommentLength &&
    !replying;

  async function submitReply(event: FormEvent) {
    event.preventDefault();
    if (!canReply) return;
    const body = draft.trim();
    const ok = await onReply(body);
    if (ok) setDraft("");
  }

  function scrollToReplies() {
    const target = document.getElementById("sgl-replies");
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
    document.getElementById("sgl-reply-input")?.focus({ preventScroll: true });
  }

  return (
    <div className="sgl-page sgl-detail-page">
      <div className="sgl-detail-bar">
        <Link href="/suggy" className="sgl-icon-btn" aria-label="Back to Signals">
          <ArrowLeft size={20} strokeWidth={2.2} aria-hidden="true" />
        </Link>
        <h1 className="sgl-detail-heading">Signal</h1>
        <span className="sgl-detail-bar-spacer" aria-hidden="true" />
      </div>

      <article className={`sgl-detail-post${removing ? " is-removing" : ""}`}>
        <div className="sgl-post-rail">
          <Avatar
            name={signal.author.name}
            src={signal.author.avatarUrl}
            alt=""
            size={46}
          />
          <span className="sgl-thread" aria-hidden="true" />
        </div>
        <div className="sgl-post-main">
          <SignalPostHeader
            signal={signal}
            viewerId={viewerId}
            now={now}
            saved={saved}
            onSave={onToggleSave}
            onCopy={onCopy}
            onShare={onShare}
          />

          <SignalPostContent signal={signal} detail onTag={onTag} />

          <SignalActionBar
            signal={signal}
            paused={paused}
            saved={saved}
            joined={joined}
            isAuthor={Boolean(viewerId && viewerId === signal.author.id)}
            justJoined={justJoined}
            joinPending={joinPending}
            onVote={onVote}
            onComments={scrollToReplies}
            onShare={onShare}
            onToggleSave={onToggleSave}
            onJoin={onJoin}
          />

          <div className="sgl-detail-meta">
            <div className="sgl-detail-meta-row">
              <span className="sgl-detail-meta-label">Published</span>
              <time dateTime={signal.createdAt} suppressHydrationWarning>
                {exactDate(signal.createdAt)} ·{" "}
                {formatRelativeTime(signal.createdAt, now)} ago
              </time>
            </div>
            <div className="sgl-detail-meta-row">
              <span className="sgl-detail-meta-label">Group</span>
              <Link
                href={`/groups/${signal.group.slug}`}
                className="sgl-detail-group-link"
              >
                {signal.group.name}
              </Link>
              <span className="sgl-detail-meta-handle">
                {signal.group.handle}
              </span>
            </div>
            <div className="sgl-detail-meta-row">
              <span className="sgl-detail-meta-label">Suggested by</span>
              <span className="sgl-detail-meta-value">
                {signal.author.name}
                {signal.author.username ? ` · @${signal.author.username}` : ""}
              </span>
            </div>
          </div>

          {signal.voters.length > 0 ? (
            <div className="sgl-voters">
              <span className="sgl-voter-stack">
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
              <span className="sgl-voter-label">
                {signal.upvotes + signal.downvotes}{" "}
                {signal.upvotes + signal.downvotes === 1 ? "vote" : "votes"} cast
              </span>
            </div>
          ) : null}
        </div>
      </article>

      <section
        id="sgl-replies"
        className="sgl-replies"
        aria-label="Replies"
      >
        <div className="sgl-replies-head">
          <h2 className="sgl-replies-title">
            <MessageCircle size={17} strokeWidth={2} aria-hidden="true" />
            Replies
          </h2>
          <span className="sgl-replies-count">{signal.commentCount}</span>
        </div>

        {signal.comments.length === 0 ? (
          <p className="sgl-replies-empty">
            No replies yet. Add the first take.
          </p>
        ) : (
          <ul className="sgl-comment-list">
            {signal.comments.map((comment) => (
              <li key={comment.id} className="sgl-comment">
                <div className="sgl-comment-rail" aria-hidden="true">
                  <Avatar
                    name={comment.author.name}
                    src={comment.author.avatarUrl}
                    alt=""
                    size={34}
                  />
                </div>
                <div className="sgl-comment-main">
                  <p className="sgl-comment-head">
                    <span className="sgl-comment-name">
                      {comment.author.name}
                    </span>
                    <span className="sgl-comment-handle">
                      {commentHandle(comment.author)}
                    </span>
                    <span className="sgl-comment-time">
                      <time
                        dateTime={comment.createdAt}
                        suppressHydrationWarning
                      >
                        {formatRelativeTime(comment.createdAt, now)}
                      </time>
                    </span>
                  </p>
                  <p className="sgl-comment-text">
                    <LinkifiedText text={comment.body} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form className="sgl-reply-form" onSubmit={submitReply}>
        <Avatar
          name={viewer.name}
          src={viewer.avatarUrl}
          alt=""
          size={34}
          ariaLabel="You"
        />
        <div className="sgl-reply-field">
          <textarea
            id="sgl-reply-input"
            className="sgl-reply-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Reply as ${viewer.name}...`}
            aria-label="Add a reply"
            rows={2}
            maxLength={SUGGY_RULES.maxCommentLength}
            disabled={replying}
          />
          <div className="sgl-reply-foot">
            <span className="sgl-reply-count">
              {draft.length}/{SUGGY_RULES.maxCommentLength}
            </span>
            <button
              type="submit"
              className="sgl-reply-btn"
              disabled={!canReply}
            >
              <Send size={13} strokeWidth={2.2} aria-hidden="true" />
              {replying ? "Replying..." : "Reply"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
