export type PlanCode = "basic" | "pro" | "plus";

export type EntitlementValue = boolean | number | string | null;
export type EntitlementMap = Record<string, EntitlementValue>;

export type PlanInfo = {
  id: string;
  code: PlanCode;
  name: string;
  description: string | null;
  currency: string;
  monthlyPriceCents: number;
  annualPriceCents: number;
  active: boolean;
  sortOrder: number;
  paystackPlanMonthlyCode: string | null;
  paystackPlanAnnualCode: string | null;
  entitlements: EntitlementMap;
};

export type SubscriptionStatus = "active" | "past_due" | "canceled" | "expired";
export type BillingInterval = "monthly" | "annual";

export type SubscriptionSummary = {
  id: string;
  planId: string;
  planCode: PlanCode;
  planName: string;
  status: SubscriptionStatus;
  billingInterval: BillingInterval;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  graceUntil: string | null;
  pendingPlanCode: PlanCode | null;
  pendingInterval: BillingInterval | null;
  provider: string;
  providerSubscriptionCode: string | null;
  providerPlanCode: string | null;
};

export type ViewerEntitlements = {
  plan: PlanInfo;
  planCode: PlanCode;
  /** Effective status after expiry/grace evaluation. */
  accessStatus: "free" | "active" | "past_due" | "canceled_period_end" | "expired";
  isPaid: boolean;
  subscription: SubscriptionSummary | null;
  values: EntitlementMap;
};

export type InvoiceItem = {
  id: string;
  number: string;
  planName: string;
  billingInterval: BillingInterval | null;
  amountCents: number;
  currency: string;
  status: "open" | "paid" | "void" | "uncollectible";
  periodStart: string | null;
  periodEnd: string | null;
  paidAt: string | null;
  createdAt: string;
  paymentReference: string | null;
  receiptNumber: string | null;
};

export type PaymentMethodSummary = {
  id: string;
  brand: string;
  last4: string | null;
  expMonth: number | null;
  expYear: number | null;
  isDefault: boolean;
};

export type SubscriptionPageData = {
  viewerId: string;
  plans: PlanInfo[];
  entitlements: ViewerEntitlements;
  subscription: SubscriptionSummary | null;
  paymentMethod: PaymentMethodSummary | null;
  invoices: InvoiceItem[];
  recurringConfigured: boolean;
  graceDays: number;
};

export const PLAN_BADGE_LABEL: Record<PlanCode, string> = {
  basic: "Basic",
  pro: "Pro",
  plus: "Plus",
};

export const ENTITLEMENT_LABELS: Record<string, string> = {
  video_max_seconds: "Video length (seconds)",
  video_max_mb: "Video upload size (MB)",
  attachment_max_mb: "Attachment size (MB)",
  signal_bundle_mb: "Signal supporting bundle (MB)",
  media_quality: "Media quality",
  rooms_limit: "Rooms per chat/group",
  guilds_limit: "Guilds you lead",
  app_listings_limit: "App listings",
  analytics_level: "Analytics level",
  ad_free: "Ad-free",
  local_ai: "Local AI",
  edit_history: "Edit posts with history",
  scheduled_posts: "Scheduled posts",
  advanced_search: "Advanced search",
  chat_organization: "Chat organisation",
  signal_bundle_types: "Research, Demo & Documents bundles",
  post_analytics: "Post & Signal analytics",
  shelf_collections: "Shelf collections & reading lists",
  bookmark_folders: "Bookmark folders",
  profile_themes: "Profile themes",
  banner_customization: "Banner customisation",
  guild_customization: "Advanced Guild tools",
  private_paid_guilds: "Private & paid Guilds",
  subscriber_posts: "Subscriber-only posts",
  multiple_app_listings: "Multiple app listings",
  long_form_posts: "Long-form posts",
  premium_badge: "Premium profile badge",
  early_access: "Early access",
  priority_support: "Priority support",
  pinned_archived_rooms: "Pinned & archived Rooms",
  app_listing_analytics: "App listing analytics",
  audience_analytics_export: "Advanced analytics export",
};
