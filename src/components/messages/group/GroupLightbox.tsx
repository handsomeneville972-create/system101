"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function GroupLightbox({
  url,
  label,
  onClose,
}: {
  url: string | null;
  label: string;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!url) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
      className="gc-fade-in fixed inset-0 z-[80] flex flex-col bg-black/95 p-4 backdrop-blur-sm"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 pb-3">
        <p className="text-[13px] font-semibold text-[#a3a3a3]">{label}</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close photo"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[rgba(235,235,235,0.38)] bg-[#171717] text-white active:scale-95"
        >
          <X size={19} aria-hidden />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={label}
          onClick={(event) => event.stopPropagation()}
          className="max-h-full max-w-[92vw] rounded-[16px] object-contain"
        />
      </div>
    </div>
  );
}
