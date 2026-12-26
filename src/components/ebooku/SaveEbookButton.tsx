"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toggleEbookSave } from "@/lib/actions/ebooks";

export function SaveEbookButton({
  ebookId,
  initialSaved,
  onToast,
  variant = "pill",
}: {
  ebookId: string;
  initialSaved: boolean;
  onToast?: (message: string) => void;
  variant?: "pill" | "icon";
}) {
  const [override, setOverride] = useState<boolean | null>(null);
  const saved = override ?? initialSaved;
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !saved;
    setOverride(next);
    startTransition(async () => {
      const result = await toggleEbookSave(ebookId, next);
      if (!result.ok) {
        setOverride(!next);
        onToast?.(result.error ?? "Could not update that bookmark.");
      }
    });
  };

  const label = saved ? "Remove book from saved" : "Save book";

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          toggle();
        }}
        disabled={pending}
        aria-label={label}
        title={saved ? "Saved" : "Save book"}
        aria-pressed={saved}
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition disabled:opacity-50 ${
          saved
            ? "bg-white text-zinc-950"
            : "bg-black/35 text-zinc-300 hover:bg-white/10 hover:text-white"
        }`}
      >
        <Bookmark size={14} className={saved ? "fill-zinc-950" : ""} aria-hidden />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={label}
      aria-pressed={saved}
      className={`btn-pill inline-flex items-center gap-1.5 border hairline px-3 py-1 text-xs transition disabled:opacity-50 ${
        saved ? "bg-white text-black" : "bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]"
      }`}
    >
      <Bookmark size={13} className={saved ? "fill-black" : ""} aria-hidden />
      {saved ? "Saved" : "Save"}
    </button>
  );
}
