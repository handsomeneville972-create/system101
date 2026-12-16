import { INTERESTS } from "@/lib/domain";
import {
  APP_LIMITS,
  PLATFORM_VALUES,
  PRICING_VALUES,
  type PlatformValue,
  type PricingValue,
} from "@/lib/app-fields";

/** One validation source for the upload wizard, server actions and preview. */

export type AppFormValues = {
  title: string;
  tagline: string;
  description: string;
  developerBio: string;
  category: string;
  tags: string;
  pricing: string;
  platforms: string[];
  keyFeatures: string;
  builtFor: string;
  alternatives: string;
  license: string;
  websiteUrl: string;
  repoUrl: string;
  docsUrl: string;
  contactEmail: string;
};

export type AppFormData = {
  title: string;
  tagline: string;
  description: string;
  developerBio: string | null;
  category: string;
  tags: string[];
  pricing: PricingValue;
  platforms: PlatformValue[];
  keyFeatures: string[];
  builtFor: string | null;
  alternatives: string[];
  license: string | null;
  websiteUrl: string | null;
  repoUrl: string | null;
  docsUrl: string | null;
  contactEmail: string | null;
};

export const EMPTY_APP_FORM: AppFormValues = {
  title: "",
  tagline: "",
  description: "",
  developerBio: "",
  category: "",
  tags: "",
  pricing: "",
  platforms: [],
  keyFeatures: "",
  builtFor: "",
  alternatives: "",
  license: "",
  websiteUrl: "",
  repoUrl: "",
  docsUrl: "",
  contactEmail: "",
};

export function cleanLine(value: string, max = 2400): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

/** Long copy: keep paragraph breaks, normalise everything else. */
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

export function splitFeatures(raw: string): string[] {
  return raw
    .split(/\n+/)
    .map((line) => cleanLine(line, APP_LIMITS.keyFeatureLength))
    .filter(Boolean)
    .slice(0, APP_LIMITS.keyFeaturesMax);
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
  label = "URL"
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

function emailError(value: string): string | null {
  if (!value) return null;
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "Contact email is not valid.";
  }
  return null;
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
  if (splitTags(values.tags).length === 0) {
    errors.push("Add at least one tag.");
  }
  return errors;
}

export function showcaseErrors(values: AppFormValues): string[] {
  const errors: string[] = [];
  const features = splitFeatures(values.keyFeatures);
  if (features.length < APP_LIMITS.keyFeaturesMin) {
    errors.push(`Add ${APP_LIMITS.keyFeaturesMin}–${APP_LIMITS.keyFeaturesMax} key features, one per line.`);
  }
  const builtFor = cleanLine(values.builtFor, APP_LIMITS.builtForMax);
  if (values.builtFor.trim() && builtFor.length < 3) {
    errors.push("Say who the app is built for in a few words.");
  }
  return errors;
}

export function detailsErrors(values: AppFormValues): string[] {
  const errors: string[] = [];
  const pricing = values.pricing as PricingValue;
  if (!PRICING_VALUES.includes(pricing)) errors.push("Choose a pricing model.");

  const platforms = Array.from(new Set(values.platforms));
  if (platforms.length === 0) errors.push("Choose at least one platform.");
  if (platforms.some((p) => !PLATFORM_VALUES.includes(p as PlatformValue))) {
    errors.push("One of the selected platforms is not supported.");
  }

  const website = normalizeHttpUrl(values.websiteUrl, "Website");
  const repo = normalizeHttpUrl(values.repoUrl, "Repository");
  const docs = normalizeHttpUrl(values.docsUrl, "Documentation");
  if (website.error) errors.push(website.error);
  if (repo.error) errors.push(repo.error);
  if (docs.error) errors.push(docs.error);
  if (!website.url && !repo.url) {
    errors.push("Add a website or a repository link.");
  }
  const emailIssue = emailError(values.contactEmail);
  if (emailIssue) errors.push(emailIssue);
  if (values.license.trim().length > 40) errors.push("License is too long.");
  return errors;
}

export function validateAppValues(
  values: AppFormValues
): { errors: string[]; data?: AppFormData } {
  const errors = [
    ...basicsErrors(values),
    ...showcaseErrors(values),
    ...detailsErrors(values),
  ];

  const website = normalizeHttpUrl(values.websiteUrl, "Website");
  const repo = normalizeHttpUrl(values.repoUrl, "Repository");
  const docs = normalizeHttpUrl(values.docsUrl, "Documentation");

  const pricing = values.pricing as PricingValue;
  if (!PRICING_VALUES.includes(pricing)) {
    return { errors: errors.length ? errors : ["Choose a pricing model."] };
  }
  if (errors.length > 0) return { errors };

  return {
    errors: [],
    data: {
      title: cleanLine(values.title, APP_LIMITS.titleMax),
      tagline: cleanLine(values.tagline, APP_LIMITS.taglineMax),
      description: cleanBlock(values.description, APP_LIMITS.descriptionMax),
      developerBio: cleanBlock(values.developerBio, APP_LIMITS.developerBioMax) || null,
      category: values.category,
      tags: splitTags(values.tags),
      pricing,
      platforms: Array.from(new Set(values.platforms)) as PlatformValue[],
      keyFeatures: splitFeatures(values.keyFeatures),
      builtFor: cleanLine(values.builtFor, APP_LIMITS.builtForMax) || null,
      alternatives: splitAlternatives(values.alternatives),
      license: cleanLine(values.license, 40) || null,
      websiteUrl: website.url,
      repoUrl: repo.url,
      docsUrl: docs.url,
      contactEmail: cleanLine(values.contactEmail, 254) || null,
    },
  };
}

export function readAppForm(formData: FormData): AppFormValues {
  return {
    title: String(formData.get("title") ?? ""),
    tagline: String(formData.get("tagline") ?? ""),
    description: String(formData.get("description") ?? ""),
    developerBio: String(formData.get("developer_bio") ?? ""),
    category: String(formData.get("category") ?? ""),
    tags: String(formData.get("tags") ?? ""),
    pricing: String(formData.get("pricing") ?? ""),
    platforms: formData.getAll("platforms").map((value) => String(value)),
    keyFeatures: String(formData.get("key_features") ?? ""),
    builtFor: String(formData.get("built_for") ?? ""),
    alternatives: String(formData.get("alternatives") ?? ""),
    license: String(formData.get("license") ?? ""),
    websiteUrl: String(formData.get("website_url") ?? ""),
    repoUrl: String(formData.get("repo_url") ?? ""),
    docsUrl: String(formData.get("docs_url") ?? ""),
    contactEmail: String(formData.get("contact_email") ?? ""),
  };
}

/** Fill a FormData payload from wizard state without losing repeated platforms. */
export function appendAppForm(formData: FormData, values: AppFormValues) {
  formData.set("title", values.title);
  formData.set("tagline", values.tagline);
  formData.set("description", values.description);
  formData.set("developer_bio", values.developerBio);
  formData.set("category", values.category);
  formData.set("tags", values.tags);
  formData.set("pricing", values.pricing);
  formData.delete("platforms");
  for (const platform of values.platforms) {
    formData.append("platforms", platform);
  }
  formData.set("key_features", values.keyFeatures);
  formData.set("built_for", values.builtFor);
  formData.set("alternatives", values.alternatives);
  formData.set("license", values.license);
  formData.set("website_url", values.websiteUrl);
  formData.set("repo_url", values.repoUrl);
  formData.set("docs_url", values.docsUrl);
  formData.set("contact_email", values.contactEmail);
}
