"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Image as ImageIcon, Lightbulb, Plus, Send } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { MediaUploader, type MediaUploaderHandle } from "@/components/media/MediaUploader";
import { createHomePost } from "@/lib/actions/home-posts";
import {
  HOME_POST_MAX_LENGTH,
  type HomeFeedPerson,
  type HomePost,
} from "@/lib/home-feed";
import { cn } from "@/lib/cn";

/**
 * Home composer. Up to four images upload straight to Storage; posting is
 * optimistic so the new card appears before the server confirms.
 */
export function PostComposer({
  viewer,
  onCreated,
}: {
  viewer: HomeFeedPerson | null;
  onCreated?: (post: HomePost) => void;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const uploaderRef = useRef<MediaUploaderHandle>(null);
  const [text, setText] = useState("");
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [uploadKey, setUploadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const trimmed = text.trim();
  const overLimit = trimmed.length > HOME_POST_MAX_LENGTH;
  const canSend =
    (trimmed.length > 0 || mediaPaths.length > 0) &&
    !overLimit &&
    !uploading &&
    !pending;

  const grow = (element: HTMLTextAreaElement) => {
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
  };

  const submit = async () => {
    if (!canSend) return;
    setError(null);
    if (!viewer?.id) {
      setError("Please sign in to post.");
      return;
    }
    if (trimmed.length === 0 && mediaPaths.length === 0) {
      setError("Write a post or add an image first.");
      return;
    }
    setPending(true);
    try {
      const result = await createHomePost(trimmed, mediaPaths);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onCreated?.(result.post);
      setText("");
      setMediaPaths([]);
      setUploadKey((key) => key + 1);
      if (inputRef.current) {
        inputRef.current.style.height = "";
        inputRef.current.focus();
      }
    } catch {
      setError("Could not post that. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="card static-card ds-composer-card" aria-label="Composer">
      <div className="flex items-start gap-3">
        <span className="mt-1.5 shrink-0">
          <Avatar
            name={viewer?.name ?? "You"}
            src={viewer?.avatarUrl}
            size={44}
            loading="eager"
          />
        </span>
        <div className="min-w-0 flex-1">
          <label htmlFor="home-composer" className="sr-only">
            Share with the network
          </label>
          <textarea
            id="home-composer"
            ref={inputRef}
            value={text}
            rows={1}
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
              grow(event.currentTarget);
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                void submit();
              }
            }}
            placeholder="Share with the network"
            aria-describedby="home-composer-hint"
            aria-invalid={error ? true : undefined}
            className="home-composer composer-input no-scrollbar w-full resize-none overflow-y-auto text-[16px] leading-6 text-zinc-100"
          />

          <div className={cn("mt-2", mediaPaths.length === 0 && !uploading && "ds-uploader-empty")}>
            <MediaUploader
              key={uploadKey}
              ref={uploaderRef}
              userId={viewer?.id ?? ""}
              variant="strip"
              disabled={pending}
              onChange={(paths) => {
                setMediaPaths(paths);
                setError(null);
              }}
              onBusyChange={setUploading}
            />
          </div>

          <div className="relative mt-2 flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Upload"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((open) => !open)}
              className="ds-composer-tool spin-hover"
            >
              <span className="ds-composer-tool-icon">
                <Plus
                  className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    menuOpen && "rotate-45"
                  )}
                  aria-hidden
                />
              </span>
              Upload
            </button>
            <button
              type="button"
              onClick={() => uploaderRef.current?.openPicker()}
              aria-label="Attach image"
              disabled={pending || uploading || mediaPaths.length >= 4}
              className="ds-composer-icon-btn"
            >
              <ImageIcon className="h-4 w-4" aria-hidden />
            </button>

            <p id="home-composer-hint" className="truncate text-[11px] text-zinc-500">
              {trimmed.length > 0
                ? `${trimmed.length}/${HOME_POST_MAX_LENGTH}`
                : mediaPaths.length > 0
                  ? `${mediaPaths.length}/4 images`
                  : "Up to 4 images"}
            </p>

            <button
              type="button"
              onClick={() => void submit()}
              disabled={!canSend}
              className="ds-post-btn post-btn ml-auto"
            >
              {pending ? "Posting…" : "Post"}
              <Send className="plane h-3.5 w-3.5" aria-hidden />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                aria-label="Create"
                className="ds-composer-menu fade-in"
              >
                <Link
                  href="/suggy"
                  role="menuitem"
                  className="ds-composer-menu-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="ds-composer-menu-icon">
                    <Lightbulb className="h-4 w-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-zinc-100">
                      Create Suggy
                    </span>
                    <span className="block text-xs text-zinc-500">
                      Push a signal to your group
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  className="ds-composer-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    if (inputRef.current) {
                      grow(inputRef.current);
                      inputRef.current.focus();
                    }
                  }}
                >
                  <span className="ds-composer-menu-icon">
                    <ImageIcon className="h-4 w-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-zinc-100">
                      Create Post
                    </span>
                    <span className="block text-xs text-zinc-500">
                      Share to the Home feed
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="ds-composer-menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    uploaderRef.current?.openPicker();
                  }}
                >
                  <span className="ds-composer-menu-icon">
                    <Plus className="h-4 w-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-zinc-100">
                      Add photos
                    </span>
                    <span className="block text-xs text-zinc-500">
                      1–4 images, 10 MB each
                    </span>
                  </span>
                </button>
              </div>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="mt-2 text-xs text-red-300">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
