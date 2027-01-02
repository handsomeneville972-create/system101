"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Hash,
  ImageIcon,
  Link2,
  Loader2,
  X,
} from "lucide-react";
import { MediaUploader } from "@/components/media/MediaUploader";
import type { SuggestGroup } from "@/components/suggy/suggest-sheet";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { suggestSuggySignal } from "@/lib/actions/suggy";
import { SUGGY_RULES } from "@/lib/suggy";

function parseTags(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((tag) => tag.trim().replace(/^#+/, "").toLowerCase())
    .filter(Boolean);
}

export function SignalComposer({
  groups,
  viewerId,
  onClose,
  onSent,
}: {
  groups: SuggestGroup[];
  viewerId?: string;
  onClose: () => void;
  onSent: (groupName: string) => void;
}) {
  const firstGroupId = groups[0]?.id ?? "";
  const [groupId, setGroupId] = useState(firstGroupId);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [uploadKey, setUploadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successGroup, setSuccessGroup] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const pendingRef = useRef(false);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const tags = parseTags(hashtags);
  const dirty = Boolean(
    title.trim() ||
      body.trim() ||
      hashtags.trim() ||
      mediaPaths.length > 0 ||
      groupId !== firstGroupId,
  );
  const showDraftWarning = dirty && !successGroup;
  const canSubmit =
    Boolean(groupId && title.trim() && body.trim()) &&
    !pending &&
    !uploading &&
    tags.length <= 8;

  const requestClose = useCallback(() => {
    if (pendingRef.current) return;
    if (showDraftWarning) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }, [onClose, showDraftWarning]);

  useEffect(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => titleRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmDiscard) {
        setConfirmDiscard(false);
        return;
      }
      requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDiscard, requestClose]);

  useEffect(() => {
    if (!showDraftWarning) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [showDraftWarning]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (pendingRef.current) return;

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    const cleanTags = parseTags(hashtags);

    if (!groupId) {
      setError("Pick a group first.");
      return;
    }
    if (!cleanTitle) {
      setError("Add a title.");
      return;
    }
    if (cleanTitle.length > 160) {
      setError("Keep the title to 160 characters or fewer.");
      return;
    }
    if (!cleanBody) {
      setError("Add the details.");
      return;
    }
    if (cleanBody.length > SUGGY_RULES.maxBodyLength) {
      setError("That signal is too long.");
      return;
    }
    if (cleanTags.length > 8) {
      setError("Use up to 8 hashtags.");
      return;
    }
    if (uploading) {
      setError("Wait for images to finish uploading.");
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await suggestSuggySignal({
        groupId,
        title: cleanTitle,
        body: cleanBody,
        hashtags: hashtags.trim(),
        mediaPaths,
      });
      if (!result.ok) {
        setError(result.error ?? "Could not send your signal.");
        return;
      }
      const groupName =
        result.groupName ??
        groups.find((group) => group.id === groupId)?.name ??
        "your group";
      setSuccessGroup(groupName);
      setTitle("");
      setBody("");
      setHashtags("");
      setMediaPaths([]);
      setUploadKey((key) => key + 1);
      onSent(groupName);
    } catch {
      setError("Could not send your signal.");
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  function suggestAnother() {
    setSuccessGroup(null);
    setError(null);
    setConfirmDiscard(false);
    requestAnimationFrame(() => titleRef.current?.focus());
  }

  return (
    <div
      className="sgl-sheet-backdrop"
      role="presentation"
      onClick={() => {
        if (confirmDiscard) {
          setConfirmDiscard(false);
          return;
        }
        requestClose();
      }}
    >
      <div
        className="sgl-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sgl-sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sgl-sheet-head">
          <div>
            <h2 id="sgl-sheet-title" className="sgl-sheet-title">
              Suggest a signal
            </h2>
            <p className="sgl-sheet-subtitle">
              Share an idea for your group to vote on.
            </p>
          </div>
          <button
            type="button"
            className="sgl-sheet-close"
            aria-label="Close composer"
            disabled={pending}
            onClick={requestClose}
          >
            <X size={19} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {confirmDiscard ? (
          <div className="sgl-discard" role="alertdialog" aria-labelledby="sgl-discard-title">
            <span className="sgl-discard-icon">
              <AlertTriangle size={20} aria-hidden="true" />
            </span>
            <h3 id="sgl-discard-title" className="sgl-discard-title">
              Discard this draft?
            </h3>
            <p className="sgl-discard-copy">
              Your title, details, tags and images will be lost.
            </p>
            <div className="sgl-discard-actions">
              <button
                type="button"
                className="sgl-sheet-cancel"
                onClick={() => setConfirmDiscard(false)}
              >
                Keep writing
              </button>
              <button
                type="button"
                className="sgl-discard-btn"
                onClick={onClose}
              >
                Discard
              </button>
            </div>
          </div>
        ) : successGroup ? (
          <div className="sgl-success" role="status">
            <span className="sgl-success-icon">
              <CheckCircle2 size={26} aria-hidden="true" />
            </span>
            <h3 className="sgl-success-title">
              Sent to {successGroup} for voting
            </h3>
            <p className="sgl-success-copy">
              It appears in Signals only if the group passes it at{" "}
              {SUGGY_RULES.passThresholdPct}%.
            </p>
            <div className="sgl-success-actions">
              <button
                type="button"
                className="sgl-sheet-cancel"
                onClick={suggestAnother}
              >
                Suggest another
              </button>
              <button type="button" className="sgl-primary-btn" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : groups.length === 0 ? (
          <div className="sgl-sheet-empty">
            <div className="sgl-empty-icon" aria-hidden="true">
              <Hash size={20} />
            </div>
            <p className="sgl-empty-title">Join a group first</p>
            <p className="sgl-empty-copy">
              Signals are suggested inside a group. Find a group and join it,
              then come back here.
            </p>
            <Link href="/findem" className="sgl-primary-btn" onClick={onClose}>
              Find groups
            </Link>
          </div>
        ) : (
          <form className="sgl-sheet-form" onSubmit={submit} noValidate>
            <div className="sgl-field">
              <span className="sgl-field-label">Send to</span>
              <div className="sgl-chips" role="group" aria-label="Choose a group">
                {groups.map((group) => {
                  const active = group.id === groupId;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      className={`sgl-chip${active ? " is-active" : ""}`}
                      aria-pressed={active}
                      disabled={pending}
                      onClick={() => {
                        setGroupId(group.id);
                        setError(null);
                      }}
                    >
                      {group.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="sgl-field" htmlFor="sgl-compose-title">
              <span className="sgl-field-head">
                <span className="sgl-field-label">Title</span>
                <span className="sgl-field-count">{title.length}/160</span>
              </span>
              <input
                ref={titleRef}
                id="sgl-compose-title"
                className="sgl-input"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError(null);
                }}
                placeholder="Give the idea a clear title"
                maxLength={160}
                disabled={pending}
              />
            </label>

            <label className="sgl-field" htmlFor="sgl-compose-body">
              <span className="sgl-field-head">
                <span className="sgl-field-label">Details</span>
                <span className="sgl-field-count">
                  {body.length}/{SUGGY_RULES.maxBodyLength}
                </span>
              </span>
              <textarea
                id="sgl-compose-body"
                className="sgl-textarea"
                value={body}
                onChange={(event) => {
                  setBody(event.target.value);
                  setError(null);
                }}
                placeholder="What should the group know? What problem does it solve?"
                rows={5}
                maxLength={SUGGY_RULES.maxBodyLength}
                disabled={pending}
              />
              {body.match(/https?:\/\/|www\./) ? (
                <div className="mt-1.5 flex items-start gap-1 text-xs text-[#94a3b8]">
                  <Link2 size={12} className="mt-0.5 shrink-0" aria-hidden />
                  <span className="leading-relaxed">
                    <LinkifiedText text={body} linkClassName="text-[#3b82f6] underline decoration-[#3b82f6]/40 text-underline-offset-1 hover:text-[#60a5fa]" />
                  </span>
                </div>
              ) : null}
            </label>

            <label className="sgl-field" htmlFor="sgl-compose-tags">
              <span className="sgl-field-head">
                <span className="sgl-field-label">
                  <Hash size={13} aria-hidden="true" />
                  Tags
                </span>
                <span
                  className={`sgl-field-count${tags.length > 8 ? " is-over" : ""}`}
                >
                  {tags.length}/8
                </span>
              </span>
              <input
                id="sgl-compose-tags"
                className="sgl-input"
                value={hashtags}
                onChange={(event) => {
                  setHashtags(event.target.value);
                  setError(null);
                }}
                placeholder="#design #community"
                disabled={pending}
              />
              <span className="sgl-helper">
                Separate tags with spaces or commas.
              </span>
            </label>

            <div className="sgl-field">
              <span className="sgl-field-head">
                <span className="sgl-field-label">
                  <ImageIcon size={13} aria-hidden="true" />
                  Images
                </span>
                <span className="sgl-field-count">
                  {mediaPaths.length}/4
                </span>
              </span>
              {viewerId ? (
                <MediaUploader
                  key={uploadKey}
                  userId={viewerId}
                  variant="slots"
                  max={4}
                  disabled={pending}
                  onChange={(paths) => {
                    setMediaPaths(paths);
                    setError(null);
                  }}
                  onBusyChange={setUploading}
                />
              ) : (
                <p className="sgl-helper">Sign in to attach images.</p>
              )}
              {uploading ? (
                <p className="sgl-upload-status" role="status">
                  <Loader2 size={13} className="sgl-spin" aria-hidden="true" />
                  Uploading images...
                </p>
              ) : mediaPaths.length > 0 ? (
                <p className="sgl-upload-status is-ready">
                  {mediaPaths.length} image{mediaPaths.length === 1 ? "" : "s"} ready
                </p>
              ) : null}
            </div>

            <p className="sgl-note">
              Your signal goes to the group for voting. It appears in Signals
              only if it passes {SUGGY_RULES.passThresholdPct}%.
            </p>

            {error ? (
              <p className="sgl-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="sgl-sheet-foot">
              <button
                type="button"
                className="sgl-sheet-cancel"
                disabled={pending}
                onClick={requestClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="sgl-sheet-submit"
                disabled={!canSubmit}
              >
                {pending ? (
                  <>
                    <Loader2 size={14} className="sgl-spin" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  "Send for voting"
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
