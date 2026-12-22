"use client";

import { useEffect, type ReactNode } from "react";

export type SheetKind = "create" | "attach" | "group" | "member" | "shelf";

export function BottomSheet({
  kind,
  titleId,
  onClose,
  busy,
  footer,
  children,
}: {
  kind: SheetKind;
  titleId: string;
  onClose: () => void;
  busy?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (busy) return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const fixedHeight = kind === "create" ? "74%" : kind === "attach" ? "68%" : undefined;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        aria-label="Close sheet"
        tabIndex={-1}
        onClick={() => {
          if (!busy) onClose();
        }}
        className="absolute inset-0 cursor-default"
      />
      <div
        className="gc-sheet-up relative flex w-full max-w-[620px] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-[rgba(235,235,235,0.38)] bg-[#161616] pt-3"
        style={
          fixedHeight
            ? { height: fixedHeight }
            : { maxHeight: "92%", maxWidth: kind === "member" ? 480 : undefined }
        }
      >
        <div className="mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full bg-[#2a2a2a]" />
        <div className="gc-no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-7">
          {children}
        </div>
        {footer ? (
          <div className="shrink-0 border-t border-[rgba(235,235,235,0.08)] bg-[#161616] px-5 pb-6 pt-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
