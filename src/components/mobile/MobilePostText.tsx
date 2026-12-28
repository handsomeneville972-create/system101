"use client";

import { FEED_TEXT_LIMIT } from "./mobile-data";

const BLUE = "text-[#1d9bf0] hover:underline";

/** URLs open in a new tab; mentions and hashtags trigger live search. */
export function PostText({
  text,
  onTag,
}: {
  text: string;
  onTag?: (term: string) => void;
}) {
  const parts = text.split(
    /(https?:\/\/[^\s]+|www\.[^\s]+|@[A-Za-z0-9_]+|#[A-Za-z0-9_]+)/g,
  );
  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;
        if (/^(https?:\/\/|www\.)/.test(part)) {
          const trail = part.match(/[.,!?;:)\]]+$/)?.[0] ?? "";
          const core = trail ? part.slice(0, -trail.length) : part;
          const href = core.startsWith("www.") ? `https://${core}` : core;
          return (
            <span key={i}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => event.stopPropagation()}
                className={`${BLUE} [overflow-wrap:anywhere]`}
              >
                {core}
              </a>
              {trail}
            </span>
          );
        }
        if (/^[@#]/.test(part)) {
          return (
            <button
              key={i}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onTag?.(part);
              }}
              className={`inline text-left ${BLUE}`}
            >
              {part}
            </button>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

/** Feed text truncates long posts behind a blue "more"; expanded adds "less". */
export function FeedText({
  text,
  expanded,
  onToggle,
  onTag,
}: {
  text: string;
  expanded: boolean;
  onToggle: () => void;
  onTag: (term: string) => void;
}) {
  if (text.length <= FEED_TEXT_LIMIT) {
    return <PostText text={text} onTag={onTag} />;
  }
  if (expanded) {
    return (
      <>
        <PostText text={text} onTag={onTag} />{" "}
        <button
          type="button"
          aria-expanded={true}
          onClick={(event) => {
            event.stopPropagation();
            onToggle();
          }}
          className={`inline text-left ${BLUE}`}
        >
          less
        </button>
      </>
    );
  }
  const cut = text.slice(0, FEED_TEXT_LIMIT);
  const truncated = cut.slice(0, cut.lastIndexOf(" ")).trimEnd();
  return (
    <>
      <PostText text={truncated} onTag={onTag} />…{" "}
      <button
        type="button"
        aria-expanded={false}
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
        className={`inline text-left ${BLUE}`}
      >
        more
      </button>
    </>
  );
}
