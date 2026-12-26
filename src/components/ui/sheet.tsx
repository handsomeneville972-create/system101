"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/** Shared centered sheet dialog used by Group Chat and Settings. */
export function Sheet({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fade-in fixed inset-0 z-[70] overflow-y-auto bg-black/60 px-3 pb-8 pt-[max(1rem,var(--safe-area-inset-top))] backdrop-blur-xl"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex min-h-full items-center justify-center py-4">
        <div
          className={`sheet-in w-full ${
            wide ? "max-w-[640px]" : "max-w-[540px]"
          } overflow-hidden rounded-[24px] border border-[var(--line-strong)] bg-[#141416]/95 shadow-2xl`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center gap-3 border-b border-[var(--line)] px-5 py-4">
            <h2 className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
          <div className="px-5 py-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default Sheet;
