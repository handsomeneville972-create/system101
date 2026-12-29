"use client";

import { Repeat2 } from "lucide-react";
import { SocialPostCard } from "@/components/social/SocialPostCard";
import type { ProfileRepost } from "@/lib/home-feed";

export function ProfileRepostsList({
  reposts,
  reposterName,
  showToast,
  variant = "desktop",
}: {
  reposts: ProfileRepost[];
  reposterName: string;
  showToast: (message: string) => void;
  variant?: "desktop" | "mobile";
}) {
  if (reposts.length === 0) {
    return (
      <div
        className={
          variant === "mobile"
            ? "px-4 py-12 text-center text-[13px] text-[var(--muted)]"
            : "px-6 py-14 text-center text-[13px] text-[var(--dp-muted,#8b8f94)]"
        }
      >
        <Repeat2 size={20} className="mx-auto mb-2 opacity-50" aria-hidden />
        No reposts yet.
      </div>
    );
  }
  return (
    <div className={variant === "mobile" ? "flex flex-col gap-3 p-3" : "flex flex-col gap-3 p-3"}>
      {reposts.map((item) => (
        <div key={`${item.post.id}:${item.repostedAt}`} className="min-w-0">
          <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[12px] font-semibold text-[var(--muted,#8b8f94)]">
            <Repeat2 size={13} aria-hidden />
            {reposterName} reposted
          </p>
          <SocialPostCard
            post={item.post}
            showToast={showToast}
            repostedBy={reposterName}
          />
        </div>
      ))}
    </div>
  );
}
