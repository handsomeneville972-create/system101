import { INTERESTS } from "@/lib/domain";

/** Shared app-directory vocabulary. Safe to import from client and server. */

export const PRICING_VALUES = ["free", "freemium", "paid", "contact"] as const;
export type PricingValue = (typeof PRICING_VALUES)[number];

export const PRICING_OPTIONS: { value: PricingValue; label: string; hint: string }[] = [
  { value: "free", label: "Free", hint: "No cost to use." },
  { value: "freemium", label: "Freemium", hint: "Free tier with paid upgrades." },
  { value: "paid", label: "Paid", hint: "Requires payment to use." },
  { value: "contact", label: "Contact", hint: "Pricing available on request." },
];

export const PLATFORM_VALUES = [
  "web",
  "macos",
  "windows",
  "linux",
  "ios",
  "android",
  "cli",
  "self-hosted",
] as const;
export type PlatformValue = (typeof PLATFORM_VALUES)[number];

export const PLATFORM_OPTIONS: { value: PlatformValue; label: string }[] = [
  { value: "web", label: "Web" },
  { value: "macos", label: "macOS" },
  { value: "windows", label: "Windows" },
  { value: "linux", label: "Linux" },
  { value: "ios", label: "iOS" },
  { value: "android", label: "Android" },
  { value: "cli", label: "CLI" },
  { value: "self-hosted", label: "Self-hosted" },
];

export const LICENSE_SUGGESTIONS = [
  "MIT",
  "Apache-2.0",
  "GPL-3.0",
  "AGPL-3.0",
  "BSD-3-Clause",
  "MPL-2.0",
  "Unlicense",
  "Proprietary",
] as const;

const OSI_LICENSES = new Set(
  LICENSE_SUGGESTIONS.filter((license) => license !== "Proprietary").map((license) =>
    license.toLowerCase()
  )
);

/** Only claim "open source" for licences that actually are OSI-approved. */
export function isOsiLicense(license: string | null | undefined): boolean {
  if (!license) return false;
  return OSI_LICENSES.has(license.trim().toLowerCase().replace(/\s+/g, "-"));
}

export const APP_LIMITS = {
  titleMin: 3,
  titleMax: 60,
  taglineMin: 10,
  taglineMax: 90,
  descriptionMin: 120,
  descriptionMax: 2400,
  builtForMax: 140,
  developerBioMax: 600,
  keyFeaturesMin: 3,
  keyFeaturesMax: 5,
  keyFeatureLength: 80,
  tagsMax: 5,
  tagLength: 24,
  alternativesMax: 3,
  alternativeLength: 40,
  screenshotsMin: 1,
  screenshotsMax: 3,
  slugMax: 80,
} as const;

export const UPLOAD_LIMITS = {
  iconBytes: 2 * 1024 * 1024,
  screenshotBytes: 5 * 1024 * 1024,
  iconMinPx: 256,
  screenshotMinWidth: 1200,
} as const;

export function pricingLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return PRICING_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function appPricingLabel(
  pricing: string | null | undefined,
  pricingText: string | null | undefined,
): string | null {
  return pricingText?.trim() || pricingLabel(pricing);
}

export function platformLabel(value: string): string {
  return PLATFORM_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function categoryLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return INTERESTS.find((interest) => interest.slug === value)?.label ?? value;
}

/** Canonical listing URL. Falls back to the UUID for pre-slug rows. */
export { appPath } from "@/lib/urls";

export function formatCompactCount(value: number): string {
  if (value < 1000) return String(value);
  if (value < 10_000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  if (value < 1_000_000) return `${Math.round(value / 1000)}k`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

/** Fixed locale/zone so server and client render identical dates. */
export function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatMonthYear(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
