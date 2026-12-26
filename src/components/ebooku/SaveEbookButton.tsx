"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toggleEbookSave } from "@/lib/actions/ebooks";

export function SaveEbookButton({
  ebookId,
  initialSaved,
  onToast,
}: {
  ebookId: string;
  initialSaved: boolean;
  onToast?: (message: string) => void;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const result = await toggleEbookSave(ebookId, next);
      if (!result.ok) {
        setSaved(!next);
        onToast?.(result.error ?? "Could not update that bookmark.");
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={saved ? "Remove book from saved" : "Save book"}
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
