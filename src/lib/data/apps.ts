import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabasePublic } from "@/lib/supabase-public";
import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { PUBLIC_FEED_CACHE, TAGS } from "@/lib/cache";

export type AppListItem = {
  id: string;
  slug: string | null;
  title: string;
  tagline: string | null;
  description: string | null;
  category: string | null;
  tags: string[] | null;
  pricing: string | null;
  platforms: string[] | null;
  icon_url: string | null;
  created_at: string;
  updated_at: string;
  author: string | null;
  author_username: string | null;
  uploader_id: string | null;
  repo_stars: number | null;
  repo_language: string | null;
  repo_pushed_at: string | null;
};

export type AppDetail = AppListItem & {
  developer_bio: string | null;
  screenshot_urls: string[];
  repo_url: string | null;
  docs_url: string | null;
  license: string | null;
  alternative_to: string | null;
  alternatives: string[] | null;
  key_features: string[] | null;
  built_for: string | null;
  website_url: string | null;
  contact_email: string | null;
  status: string | null;
  repo_synced_at: string | null;
  is_uploader: boolean;
};

export type AppOwnerRecord = {
  id: string;
  slug: string | null;
  title: string;
  status: string;
  icon_path: string | null;
  screenshot_paths: string[];
  values: {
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
  icon_url: string | null;
  screenshot_urls: string[];
};

type ProfileJoin =
  | { display_name: string | null; username: string | null }
  | { display_name: string | null; username: string | null }[]
  | null;

function profileOf(p: ProfileJoin): { name: string | null; username: string | null } {
  const v = Array.isArray(p) ? p[0] : p;
  return { name: v?.display_name ?? null, username: v?.username ?? null };
}

export async function signPaths(bucket: string, paths: string[]): Promise<Record<string, string>> {
  const uniq = Array.from(new Set(paths.filter((p): p is string => !!p)));
  if (uniq.length === 0) return {};
  const admin = supabaseAdmin();
  const { data } = await admin.storage.from(bucket).createSignedUrls(uniq, 3600);
  const map: Record<string, string> = {};
  (data ?? []).forEach((d) => {
    if (d.signedUrl && d.path) map[d.path] = d.signedUrl;
  });
  return map;
}

const APP_CARD_FIELDS =
  "id,slug,title,tagline,description,category,tags,pricing,platforms,icon_path,created_at,updated_at,uploader_id,repo_stars,repo_language,repo_pushed_at,profiles(display_name,username)";

const APP_DETAIL_FIELDS =
  `${APP_CARD_FIELDS},developer_bio,screenshot_paths,repo_url,docs_url,license,alternative_to,alternatives,key_features,built_for,website_url,contact_email,status,repo_synced_at`;

async function withIcons(rows: Record<string, unknown>[]): Promise<AppListItem[]> {
  const icons = await signPaths(
    "app-icons",
    rows.map((r) => (r.icon_path as string | null) ?? "").filter(Boolean)
  );

  return rows.map((r) => {
    const iconPath = (r.icon_path as string | null) ?? null;
    const profile = profileOf(r.profiles as ProfileJoin);
    return {
      id: r.id as string,
      slug: (r.slug as string | null) ?? null,
      title: r.title as string,
      tagline: (r.tagline as string | null) ?? null,
      description: (r.description as string | null) ?? null,
      category: (r.category as string | null) ?? null,
      tags: (r.tags as string[] | null) ?? null,
      pricing: (r.pricing as string | null) ?? null,
      platforms: (r.platforms as string[] | null) ?? null,
      icon_url: iconPath ? icons[iconPath] ?? null : null,
      created_at: r.created_at as string,
      updated_at: (r.updated_at as string | null) ?? (r.created_at as string),
      author: profile.name,
      author_username: profile.username,
      uploader_id: (r.uploader_id as string | null) ?? null,
      repo_stars: (r.repo_stars as number | null) ?? null,
      repo_language: (r.repo_language as string | null) ?? null,
      repo_pushed_at: (r.repo_pushed_at as string | null) ?? null,
    };
  });
}

export async function listApps(limit = 120): Promise<AppListItem[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.apps);

  const sb = supabasePublic();
  const { data } = await sb
    .from("apps")
    .select(APP_CARD_FIELDS)
    .eq("status", "published")
    .order("updated_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  return withIcons((data ?? []) as Record<string, unknown>[]);
}

export async function appsByUploader(
  uploaderId: string,
  limit = 6
): Promise<AppListItem[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.apps);

  const sb = supabasePublic();
  const { data } = await sb
    .from("apps")
    .select(APP_CARD_FIELDS)
    .eq("uploader_id", uploaderId)
    .eq("status", "published")
    .order("updated_at", { ascending: false })
    .limit(limit);

  return withIcons((data ?? []) as Record<string, unknown>[]);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rowBySlugOrId(value: string): Promise<Record<string, unknown> | null> {
  const sb = await supabaseServer();

  const { data: bySlug } = await sb
    .from("apps")
    .select(APP_DETAIL_FIELDS)
    .eq("slug", value)
    .maybeSingle();
  if (bySlug) return bySlug as Record<string, unknown>;

  if (!UUID_RE.test(value)) return null;
  const { data: byId } = await sb
    .from("apps")
    .select(APP_DETAIL_FIELDS)
    .eq("id", value)
    .maybeSingle();
  return (byId as Record<string, unknown> | null) ?? null;
}

/**
 * Resolve a public listing by slug, with a UUID fallback for old links.
 * Uses the request-scoped server client so RLS keeps drafts owner-only.
 */
export const appDetail = cache(async (slugOrId: string): Promise<AppDetail | null> => {
  const row = await rowBySlugOrId(slugOrId);
  if (!row) return null;

  const user = await getUser();
  const isUploader = !!user && row.uploader_id === user.id;

  const iconPath = (row.icon_path as string | null) ?? null;
  const screenshotPaths = ((row.screenshot_paths as string[] | null) ?? []) as string[];
  const icons = await signPaths("app-icons", iconPath ? [iconPath] : []);
  const screenshots = await signPaths("app-screenshots", screenshotPaths);
  const profile = profileOf(row.profiles as ProfileJoin);

  return {
    id: row.id as string,
    slug: (row.slug as string | null) ?? null,
    title: row.title as string,
    tagline: (row.tagline as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    category: (row.category as string | null) ?? null,
    tags: (row.tags as string[] | null) ?? null,
    pricing: (row.pricing as string | null) ?? null,
    platforms: (row.platforms as string[] | null) ?? null,
    icon_url: iconPath ? icons[iconPath] ?? null : null,
    screenshot_urls: screenshotPaths
      .map((p) => screenshots[p])
      .filter((u): u is string => !!u),
    created_at: row.created_at as string,
    updated_at: (row.updated_at as string | null) ?? (row.created_at as string),
    author: profile.name,
    author_username: profile.username,
    uploader_id: (row.uploader_id as string | null) ?? null,
    developer_bio: (row.developer_bio as string | null) ?? null,
    repo_url: (row.repo_url as string | null) ?? null,
    docs_url: (row.docs_url as string | null) ?? null,
    license: (row.license as string | null) ?? null,
    alternative_to: (row.alternative_to as string | null) ?? null,
    alternatives: (row.alternatives as string[] | null) ?? null,
    key_features: (row.key_features as string[] | null) ?? null,
    built_for: (row.built_for as string | null) ?? null,
    website_url: (row.website_url as string | null) ?? null,
    contact_email: (row.contact_email as string | null) ?? null,
    status: (row.status as string | null) ?? null,
    repo_stars: (row.repo_stars as number | null) ?? null,
    repo_language: (row.repo_language as string | null) ?? null,
    repo_pushed_at: (row.repo_pushed_at as string | null) ?? null,
    repo_synced_at: (row.repo_synced_at as string | null) ?? null,
    is_uploader: isUploader,
  };
});

/** Owner-only raw record used by the edit wizard. */
export const appForOwner = cache(async (id: string): Promise<AppOwnerRecord | null> => {
  const user = await getUser();
  if (!user) return null;

  const sb = await supabaseServer();
  const { data } = await sb
    .from("apps")
    .select(
      "id,slug,title,status,icon_path,screenshot_paths,tagline,description,developer_bio,category,tags,pricing,platforms,key_features,built_for,alternatives,alternative_to,license,website_url,repo_url,docs_url,contact_email,uploader_id"
    )
    .eq("id", id)
    .eq("uploader_id", user.id)
    .maybeSingle();

  if (!data) return null;
  const row = data as Record<string, unknown>;
  const iconPath = (row.icon_path as string | null) ?? null;
  const screenshotPaths = ((row.screenshot_paths as string[] | null) ?? []) as string[];
  const icons = await signPaths("app-icons", iconPath ? [iconPath] : []);
  const screenshots = await signPaths("app-screenshots", screenshotPaths);
  const alternatives = (row.alternatives as string[] | null) ?? [];
  const legacyAlternative = (row.alternative_to as string | null) ?? null;

  return {
    id: row.id as string,
    slug: (row.slug as string | null) ?? null,
    title: row.title as string,
    status: row.status as string,
    icon_path: iconPath,
    screenshot_paths: screenshotPaths,
    icon_url: iconPath ? icons[iconPath] ?? null : null,
    screenshot_urls: screenshotPaths.map((p) => screenshots[p]).filter(Boolean),
    values: {
      title: row.title as string,
      tagline: (row.tagline as string | null) ?? "",
      description: (row.description as string | null) ?? "",
      developerBio: (row.developer_bio as string | null) ?? "",
      category: (row.category as string | null) ?? "",
      tags: ((row.tags as string[] | null) ?? []).join(", "),
      pricing: (row.pricing as string | null) ?? "",
      platforms: (row.platforms as string[] | null) ?? [],
      keyFeatures: ((row.key_features as string[] | null) ?? []).join("\n"),
      builtFor: (row.built_for as string | null) ?? "",
      alternatives: (alternatives.length ? alternatives : legacyAlternative ? [legacyAlternative] : []).join(", "),
      license: (row.license as string | null) ?? "",
      websiteUrl: (row.website_url as string | null) ?? "",
      repoUrl: (row.repo_url as string | null) ?? "",
      docsUrl: (row.docs_url as string | null) ?? "",
      contactEmail: (row.contact_email as string | null) ?? "",
    },
  };
});

export async function relatedApps(
  category: string | null,
  excludeId: string,
  limit = 3
): Promise<AppListItem[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.apps);

  const sb = supabasePublic();
  let query = sb
    .from("apps")
    .select(APP_CARD_FIELDS)
    .eq("status", "published")
    .neq("id", excludeId)
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (category) query = query.eq("category", category);

  const { data } = await query;
  return withIcons((data ?? []) as Record<string, unknown>[]);
}

export async function appsForSitemap(): Promise<
  { slug: string | null; id: string; updated_at: string }[]
> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.apps);

  const sb = supabasePublic();
  const { data } = await sb
    .from("apps")
    .select("id,slug,updated_at,created_at")
    .eq("status", "published")
    .order("updated_at", { ascending: false })
    .limit(5000);

  return (data ?? []).map((row) => ({
    id: row.id as string,
    slug: (row.slug as string | null) ?? null,
    updated_at: (row.updated_at as string | null) ?? (row.created_at as string),
  }));
}
