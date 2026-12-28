"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { OctFrame } from "./octagon";

/** Bottom sheet with drag handle, spring slide-up and backdrop-to-close. */
export function BottomSheet({
  label,
  onClose,
  children,
  className = "",
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="absolute inset-0 z-[60]">
      <button
        type="button"
        aria-label={`Close ${label}`}
        onClick={onClose}
        className="dsm-backdrop-in absolute inset-0 bg-black/70"
      />
      <div
        className={`dsm-sheet-up no-scrollbar absolute inset-x-0 bottom-0 max-h-[86%] overflow-y-auto overscroll-contain rounded-t-[24px] border-t border-[#2f3336] bg-[#121315] pb-[max(1rem,env(safe-area-inset-bottom))] ${className}`}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/30"
        />
        {children}
      </div>
    </div>
  );
}

export function MenuRow({
  icon: Icon,
  label,
  danger = false,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex min-h-[48px] w-full items-center gap-4 px-5 py-2.5 text-left text-[16px] font-semibold transition hover:bg-white/5 ${
        danger ? "text-[#f4212e]" : "text-white"
      }`}
    >
      <OctFrame size={32}>
        <Icon size={18} strokeWidth={2} aria-hidden="true" />
      </OctFrame>
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </button>
  );
}

/** Reusable clean empty state used by Signals, Shelf, Apps and Guilds. */
export function MobileEmptyState({
  icon: Icon,
  label,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  label: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-8 py-16 text-center">
      <OctFrame size={64} className="text-white/70">
        <Icon size={28} strokeWidth={1.8} aria-hidden="true" />
      </OctFrame>
      <p className="mt-4 text-[15px] font-bold text-white [overflow-wrap:anywhere]">
        {label}
      </p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 min-h-[40px] rounded-full bg-white px-5 py-2 text-[14px] font-extrabold text-black"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
