/** Sponsored placement tiers for De'System Apps. Client-safe. */

export type AdTierId = "silver" | "gold" | "platinum";
export type AdBilling = "monthly" | "yearly";
export type AdPlacement = "in-list";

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
    blurb: "Your ad rotates in the Apps directory sponsored slot.",
    features: [
      "Sponsored card in Discover results",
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
    blurb: "More visibility with priority rotation in Discover.",
    features: [
      "Everything in Silver",
      "Priority rotation in the sponsored slot",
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
    blurb: "The most visibility: rotates more often than Gold.",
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
