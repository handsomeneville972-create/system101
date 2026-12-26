"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { Check, ChevronDown, MoreHorizontal, Star } from "lucide-react";
import { bodyParts, inboxTime, isUnread, type InboxEntry, type InboxItem } from "@/lib/inbox";
import { InboxAvatar } from "./inbox-avatar";

type Decision = "approve" | "decline";

type Props = {
  entry: InboxEntry;
  now: number;
  pending: boolean;
  updatesOpen: boolean;
  onToggleUpdates: () => void;
  onOpen: (item: InboxItem) => void;
  onMore: () => void;
  onDecide: (item: InboxItem, decision: Decision) => void;
};

function objectNameFor(item: InboxItem): string | null {
  const body = item.body ?? "";
  if (item.kind === "review") {
    const match = /^.+? rated (.+?) \d\/5\.$/.exec(body);
    if (match?.[1]) return match[1];
  }
  if (item.kind.startsWith("suggy_")) {
    const match =
      /^(.+?) (?:is now on Suggy|is open for a vote|did not reach 80%)\.$/.exec(body);
    if (match?.[1]) return match[1];
  }
  return item.group?.name ?? null;
}

function stop(event: MouseEvent | KeyboardEvent) {
  event.stopPropagation();
}

export function InboxCard({
  entry,
  now,
  pending,
  updatesOpen,
  onToggleUpdates,
  onOpen,
  onMore,
  onDecide,
}: Props) {
  const { item, collapsed } = entry;
  const [reasonOpen, setReasonOpen] = useState(false);
  const unread = isUnread(item);

  const request = item.joinRequest;
  const isJoinRequest = item.kind === "join_request" && !!request;
  const approved = isJoinRequest && request.status === "approved";
  const pendingAction = isJoinRequest && request.status === "pending";
  const showControls = pendingAction && item.canDecide;
  const showReason = showControls && request.reason.trim().length > 0;
  const actorName = item.actor?.name ?? null;
  const title = approved
    ? `${actorName ?? "Applicant"} joined ${item.group?.name ?? "the group"}`
    : item.title;
  const objectName = objectNameFor(item);
  const parts = bodyParts(item.body ?? "", [actorName, objectName, item.group?.name]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(item);
    }
  }

  return (
    <article
      className={`ib-card${unread ? " is-unread" : ""}${approved ? " is-resolved" : ""}`}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item)}
      onKeyDown={handleKeyDown}
      aria-label={`${title}${unread ? ", unread" : ""}`}
    >
      {unread && <span className="ib-unread-dot" aria-hidden="true" />}

      <div className="ib-card-top">
        <InboxAvatar item={item} approved={approved} />
        <div className="ib-card-main">
          <div className="ib-title-row">
            <h3 className="ib-title">
              {approved && <Check className="ib-title-check" strokeWidth={3} aria-hidden />}
              {title}
            </h3>
            <time className="ib-time" dateTime={item.created_at}>
              {inboxTime(item.created_at, now)}
            </time>
            <button
              type="button"
              className="ib-more"
              aria-label={`More options for ${title}`}
              onClick={(event) => {
                stop(event);
                onMore();
              }}
            >
              <MoreHorizontal className="h-5 w-5" strokeWidth={2} aria-hidden />
            </button>
          </div>

          {item.body && (
            <p className="ib-body">
              {parts.map((part, index) =>
                part.strong ? (
                  <strong key={index} className="ib-strong">
                    {part.text}
                  </strong>
                ) : (
                  <span key={index}>{part.text}</span>
                )
              )}
            </p>
          )}

          {item.kind === "review" && item.rating != null && (
            <div className="ib-rating">
              <span className="ib-stars" role="img" aria-label={`Rated ${item.rating} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="ib-star" strokeWidth={0} fill="currentColor" aria-hidden />
                ))}
              </span>
              <span className="ib-rating-text">{item.rating}/5</span>
            </div>
          )}

          {collapsed.length > 0 && (
            <div className="ib-updates">
              <button
                type="button"
                className="ib-update-pill"
                aria-expanded={updatesOpen}
                aria-label={`${updatesOpen ? "Hide" : "Show"} ${collapsed.length} more ${collapsed.length === 1 ? "update" : "updates"}`}
                onClick={(event) => {
                  stop(event);
                  onToggleUpdates();
                }}
              >
                {collapsed.length === 1 ? "+1 update" : `+${collapsed.length} updates`}
              </button>
              {updatesOpen && (
                <div className="ib-update-panel">
                  {collapsed.map((update) => (
                    <div key={update.id} className="ib-update-item">
                      <p className="ib-update-title">
                        {update.title}
                        <time className="ib-update-time" dateTime={update.created_at}>
                          {inboxTime(update.created_at, now)}
                        </time>
                      </p>
                      {update.body && <p className="ib-update-body">{update.body}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showReason && (
        <div className="ib-reason-wrap">
          <button
            type="button"
            className="ib-reason-btn"
            aria-expanded={reasonOpen}
            aria-label={reasonOpen ? "Hide join reason" : "Show join reason"}
            onClick={(event) => {
              stop(event);
              setReasonOpen((open) => !open);
            }}
          >
            <span>Join reason</span>
            <ChevronDown
              className={`ib-reason-chevron${reasonOpen ? " is-open" : ""}`}
              strokeWidth={2.2}
              aria-hidden
            />
          </button>
          <div
            className={`ib-reason-panel${reasonOpen ? " is-open" : ""}`}
            aria-hidden={!reasonOpen}
          >
            <div className="ib-reason-panel-inner">
              <div className="ib-reason-box">
                <p className="ib-reason-label">Reason for joining</p>
                <p className="ib-reason-text">{request.reason}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {showControls && (
        <div className="ib-decide">
          <button
            type="button"
            className="ib-approve"
            disabled={pending}
            onClick={(event) => {
              stop(event);
              onDecide(item, "approve");
            }}
          >
            {pending ? "Approving…" : "Approve"}
          </button>
          <button
            type="button"
            className="ib-decline"
            disabled={pending}
            onClick={(event) => {
              stop(event);
              onDecide(item, "decline");
            }}
          >
            {pending ? "Declining…" : "Decline"}
          </button>
        </div>
      )}
    </article>
  );
}
