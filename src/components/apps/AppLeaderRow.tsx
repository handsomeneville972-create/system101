import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * One label / dotted leader / value row. The dotted line is the small detail
 * that makes a stats block easy to scan at a glance.
 */
export function AppLeaderRow({
  icon: Icon,
  label,
  value,
  muted = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-baseline gap-2.5 text-xs">
      <dt className="flex shrink-0 items-center gap-1.5 text-zinc-500">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </dt>
      <span
        aria-hidden
        className="min-w-3 flex-1 translate-y-[-3px] border-b border-dotted border-white/[0.16]"
      />
      <dd
        className={cn(
          "shrink-0 text-right tabular-nums",
          muted ? "text-zinc-500" : "text-zinc-300"
        )}
      >
        {value}
      </dd>
    </div>
  );
}
