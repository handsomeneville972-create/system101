"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ImageIcon, X } from "lucide-react";
import { suggestSuggySignal } from "@/lib/actions/suggy";
import { MediaUploader } from "@/components/media/MediaUploader";

export type SuggestGroup = {
  id: string;
  name: string;
  slug: string;
};

export function SuggestSheet({
  groups,
  viewerId,
  onClose,
  onSent,
  initialTitle = "",
  initialBody = "",
}: {
  groups: SuggestGroup[];
  viewerId?: string;
  onClose: () => void;
  onSent: (groupName: string) => void;
  initialTitle?: string;
  initialBody?: string;
}) {
  const [groupId, setGroupId] = useState<string>(groups[0]?.id ?? "");
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [hashtags, setHashtags] = useState("");
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [uploadKey, setUploadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, pending]);

  const canSubmit =
    Boolean(groupId && title.trim() && body.trim()) && !pending && !uploading;

  async function submit() {
    if (!canSubmit) return;
    setPending(true);
    setError(null);
    const result = await suggestSuggySignal({
      groupId,
      title,
      body,
      hashtags,
      mediaPaths,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Could not send your signal.");
      return;
    }
    setMediaPaths([]);
    setUploadKey((key) => key + 1);
    onSent(result.groupName ?? groups.find((group) => group.id === groupId)?.name ?? "the group");
  }

  return (
    <div
      className="sg-sheet-backdrop"
      role="presentation"
      onClick={() => {
        if (!pending) onClose();
      }}
    >
      <div
        className="sg-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sg-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sg-sheet-head">
          <h2 id="sg-sheet-title" className="sg-sheet-title">
            Suggest a signal
          </h2>
          <button
            type="button"
            className="sg-icon-btn"
            aria-label="Close suggest sheet"
            disabled={pending}
            onClick={onClose}
          >
            <X size={19} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {groups.length === 0 ? (
          <div className="sg-sheet-empty">
            <p className="sg-sheet-empty-title">Join a group first</p>
            <p className="sg-sheet-empty-copy">
              Signals are suggested inside a group. Find a group and join it,
              then come back here.
            </p>
            <Link href="/findem" className="sg-primary-btn" onClick={onClose}>
              Find groups
            </Link>
          </div>
        ) : (
          <>
            <p className="sg-label">GROUP</p>
            <div className="sg-chips" role="group" aria-label="Choose a group">
              {groups.map((group) => {
                const active = group.id === groupId;
                return (
                  <button
                    key={group.id}
                    type="button"
                    className={`sg-chip${active ? " is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setGroupId(group.id)}
                  >
                    {group.name}
                  </button>
                );
              })}
            </div>

            <label htmlFor="sg-suggest-title" className="sg-label sg-label-gap">
              TITLE
            </label>
            <input
              id="sg-suggest-title"
              className="sg-input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Give it a clear title"
              maxLength={160}
            />

            <label htmlFor="sg-suggest-body" className="sg-label sg-label-gap">
              DETAILS
            </label>
            <textarea
              id="sg-suggest-body"
              className="sg-textarea"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="What should the group know?"
              rows={4}
              maxLength={4000}
            />

            <label htmlFor="sg-suggest-tags" className="sg-label sg-label-gap">
              HASHTAGS
            </label>
            <input
              id="sg-suggest-tags"
              className="sg-input"
              value={hashtags}
              onChange={(event) => setHashtags(event.target.value)}
              placeholder="#tag #tag"
            />

            {viewerId ? (
              <div className="mt-1">
                <p className="sg-label sg-label-gap">
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon size={13} aria-hidden="true" /> IMAGES
                  </span>
                  <span className="float-right normal-case tracking-normal text-[11.5px] text-[var(--sg-muted,#8a8a94)]">
                    {mediaPaths.length}/4 images
                  </span>
                </p>
                <MediaUploader
                  key={uploadKey}
                  userId={viewerId}
                  variant="slots"
                  disabled={pending}
                  onChange={(paths) => {
                    setMediaPaths(paths);
                    setError(null);
                  }}
                  onBusyChange={setUploading}
                />
              </div>
            ) : null}

            <p className="sg-note">
              <span className="sg-note-mark" aria-hidden="true" />
              Your signal goes to the group for voting. It appears in Signals only
              if it passes 80%.
            </p>

            {error ? (
              <p className="sg-error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              className="sg-primary-btn sg-sheet-submit"
              disabled={!canSubmit}
              onClick={submit}
            >
              {pending ? "Sending…" : "Send for voting"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
