"use client";

import { useState } from "react";
import {
  Bookmark,
  Flag,
  Link2,
  MoreHorizontal,
  Share2,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { SITE } from "@/lib/site";
import { signalShareUrl, type SuggySignal } from "@/lib/suggy";

export function SignalOverflowMenu({
  signal,
  viewerId,
  saved,
  onSave,
  onCopy,
  onShare,
}: {
  signal: SuggySignal;
  viewerId?: string;
  saved: boolean;
  onSave: () => void;
  onCopy: () => void;
  onShare: () => void;
}) {
  const [open, setOpen] = useState(false);
  const isAuthor = Boolean(viewerId && viewerId === signal.author.id);
  const subject = encodeURIComponent(`Report signal: ${signal.title}`);
  const body = encodeURIComponent(
    `Signal: ${signalShareUrl(signal.id)}\nGroup: ${signal.group.name}\n\nWhy is this a problem?\n`,
  );

  return (
    <div
      className="sgl-menu-wrap"
      data-signal-no-open
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        data-menu-anchor
        className={`sgl-more${open ? " is-open" : ""}`}
        aria-label={`More options for ${signal.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
      >
        <MoreHorizontal size={19} strokeWidth={2} aria-hidden="true" />
      </button>

      {open ? (
        <AnchoredMenu
          label="Signal actions"
          className="right-0 top-[calc(100%-2px)] w-52"
          innerClassName="sgl-menu"
          onClose={() => setOpen(false)}
        >
          <div onClick={(event) => event.stopPropagation()}>
            {isAuthor ? (
              <p className="sgl-menu-note">Your signal</p>
            ) : null}
            <button
              type="button"
              role="menuitem"
              className="sgl-menu-item"
              onClick={() => {
                setOpen(false);
                onSave();
              }}
            >
              <Bookmark
                size={15}
                fill={saved ? "currentColor" : "none"}
                aria-hidden="true"
              />
              {saved ? "Remove bookmark" : "Bookmark"}
            </button>
            <button
              type="button"
              role="menuitem"
              className="sgl-menu-item"
              onClick={() => {
                setOpen(false);
                onCopy();
              }}
            >
              <Link2 size={15} aria-hidden="true" />
              Copy link
            </button>
            <button
              type="button"
              role="menuitem"
              className="sgl-menu-item"
              onClick={() => {
                setOpen(false);
                onShare();
              }}
            >
              <Share2 size={15} aria-hidden="true" />
              Share
            </button>
            {!isAuthor ? (
              <a
                role="menuitem"
                className="sgl-menu-item"
                href={`mailto:${SITE.email}?subject=${subject}&body=${body}`}
                onClick={() => setOpen(false)}
              >
                <Flag size={15} aria-hidden="true" />
                Report
              </a>
            ) : null}
          </div>
        </AnchoredMenu>
      ) : null}
    </div>
  );
}
