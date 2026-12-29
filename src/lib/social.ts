export type ProfilePreviewData = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string | null;
  interestLabel: string | null;
  followers: number;
  following: number;
  mutualCount: number;
  mutualNames: string[];
  isFollowing: boolean;
  isSelf: boolean;
  canMessage: boolean;
  messageBlocked: boolean;
  verified: boolean;
  premiumBadge: boolean;
};

export const PROFILE_PREVIEW_CACHE_TTL_MS = 5 * 60_000;
