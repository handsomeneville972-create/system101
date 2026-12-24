"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Plus, Send, X } from "lucide-react";
import {
  Avatar,
  BulbIcon,
  MenuShell,
  OctIcon,
  PostsIcon,
} from "./homeShared";
import {
  HOME_DEFAULTS,
  HOME_OWN_AVATAR,
  type HomeProfileDetail,
} from "./homeData";

export function Composer({
  openMenu,
  setOpenMenu,
  onPost,
  onCreateSuggy,
  showToast,
  onOpenProfile,
}: {
  openMenu: string | null;
  setOpenMenu: (value: string | null) => void;
  onPost: (text: string, tags: string) => void;
  onCreateSuggy: () => void;
  showToast: (message: string) => void;
  onOpenProfile?: (detail: HomeProfileDetail) => void;
}) {
  const [text, setText] = useState("");
  const [imageNotice, setImageNotice] = useState(false);
  const [postMode, setPostMode] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const menuOpen = openMenu === "composer-upload";

  const submit = () => {
    const value = text.trim();
    if (!value) {
      showToast("Write a post first");
      return;
    }
    const tags = (value.match(/#\w+/g) ?? []).join(" ");
    onPost(value, tags);
    setText("");
    setImageNotice(false);
    setPostMode(false);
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
          <Avatar
            src={HOME_OWN_AVATAR}
            name={HOME_DEFAULTS.displayName}
            handle={HOME_DEFAULTS.handle}
            note={HOME_DEFAULTS.category ?? "Builder"}
            size={44}
            onProfile={onOpenProfile}
          />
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

      {imageNotice ? (
        <div className="ml-[56px] mt-1">
          <div className="relative flex max-w-[320px] flex-col items-center gap-1.5 overflow-hidden rounded-[16px] border border-dashed border-[var(--line-strong)] bg-black/40 px-4 py-5 text-center">
            <span className="spin-hover relative inline-flex">
              <OctIcon size={40}>
                <ImageIcon size={18} aria-hidden="true" />
              </OctIcon>
            </span>
            <p className="relative text-[13px] font-semibold text-zinc-200">
              Photo uploads are not available yet.
            </p>
            <p className="relative text-[12px] text-[var(--muted)]">
              1 image per post
            </p>
            <span className="relative mt-1 flex gap-2">
              <button
                type="button"
                onClick={() => showToast("Photo uploads are not available yet")}
                className="rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3.5 py-1.5 text-[12px] font-bold text-zinc-100 transition hover:bg-zinc-700"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => setImageNotice(false)}
                className="rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3.5 py-1.5 text-[12px] font-bold text-[var(--silver)] transition hover:text-white"
              >
                Remove
              </button>
            </span>
            <button
              type="button"
              aria-label="Dismiss image notice"
              onClick={() => setImageNotice(false)}
              className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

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
          onClick={() => {
            setImageNotice(true);
            showToast("Photo uploads are not available yet");
          }}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)]"
        >
          <ImageIcon size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={submit}
          className="post-btn ml-auto inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          Post <Send size={15} className="plane" aria-hidden="true" />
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
