"use client";

import { Avatar } from "@/components/ui/avatar";
import { ProfilePreviewTrigger } from "@/components/social/ProfilePreviewTrigger";
import { profileHref } from "@/lib/urls";
import type { SuggySignal } from "@/lib/suggy";
import { SignalActionBar } from "./SignalActionBar";
import { SignalPostContent } from "./SignalPostContent";
import { SignalPostHeader } from "./SignalPostHeader";

export function SignalPost({
  signal,
  viewerId,
  now,
  saved,
  paused,
  joined,
  justJoined,
  joinPending,
  removing = false,
  onOpen,
  onVote,
  onComments,
  onShare,
  onToggleSave,
  onJoin,
  onTag,
  onCopy,
}: {
  signal: SuggySignal;
  viewerId?: string;
  now: number;
  saved: boolean;
  paused: boolean;
  joined: boolean;
  justJoined: boolean;
  joinPending: boolean;
  removing?: boolean;
  onOpen: () => void;
  onVote: (dir: "up" | "down") => void;
  onComments: () => void;
  onShare: () => void;
  onToggleSave: () => void;
  onJoin: () => void;
  onTag: (tag: string) => void;
  onCopy: () => void;
}) {
  const author = signal.author;
  const avatarHref = profileHref(author.username, author.id) ?? "/profile";

  return (
    <article
      id={`signal-${signal.id}`}
      className={`sgl-post${removing ? " is-removing" : ""}`}
      data-signal-id={signal.id}
      onClick={(event) => {
        const target = event.target as Element | null;
        if (
          target?.closest(
            "a, button, video, input, textarea, select, [data-signal-no-open]",
          )
        ) {
          return;
        }
        if (window.getSelection?.()?.toString()) return;
        onOpen();
      }}
    >
      <div className="sgl-post-rail">
        <ProfilePreviewTrigger
          profileId={author.id || undefined}
          username={author.username}
          name={author.name}
          href={avatarHref}
          className="sgl-avatar-link"
          ariaLabel={`View ${author.name}'s profile`}
        >
          <Avatar name={author.name} src={author.avatarUrl} alt="" size={44} />
        </ProfilePreviewTrigger>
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
        <SignalPostContent signal={signal} onTag={onTag} />
        <SignalActionBar
          signal={signal}
          paused={paused}
          saved={saved}
          joined={joined}
          isAuthor={Boolean(viewerId && viewerId === signal.author.id)}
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
