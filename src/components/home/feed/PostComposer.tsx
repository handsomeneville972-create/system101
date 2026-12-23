"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Plus, Send } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { createHomePost } from "@/lib/actions/home-posts";
import { HOME_POST_MAX_LENGTH, type HomeFeedPerson } from "@/lib/home-feed";
import { cn } from "@/lib/cn";

/**
 * The Home composer. Posts go to the real `home_posts` table through a server
 * action; the page refreshes so the new post arrives from the database.
 */
export function PostComposer({ viewer }: { viewer: HomeFeedPerson | null }) {
  const router = useRouter();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const trimmed = text.trim();
  const overLimit = trimmed.length > HOME_POST_MAX_LENGTH;

  const submit = () => {
    setError(null);
    if (!trimmed) {
      setError("Write a post first.");
      return;
    }
    if (overLimit) return;

    startTransition(async () => {
      const result = await createHomePost(trimmed);
      if (!result.ok) {
        setError(result.error ?? "Could not post that.");
        return;
      }
      setText("");
      if (inputRef.current) inputRef.current.style.height = "";
      router.refresh();
    });
  };

  return (
    <section className="card p-4" aria-label="Composer">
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
              const element = event.currentTarget;
              element.style.height = "auto";
              element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                submit();
              }
            }}
            placeholder="Share with the network"
            aria-describedby="home-composer-hint"
            aria-invalid={error ? true : undefined}
            className="home-composer no-scrollbar w-full resize-none overflow-y-auto px-4 text-[16px] leading-6 text-zinc-100"
            style={{ minHeight: 56 }}
          />

          <div className="mt-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setNotice("Photo uploads are not available yet.")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden />
              Upload
            </button>
            <button
              type="button"
              onClick={() => setNotice("Photo uploads are not available yet.")}
              aria-label="Attach image"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <ImageIcon className="h-4 w-4" aria-hidden />
            </button>

            <p id="home-composer-hint" className="truncate text-[11px] text-zinc-500">
              {notice ??
                (trimmed.length > 0
                  ? `${trimmed.length}/${HOME_POST_MAX_LENGTH}`
                  : "Ctrl + Enter to post")}
            </p>

            <button
              type="button"
              onClick={submit}
              disabled={pending || !trimmed || overLimit}
              className={cn(
                "ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-zinc-950 transition-colors",
                "hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black",
                "disabled:cursor-not-allowed disabled:opacity-50"
              )}
            >
              {pending ? "Posting…" : "Post"}
              <Send className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>

          {error ? (
            <p role="alert" className="mt-2 text-xs text-zinc-300">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
