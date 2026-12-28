export const SETTINGS_LOGO = "/messages/logo.jpg";

export type SettingsViewName =
  | "home"
  | "profile"
  | "findem"
  | "suggy"
  | "group"
  | "messages"
  | "notifications"
  | "ebooku"
  | "apps"
  | "bookmarks"
  | "settings"
  | "dashboard";

export type LegalKind = "terms" | "privacy" | "about" | "help" | "copyright";

export type SheetKind = LegalKind | "account" | "editProfile" | null;

export type SettingValue = string | number | boolean | string[];

export type Settings = Record<string, SettingValue>;

export type SettingsSectionName =
  | "Account"
  | "Payments"
  | "Payouts"
  | "Ads"
  | "Security"
  | "Appearance"
  | "Data & Legal";

export const SETTINGS_SECTIONS: {
  name: SettingsSectionName;
  keywords: string[];
}[] = [
  {
    name: "Account",
    keywords: [
      "profile",
      "avatar",
      "photo",
      "banner",
      "username",
      "handle",
      "name",
      "bio",
      "category",
      "gender",
      "email",
      "delete",
      "accounts",
      "switch",
    ],
  },
  {
    name: "Payments",
    keywords: [
      "cards",
      "card",
      "payment methods",
      "paystack",
      "receipt",
      "history",
      "billing",
      "purchases",
      "invoices",
    ],
  },
  {
    name: "Payouts",
    keywords: [
      "shelf",
      "seller",
      "bank",
      "earnings",
      "recipient",
      "withdraw",
      "payout",
      "books",
    ],
  },
  {
    name: "Ads",
    keywords: [
      "campaigns",
      "sponsored",
      "advertise",
      "placements",
      "prepaid",
      "pause",
      "resume",
      "extend",
    ],
  },
  {
    name: "Security",
    keywords: [
      "password",
      "reset",
      "sign out",
      "devices",
      "sessions",
      "account",
    ],
  },
  {
    name: "Appearance",
    keywords: [
      "text size",
      "reduce motion",
      "hover",
      "contrast",
      "accessibility",
      "display",
    ],
  },
  {
    name: "Data & Legal",
    keywords: [
      "download",
      "export",
      "data",
      "cache",
      "terms",
      "privacy",
      "copyright",
      "about",
      "help",
    ],
  },
];

export const PROFILE_CATEGORIES = [
  "Builder",
  "Creator",
  "Business and Startups",
  "Developer",
  "Designer",
  "Author",
  "Founder",
] as const;

export const DEFAULT_BLOCKED_ACCOUNTS: string[] = [];
export const DEFAULT_MUTED_ACCOUNTS: string[] = [];
export const DEFAULT_SESSIONS = ["This device"];

export function createDefaultSettings(): Settings {
  return {
    displayName: "",
    username: "",
    email: "",
    genderDisplay: "prefer_not_to_say",
    accountCategory: "Builder",
    category: "Builder",
    bio: "",
    developerName: "",
  };
}
