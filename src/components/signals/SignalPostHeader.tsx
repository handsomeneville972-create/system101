"use client";

import Link from "next/link";
import {
  formatRelativeTime,
  passRatePct,
  type SuggySignal,
} from "@/lib/suggy";
import { ProfilePreviewTrigger } from "@/components/social/ProfilePreviewTrigger";
import { VerifiedBadge } from "@/components/social/UserBadges";
import { profileHref } from "@/lib/urls";
import { SignalOverflowMenu } from "./SignalOverflowMenu";

export function SignalPostHeader({
  signal,
  viewerId,
  now,
  saved,
  onSave,
  onCopy,
  onShare,
}: {
  signal: SuggySignal;
  viewerId?: string;
  now: number;
  saved: boolean;
  onSave: () => void;
  onCopy: () => void;
  onShare: () => void;
}) {
  const author = signal.author;
  const href = profileHref(author.username, author.id) ?? "/profile";
  const handle = author.username ? `@${author.username}` : "";

  return (
    <div className="sgl-post-header">
      <div className="sgl-author-meta">
        <ProfilePreviewTrigger
          profileId={author.id || undefined}
          username={author.username}
          name={author.name}
          href={href}
          className="sgl-author-name"
          ariaLabel={`View ${author.name}'s profile`}
          stopPropagation
        >
          {author.name}
        </ProfilePreviewTrigger>

        {author.verified ? <VerifiedBadge size={15} /> : null}

        {handle ? (
          <>
            <span className="sgl-meta-dot" aria-hidden="true">
              ·
            </span>
            <ProfilePreviewTrigger
              profileId={author.id || undefined}
              username={author.username}
              name={author.name}
              href={href}
              className="sgl-author-handle"
              ariaLabel={`View ${author.name}'s profile`}
              stopPropagation
            >
              {handle}
            </ProfilePreviewTrigger>
          </>
        ) : null}

        <span className="sgl-meta-dot" aria-hidden="true">
          ·
        </span>
        <time
          className="sgl-time"
          dateTime={signal.createdAt}
          suppressHydrationWarning
        >
          {formatRelativeTime(signal.createdAt, now)}
        </time>

        <span className="sgl-meta-dot" aria-hidden="true">
          ·
        </span>
        <span className="sgl-pass" title="Group approval at publication">
          {passRatePct(signal.upvotes, signal.downvotes)}%
        </span>

        {signal.group?.name ? (
          <>
            <span className="sgl-meta-dot" aria-hidden="true">
              ·
            </span>
            <Link
              href={`/groups/${signal.group.slug}`}
              className="sgl-group-attr"
              onClick={(event) => event.stopPropagation()}
              title={`Open ${signal.group.name}`}
            >
              {signal.group.name}
            </Link>
          </>
        ) : null}
      </div>

      <SignalOverflowMenu
        signal={signal}
        viewerId={viewerId}
        saved={saved}
        onSave={onSave}
        onCopy={onCopy}
        onShare={onShare}
      />
    </div>
  );
}
