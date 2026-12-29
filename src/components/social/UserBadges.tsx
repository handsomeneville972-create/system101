"use client";

import { BadgeCheck, Crown } from "lucide-react";
import { cn } from "@/lib/cn";

/** Identity verification badge — admin-granted, never purchasable. */
export function VerifiedBadge({
  size = 15,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <BadgeCheck
      size={size}
      className={cn("shrink-0 text-white", className)}
      aria-label="Verified account"
    >
      <title>Verified account</title>
    </BadgeCheck>
  );
}

/** Plus membership badge — clearly separate from identity verification. */
export function PremiumBadge({
  size = 14,
  className,
  compact = false,
}: {
  size?: number;
  className?: string;
  compact?: boolean;
}) {
  return (
    <span
      title="Plus membership badge — not identity verification"
      aria-label="Plus member"
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/30 bg-amber-300/10 font-bold text-amber-200",
        compact ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10px]",
        className,
      )}
    >
      <Crown size={compact ? 10 : size} aria-hidden="true" />
      Plus
    </span>
  );
}
