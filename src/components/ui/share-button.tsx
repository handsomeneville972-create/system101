"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { shareUrl } from "@/lib/urls";

type State = "idle" | "copied" | "error";

/**
 * One share control for every public resource. Uses the platform share sheet
 * when it exists, the clipboard next, and a hidden textarea as the last resort.
 * The URL always comes from the central builder, never from the address bar.
 */
export function ShareButton({
  path,
  title,
  text,
  label = "Share",
  className = "",
}: {
  path: string;
  title: string;
  text?: string | null;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<State>("idle");

  function mark(next: State) {
    setState(next);
    window.setTimeout(() => setState("idle"), 1600);
  }

  function legacyCopy(url: string) {
    const field = document.createElement("textarea");
    field.value = url;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(field);
    if (!ok) throw new Error("copy failed");
  }

  async function share() {
    const url = shareUrl(path);
    const data: ShareData = { title, url };
    if (text) data.text = text;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return;
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        legacyCopy(url);
      }
      mark("copied");
    } catch {
      try {
        legacyCopy(url);
        mark("copied");
      } catch {
        mark("error");
      }
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={`${label} ${title}`}
      className={`btn-pill inline-flex min-h-11 items-center gap-2 border border-white/[0.14] px-4 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04] ${className}`}
    >
      {state === "copied" ? (
        <Check className="h-4 w-4 text-emerald-300" aria-hidden />
      ) : (
        <Share2 className="h-4 w-4" aria-hidden />
      )}
      <span aria-live="polite">
        {state === "copied" ? "Link copied" : state === "error" ? "Copy failed" : label}
      </span>
    </button>
  );
}
