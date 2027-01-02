export type ProfilePreviewData = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string | null;
  interestLabel: string | null;
  /** Users this profile has networked with (outgoing network count). */
  networkCount: number;
  /** Users who have networked with this profile (incoming networking count). */
  networkingCount: number;
  /** Number of members who networked with both this profile and the viewer. */
  mutualCount: number;
  /** Names of up to 2 members who networked with this profile and are also networked with the viewer. */
  mutualNames: string[];
  /** True when the signed-in member is networked with this profile. */
  isNetworked: boolean;
  /** Profile owner's gender display value, for the gender icon indicator. */
  genderDisplay: "male" | "female" | "prefer_not_to_say";
  isSelf: boolean;
  canMessage: boolean;
  messageBlocked: boolean;
  verified: boolean;
  premiumBadge: boolean;
};

export const PROFILE_PREVIEW_CACHE_TTL_MS = 5 * 60_000;
