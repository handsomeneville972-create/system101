import {
  BookOpen,
  ChartLine,
  CirclePlay,
  CodeXml,
  Dumbbell,
  Flame,
  Gamepad2,
  Megaphone,
  Music,
  PenTool,
  Rocket,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import type { InterestSlug } from "@/lib/domain";
import { cn } from "@/lib/cn";

/** Silver line icon for each interest. One map, keyed by interest slug. */
export const INTEREST_ICONS: Record<InterestSlug, LucideIcon> = {
  business: Rocket,
  trading: ChartLine,
  tech: CodeXml,
  content: CirclePlay,
  design: PenTool,
  music: Music,
  fitness: Dumbbell,
  books: BookOpen,
  gaming: Gamepad2,
  marketing: Megaphone,
  mindset: Sprout,
  faith: Flame,
};

const SIZES = {
  sm: "h-10 w-10",
  md: "h-12 w-12",
  lg: "h-14 w-14",
  xl: "h-24 w-24",
} as const;

/** Octagon icon tile. The icon is always a silver line icon. */
export function InterestGlyph({
  slug,
  size = "md",
  className,
}: {
  slug: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const Icon = INTEREST_ICONS[slug as InterestSlug] ?? Sprout;
  return (
    <span
      aria-hidden="true"
      className={cn("fm-glyph avatar-octagon-clip", SIZES[size], className)}
    >
      <Icon
        className={cn("text-zinc-100", size === "xl" ? "h-[44%] w-[44%]" : "h-[46%] w-[46%]")}
        strokeWidth={size === "xl" ? 1.1 : 1.4}
      />
    </span>
  );
}
