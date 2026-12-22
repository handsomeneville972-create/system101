"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { SuggySignal } from "@/lib/suggy";
import {
  HashtagRow,
  MediaCarousel,
  PassBadge,
  SignalActions,
  SignalListRows,
  SignalMenu,
  SignalMeta,
} from "./suggy-ui";

export function SignalCopy({
  signal,
  detail,
  onTag,
  onOpenMedia,
  onOpen,
}: {
  signal: SuggySignal;
  detail: boolean;
  onTag: (tag: string) => void;
  onOpenMedia: (index: number) => void;
  onOpen?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const canExpand = !detail && overflows;

  // Measure the clamped body instead of guessing from character count, so
  // Read more only appears when the text is actually cut off.
  useEffect(() => {
    if (detail || expanded) return;
    const element = bodyRef.current;
    if (!element) return;
    const measure = () => {
      setOverflows(element.scrollHeight > element.clientHeight + 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [detail, expanded, signal.body]);

  return (
    <>
      <h2 className={`sg-title${detail ? " is-detail" : ""}`}>
        {onOpen ? (
          <button
            type="button"
            className="sg-title-open"
            aria-label={`Open signal: ${signal.title}`}
            onClick={(event) => {
              event.stopPropagation();
              onOpen();
            }}
          >
            {signal.title}
          </button>
        ) : (
          signal.title
        )}
      </h2>

      {signal.body ? (
        <p
          ref={bodyRef}
          className={`sg-body${!detail && !expanded ? " is-clamped" : ""}`}
        >
          {signal.body}
        </p>
      ) : null}

      {canExpand ? (
        <button
          type="button"
          className="sg-readmore"
          onClick={(event) => {
            event.stopPropagation();
            setExpanded((value) => !value);
          }}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      ) : null}

      <SignalListRows items={signal.listItems} />
      <MediaCarousel signal={signal} onOpen={onOpenMedia} />
      <HashtagRow signal={signal} onTag={onTag} />
    </>
  );
}

export function SignalRow({
  signal,
  now,
  saved,
  menuOpen,
  paused,
  joined,
  justJoined,
  joinPending,
  removing = false,
  onOpen,
  onMenu,
  onCloseMenu,
  onVote,
  onComments,
  onShare,
  onToggleSave,
  onJoin,
  onTag,
  onOpenMedia,
  onCopy,
}: {
  signal: SuggySignal;
  now: number;
  saved: boolean;
  menuOpen: boolean;
  paused: boolean;
  joined: boolean;
  justJoined: boolean;
  joinPending: boolean;
  removing?: boolean;
  onOpen: () => void;
  onMenu: () => void;
  onCloseMenu: () => void;
  onVote: (dir: "up" | "down") => void;
  onComments: () => void;
  onShare: () => void;
  onToggleSave: () => void;
  onJoin: () => void;
  onTag: (tag: string) => void;
  onOpenMedia: (index: number) => void;
  onCopy: () => void;
}) {
  return (
    <article
      className={`sg-row${menuOpen ? " is-menu-open" : ""}${removing ? " is-removing" : ""}`}
      onClick={() => {
        if (menuOpen) {
          onCloseMenu();
          return;
        }
        onOpen();
      }}
    >
      <div className="sg-rail" aria-hidden="true">
        <Avatar name={signal.group.name} alt="" size={42} />
        <span className="sg-thread" />
      </div>

      <div className="sg-main">
        <div className="sg-headline">
          <p className="sg-group" title={signal.group.name}>
            {signal.group.name}
          </p>
          <PassBadge signal={signal} />
          <div className="sg-menu-wrap">
            <button
              type="button"
              className="sg-more"
              aria-label={`More options for ${signal.title}`}
              aria-expanded={menuOpen}
              onClick={(event) => {
                event.stopPropagation();
                onMenu();
              }}
            >
              <MoreHorizontal size={19} strokeWidth={2} aria-hidden="true" />
            </button>
            {menuOpen ? (
              <SignalMenu
                signal={signal}
                saved={saved}
                onSave={onToggleSave}
                onCopy={onCopy}
                onClose={onCloseMenu}
              />
            ) : null}
          </div>
        </div>

        <SignalMeta signal={signal} now={now} />
        <SignalCopy
          signal={signal}
          detail={false}
          onTag={onTag}
          onOpenMedia={onOpenMedia}
          onOpen={onOpen}
        />

        <SignalActions
          signal={signal}
          paused={paused}
          saved={saved}
          joined={joined}
          justJoined={justJoined}
          joinPending={joinPending}
          onVote={onVote}
          onComments={onComments}
          onShare={onShare}
          onToggleSave={onToggleSave}
          onJoin={onJoin}
        />

      </div>
    </article>
  );
}
