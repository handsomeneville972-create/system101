/** Sponsored placement tiers for De'System Apps. Client-safe. */

export type AdTierId = "silver" | "gold" | "platinum";
export type AdBilling = "monthly" | "yearly";
export type AdPlacement = "in-list" | "home-video";

export type AdTier = {
  id: AdTierId;
  name: string;
  monthlyKes: number;
  blurb: string;
  features: string[];
  popular?: boolean;
  weight: number;
  placements: AdPlacement[];
};

export const AD_TIERS: AdTier[] = [
  {
    id: "silver",
    name: "Silver",
    monthlyKes: 2940,
    blurb: "Your ad rotates in your chosen slot: Apps directory or Home feed video.",
    features: [
      "Apps directory card or Home feed video placement",
      "Clearly labelled as an ad",
      "Campaign impressions and clicks dashboard",
      "Monthly or yearly billing",
    ],
    weight: 1,
    placements: ["in-list"],
  },
  {
    id: "gold",
    name: "Gold",
    monthlyKes: 5940,
    blurb: "More visibility with priority rotation in your chosen slot.",
    features: [
      "Everything in Silver",
      "Priority rotation in your chosen placement",
      "Placement shown separately in campaign stats",
      "Monthly or yearly billing",
    ],
    popular: true,
    weight: 2,
    placements: ["in-list"],
  },
  {
    id: "platinum",
    name: "Platinum",
    monthlyKes: 11940,
    blurb: "The most visibility: rotates most often in your chosen slot.",
    features: [
      "Everything in Gold",
      "Rotates more often than Gold and Silver",
      "Priority support",
      "Monthly or yearly billing",
    ],
    weight: 4,
    placements: ["in-list"],
  },
];

export function adTier(id: string): AdTier | null {
  return AD_TIERS.find((tier) => tier.id === id) ?? null;
}

export function pickWeightedAd<T extends { tier: AdTierId }>(
  campaigns: T[],
  seed: number,
): T | null {
  if (campaigns.length === 0) return null;
  const weights = campaigns.map((campaign) => {
    if (campaign.tier === "platinum") return 4;
    if (campaign.tier === "gold") return 2;
    return 1;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let pick = Math.abs(Math.trunc(seed)) % total;
  for (let index = 0; index < campaigns.length; index += 1) {
    pick -= weights[index];
    if (pick < 0) return campaigns[index];
  }
  return campaigns[0] ?? null;
}

export function adPriceKesCents(tierId: string, billing: AdBilling): number {
  const tier = adTier(tierId);
  if (!tier) return 0;
  return tier.monthlyKes * (billing === "yearly" ? 10 : 1) * 100;
}

export function formatKes(cents: number): string {
  return `KSh ${Math.round(cents / 100).toLocaleString("en-US")}`;
}

export function campaignEndsAt(billing: AdBilling, from = new Date()): Date {
  const end = new Date(from);
  if (billing === "yearly") end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  return end;
}

export type AdCampaignRecord = {
  id: string;
  owner_id: string;
  tier: AdTierId;
  billing: AdBilling;
  price_kes_cents: number;
  brand_name: string;
  pitch: string;
  cta: string;
  destination_url: string;
  video_url: string | null;
  placements: AdPlacement[];
  status: "pending_payment" | "active" | "paused" | "expired";
  payment_reference: string | null;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
  impressions: number;
  clicks: number;
};
