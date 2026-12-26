"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Plus, Send, X } from "lucide-react";
import {
  MediaUploader,
  type MediaUploaderHandle,
} from "@/components/media/MediaUploader";
import { Avatar } from "@/components/ui/avatar";
import {
  BulbIcon,
  MenuShell,
  OctIcon,
  PostsIcon,
} from "./homeShared";
import type { HomeProfileDetail } from "./homeData";

export function Composer({
  openMenu,
  setOpenMenu,
  onPost,
  onCreateSuggy,
  showToast,
  onOpenProfile,
  userId,
  viewerAvatar,
  viewerName,
  viewerHandle,
}: {
  openMenu: string | null;
  setOpenMenu: (value: string | null) => void;
  onPost: (
    text: string,
    tags: string,
    mediaPaths?: string[]
  ) => Promise<boolean | void> | boolean | void;
  onCreateSuggy: () => void;
  showToast: (message: string) => void;
  onOpenProfile?: (detail: HomeProfileDetail) => void;
  /** Signed-in member id used for post-media uploads. */
  userId?: string;
  viewerAvatar?: string | null;
  viewerName?: string;
  viewerHandle?: string;
}) {
  const [text, setText] = useState("");
  const [postMode, setPostMode] = useState(false);
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const uploaderRef = useRef<MediaUploaderHandle>(null);
  const menuOpen = openMenu === "composer-upload";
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
    setPostMode(false);
    setMediaPaths([]);
    setUploading(false);
    setUploaderKey((value) => value + 1);
    if (inputRef.current) inputRef.current.style.height = "";
  };

  return (
    <section className="card relative p-4" aria-label="Composer">
      {postMode ? (
        <div className="mb-2 ml-[56px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] py-1 pl-3 pr-1.5 text-[12px] font-bold">
            <PostsIcon size={14} /> Post to Home feed
            <button
              type="button"
              aria-label="Cancel post mode"
              onClick={() => setPostMode(false)}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/50 text-zinc-200 transition hover:text-white"
            >
              <X size={11} aria-hidden="true" />
            </button>
          </span>
        </div>
      ) : null}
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
          placeholder={
            postMode ? "Share a post with the network" : "Share with the network"
          }
          aria-label={
            postMode ? "Share a post with the network" : "Share with the network"
          }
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
          aria-label="Upload"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setOpenMenu(menuOpen ? null : "composer-upload")}
          className="spin-hover inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-zinc-200 transition hover:bg-[var(--surface-3)]"
        >
          <OctIcon size={30}>
            <Plus
              size={16}
              className={`transition-transform duration-200 ${
                menuOpen ? "rotate-45" : ""
              }`}
              aria-hidden="true"
            />
          </OctIcon>
          <span className="text-[13px] font-semibold">Upload</span>
        </button>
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

        {menuOpen ? (
          <MenuShell
            label="Create"
            className="bottom-[calc(100%+6px)] left-0 w-[292px]"
          >
            <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
              Create
            </p>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenu(null);
                onCreateSuggy();
              }}
              className="spin-hover flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--surface-3)]"
            >
              <OctIcon size={38}>
                <BulbIcon size={19} />
              </OctIcon>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold leading-tight text-zinc-100">
                  Create Suggy
                </span>
                <span className="block text-[12px] leading-snug text-[var(--muted)]">
                  Pushed to a selected group for voting
                </span>
              </span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenu(null);
                setPostMode(true);
                inputRef.current?.focus();
              }}
              className="spin-hover flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--surface-3)]"
            >
              <OctIcon size={38}>
                <PostsIcon size={19} />
              </OctIcon>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold leading-tight text-zinc-100">
                  Create Post
                </span>
                <span className="block text-[12px] leading-snug text-[var(--muted)]">
                  Pushed to Home feed
                </span>
              </span>
            </button>
          </MenuShell>
        ) : null}
      </div>
    </section>
  );
}
