"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Send } from "lucide-react";
import {
  MediaUploader,
  type MediaUploaderHandle,
} from "@/components/media/MediaUploader";
import { Avatar } from "@/components/ui/avatar";
import type { HomeProfileDetail } from "./homeData";

export function Composer({
  onPost,
  showToast,
  onOpenProfile,
  userId,
  viewerAvatar,
  viewerName,
  viewerHandle,
}: {
  onPost: (
    text: string,
    tags: string,
    mediaPaths?: string[]
  ) => Promise<boolean | void> | boolean | void;
  showToast: (message: string) => void;
  onOpenProfile?: (detail: HomeProfileDetail) => void;
  /** Signed-in member id used for post-media uploads. */
  userId?: string;
  viewerAvatar?: string | null;
  viewerName?: string;
  viewerHandle?: string;
}) {
  const [text, setText] = useState("");
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const uploaderRef = useRef<MediaUploaderHandle>(null);
  const showPhotoTray = mediaPaths.length > 0 || uploading;

  const openPhotoPicker = () => {
    if (!userId) {
      showToast("Sign in to upload photos");
      return;
    }
    if (mediaPaths.length >= 4 && !uploading) {
      showToast("You can add up to 4 images.");
      return;
    }
    uploaderRef.current?.openPicker();
  };

  const submit = async () => {
    if (submitting) return;
    if (uploading) {
      showToast("Wait for photos to finish uploading");
      return;
    }
    const value = text.trim();
    if (!value && mediaPaths.length === 0) {
      showToast("Write a post first");
      return;
    }
    const tags = (value.match(/#\w+/g) ?? []).join(" ");
    setSubmitting(true);
    let ok = true;
    try {
      const result = await onPost(value, tags, mediaPaths);
      if (result === false) ok = false;
    } catch {
      ok = false;
    }
    setSubmitting(false);
    if (!ok) return;
    setText("");
    setMediaPaths([]);
    setUploading(false);
    setUploaderKey((value) => value + 1);
    if (inputRef.current) inputRef.current.style.height = "";
  };

  return (
    <section className="card relative p-4" aria-label="Composer">
      <div className="flex items-start gap-3">
        <span className="mt-1.5 shrink-0">
          <button
            type="button"
            aria-label="View your profile"
            onClick={() =>
              onOpenProfile?.({ name: viewerName ?? "Member", handle: viewerHandle })
            }
            className="inline-flex rounded-full"
          >
            <Avatar
              src={viewerAvatar}
              name={viewerName ?? "Member"}
              alt={viewerName ?? "Your profile"}
              size={44}
            />
          </button>
        </span>
        <textarea
          ref={inputRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            const element = event.currentTarget;
            element.style.height = "auto";
            element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
          }}
          rows={1}
          placeholder="Share with the network"
          aria-label="Share with the network"
          className="composer-input no-scrollbar min-w-0 flex-1 resize-none overflow-y-auto text-[16px] leading-6 text-zinc-100"
        />
      </div>

      {/* Up to 4 photos upload straight to post-media through the shared uploader. */}
      <div className={showPhotoTray ? "mt-2 sm:ml-[56px]" : "hidden"}>
        <MediaUploader
          key={uploaderKey}
          ref={uploaderRef}
          userId={userId ?? ""}
          onChange={setMediaPaths}
          onBusyChange={setUploading}
          variant="strip"
          max={4}
          label="Add image"
          disabled={submitting}
        />
      </div>

      <div className="relative mt-2 flex items-center gap-1.5 border-t border-[var(--line)] pt-3">
        <button
          type="button"
          aria-label="Attach image"
          title="Add photos (up to 4)"
          onClick={openPhotoPicker}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)]"
        >
          <ImageIcon size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={submitting}
          aria-busy={submitting || undefined}
          className="post-btn ml-auto inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
        >
          Post{" "}
          {submitting ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={15} className="plane" aria-hidden="true" />
          )}
        </button>
      </div>
    </section>
  );
}
