import { INTERESTS } from "@/lib/domain";
import {
  APP_LIMITS,
  PLATFORM_VALUES,
  PRICING_VALUES,
  type PlatformValue,
  type PricingValue,
} from "@/lib/app-fields";
import { parseGithubRepo } from "@/lib/github";

/** One validation source for the upload wizard, server actions and preview. */

export type AppFormValues = {
  title: string;
  tagline: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string;
  pricing: string;
  pricingText: string;
  platforms: string[];
  alternatives: string;
  license: string;
  websiteUrl: string;
  githubRepo: string;
  discountCode: string;
  isAiNative: boolean;
  isSelfHosted: boolean;
  isComingSoon: boolean;
};

export type AppFormData = {
  title: string;
  tagline: string;
  description: string;
  category: string;
  subcategory: string | null;
  tags: string[];
  pricing: PricingValue;
  pricingText: string;
  platforms: PlatformValue[];
  alternatives: string[];
  license: string | null;
  websiteUrl: string;
  githubRepo: string | null;
  discountCode: string | null;
  isAiNative: boolean;
  isSelfHosted: boolean;
  isComingSoon: boolean;
};

export const EMPTY_APP_FORM: AppFormValues = {
  title: "",
  tagline: "",
  description: "",
  category: "",
  subcategory: "",
  tags: "",
  pricing: "",
  pricingText: "",
  platforms: [],
  alternatives: "",
  license: "",
  websiteUrl: "",
  githubRepo: "",
  discountCode: "",
  isAiNative: false,
  isSelfHosted: false,
  isComingSoon: false,
};

export function cleanLine(value: string, max = 2400): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function cleanBlock(value: string, max = 2400): string {
  return value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max)
    .replace(/\s+$/, "");
}

export function splitTags(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.split(/[,\n]+/)) {
    const tag = cleanLine(part, APP_LIMITS.tagLength).replace(/^#/, "").trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length >= APP_LIMITS.tagsMax) break;
  }
  return tags;
}

export function splitAlternatives(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[,\n]+/)) {
    const name = cleanLine(part, APP_LIMITS.alternativeLength);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    result.push(name);
    if (result.length >= APP_LIMITS.alternativesMax) break;
  }
  return result;
}

export function slugifyTitle(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "app";
}

/** Public links are https-only. Credentials in a URL are always rejected. */
export function normalizeHttpUrl(
  raw: string,
  label = "URL",
): { url: string | null; error?: string } {
  const value = raw.trim();
  if (!value) return { url: null };
  if (value.length > 2048) return { url: null, error: `${label} is too long.` };

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { url: null, error: `${label} must be a full URL beginning with https://.` };
  }

  if (parsed.protocol !== "https:") {
    return { url: null, error: `${label} must use https://.` };
  }
  if (parsed.username || parsed.password) {
    return { url: null, error: `${label} cannot contain credentials.` };
  }
  return { url: parsed.toString() };
}

export function basicsErrors(values: AppFormValues): string[] {
  const errors: string[] = [];
  const title = cleanLine(values.title, APP_LIMITS.titleMax);
  const tagline = cleanLine(values.tagline, APP_LIMITS.taglineMax);
  const description = cleanBlock(values.description, APP_LIMITS.descriptionMax);

  if (title.length < APP_LIMITS.titleMin) {
    errors.push(`Name must be at least ${APP_LIMITS.titleMin} characters.`);
  }
  if (tagline.length < APP_LIMITS.taglineMin) {
    errors.push(`Tagline must be at least ${APP_LIMITS.taglineMin} characters.`);
  }
  if (description.length < APP_LIMITS.descriptionMin) {
    errors.push(`Description must be at least ${APP_LIMITS.descriptionMin} characters.`);
  }
  if (!INTERESTS.some((interest) => interest.slug === values.category)) {
    errors.push("Choose a category.");
  }
  if (splitTags(values.tags).length === 0) errors.push("Add at least one tag.");
  return errors;
}

export function detailsErrors(values: AppFormValues): string[] {
  const errors: string[] = [];
  const pricing = values.pricing as PricingValue;
  if (!PRICING_VALUES.includes(pricing)) errors.push("Choose a pricing model.");
  if (!cleanLine(values.pricingText, 60)) {
    errors.push("Pricing text is required as it should appear on the card.");
  }
  const platforms = Array.from(new Set(values.platforms));
  if (platforms.length === 0) errors.push("Choose at least one platform.");
  if (platforms.some((p) => !PLATFORM_VALUES.includes(p as PlatformValue))) {
    errors.push("One of the selected platforms is not supported.");
  }
  const website = normalizeHttpUrl(values.websiteUrl, "Website");
  if (website.error) errors.push(website.error);
  if (!website.url) errors.push("Website URL is required.");
  if (values.githubRepo.trim()) {
    const repo = normalizeHttpUrl(values.githubRepo, "GitHub repository");
    if (repo.error) errors.push(repo.error);
    else if (!parseGithubRepo(repo.url)) {
      errors.push("GitHub repository must be a github.com/owner/repo URL.");
    }
  }
  const license = cleanLine(values.license, 40);
  if (!license) errors.push("Choose a license.");
  if (license.length > 40) errors.push("License is too long.");
  if (splitAlternatives(values.alternatives).length > APP_LIMITS.alternativesMax) {
    errors.push(`Up to ${APP_LIMITS.alternativesMax} alternatives.`);
  }
  const discount = cleanLine(values.discountCode, 40);
  if (discount.length > 40) errors.push("Discount code is too long.");
  return errors;
}

export function validateAppValues(
  values: AppFormValues,
): { errors: string[]; data?: AppFormData } {
  const errors = [...basicsErrors(values), ...detailsErrors(values)];
  const pricing = values.pricing as PricingValue;
  if (!PRICING_VALUES.includes(pricing)) {
    return { errors: errors.length ? errors : ["Choose a pricing model."] };
  }
  if (errors.length > 0) return { errors };

  const website = normalizeHttpUrl(values.websiteUrl, "Website");
  const repo = normalizeHttpUrl(values.githubRepo, "GitHub repository");

  return {
    errors: [],
    data: {
      title: cleanLine(values.title, APP_LIMITS.titleMax),
      tagline: cleanLine(values.tagline, APP_LIMITS.taglineMax),
      description: cleanBlock(values.description, APP_LIMITS.descriptionMax),
      category: values.category,
      subcategory: cleanLine(values.subcategory, 60) || null,
      tags: splitTags(values.tags),
      pricing,
      pricingText: cleanLine(values.pricingText, 60),
      platforms: Array.from(new Set(values.platforms)) as PlatformValue[],
      alternatives: splitAlternatives(values.alternatives),
      license: cleanLine(values.license, 40) || null,
      websiteUrl: website.url ?? "",
      githubRepo: repo.url ? parseGithubRepo(repo.url) ? `${parseGithubRepo(repo.url)!.owner}/${parseGithubRepo(repo.url)!.repo}` : null : null,
      discountCode: cleanLine(values.discountCode, 40) || null,
      isAiNative: values.isAiNative,
      isSelfHosted: values.isSelfHosted,
      isComingSoon: values.isComingSoon,
    },
  };
}

export function readAppForm(formData: FormData): AppFormValues {
  return {
    title: String(formData.get("title") ?? ""),
    tagline: String(formData.get("tagline") ?? ""),
    description: String(formData.get("description") ?? ""),
    category: String(formData.get("category") ?? ""),
    subcategory: String(formData.get("subcategory") ?? ""),
    tags: String(formData.get("tags") ?? ""),
    pricing: String(formData.get("pricing") ?? ""),
    pricingText: String(formData.get("pricing_text") ?? ""),
    platforms: formData.getAll("platforms").map((value) => String(value)),
    alternatives: String(formData.get("alternatives") ?? ""),
    license: String(formData.get("license") ?? ""),
    websiteUrl: String(formData.get("website_url") ?? ""),
    githubRepo: String(formData.get("github_repo") ?? ""),
    discountCode: String(formData.get("discount_code") ?? ""),
    isAiNative: formData.get("is_ai_native") === "on",
    isSelfHosted: formData.get("is_self_hosted") === "on",
    isComingSoon: formData.get("is_coming_soon") === "on",
  };
}

/** Fill a FormData payload from wizard state without losing repeated platforms. */
export function appendAppForm(formData: FormData, values: AppFormValues) {
  formData.set("title", values.title);
  formData.set("tagline", values.tagline);
  formData.set("description", values.description);
  formData.set("category", values.category);
  formData.set("subcategory", values.subcategory);
  formData.set("tags", values.tags);
  formData.set("pricing", values.pricing);
  formData.set("pricing_text", values.pricingText);
  formData.delete("platforms");
  for (const platform of values.platforms) formData.append("platforms", platform);
  formData.set("alternatives", values.alternatives);
  formData.set("license", values.license);
  formData.set("website_url", values.websiteUrl);
  formData.set("github_repo", values.githubRepo);
  formData.set("discount_code", values.discountCode);
  if (values.isAiNative) formData.set("is_ai_native", "on");
  if (values.isSelfHosted) formData.set("is_self_hosted", "on");
  if (values.isComingSoon) formData.set("is_coming_soon", "on");
}
