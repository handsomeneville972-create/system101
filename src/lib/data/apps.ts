import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabasePublic } from "@/lib/supabase-public";
import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { PUBLIC_FEED_CACHE, TAGS } from "@/lib/cache";
import { isOsiLicense } from "@/lib/app-fields";
import {
  githubCacheOf,
  githubRepoSlug,
  type GithubCache,
} from "@/lib/github";

export type AppStatus = "unpaid" | "live_under_review" | "approved";

export type AppListItem = {
  id: string;
  slug: string | null;
  title: string;
  tagline: string | null;
  description: string | null;
  subcategory: string | null;
  category: string | null;
  tags: string[] | null;
  pricing: string | null;
  pricing_text: string | null;
  platforms: string[] | null;
  license: string | null;
  alternative_to: string | null;
  alternatives: string[] | null;
  github_repo: string | null;
  discount_code: string | null;
  is_ai_native: boolean;
  is_self_hosted: boolean;
  is_coming_soon: boolean;
  verified: boolean;
  status: AppStatus;
  icon_url: string | null;
  created_at: string;
  updated_at: string;
  author: string | null;
  author_username: string | null;
  uploader_id: string | null;
  repo_stars: number | null;
  repo_forks: number | null;
  repo_open_issues: number | null;
  repo_license: string | null;
  repo_language: string | null;
  repo_pushed_at: string | null;
  repo_synced_at: string | null;
  github_cache: GithubCache | null;
  like_count: number;
  save_count: number;
  liked: boolean;
  saved: boolean;
  network: boolean;
  score: number;
};

export type AppDetail = AppListItem & {
  developer_bio: string | null;
  screenshot_urls: string[];
  repo_url: string | null;
  docs_url: string | null;
  website_url: string | null;
  contact_email: string | null;
  repo_forks: number | null;
  repo_open_issues: number | null;
  repo_license: string | null;
  repo_last_commit_at: string | null;
  built_for: string | null;
  key_features: string[] | null;
  paid_at: string | null;
  approved_at: string | null;
  removed_at: string | null;
  is_uploader: boolean;
};

export type MyAppRecord = AppListItem & {
  views: number;
  clicks: number;
  screenshot_urls: string[];
  paid_at: string | null;
  approved_at: string | null;
  removed_at: string | null;
  pricing_text: string | null;
  github_cache: GithubCache | null;
};

export type AppOwnerRecord = {
  id: string;
  slug: string | null;
  title: string;
  status: AppStatus;
  icon_path: string | null;
  screenshot_paths: string[];
  values: {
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
  icon_url: string | null;
  screenshot_urls: string[];
  github_cache: GithubCache | null;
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
  "id,slug,title,tagline,description,subcategory,category,tags,pricing,pricing_text,platforms,license,alternative_to,alternatives,github_repo,discount_code,is_ai_native,is_self_hosted,is_coming_soon,verified,status,icon_path,created_at,updated_at,uploader_id,repo_stars,repo_language,repo_pushed_at,repo_synced_at,repo_forks,repo_open_issues,repo_license,repo_last_commit_at,github_cache,paid_at,approved_at,removed_at,profiles!apps_uploader_id_fkey(display_name,username)";

const APP_DETAIL_FIELDS = `${APP_CARD_FIELDS},developer_bio,screenshot_paths,repo_url,docs_url,website_url,contact_email,key_features,built_for`;

export function computeAppScore(
  app: Pick<
    AppListItem,
    "like_count" | "save_count" | "network" | "verified" | "github_cache" | "created_at"
  >,
  connected = false,
): number {
  const gh = app.github_cache;
  const stars = gh?.stars ?? 0;
  const forks = gh?.forks ?? 0;
  const engagement = app.like_count * 3 + app.save_count * 4;
  const networkBoost = app.network || connected ? 8 : 0;
  const verifiedBoost = app.verified ? 5 : 0;
  const githubBoost = Math.log10(stars + 1) * 6 + Math.log10(forks + 1) * 2;
  const ageDays = Math.max(0, (Date.now() - Date.parse(app.created_at || "")) / 86_400_000);
  const recency = Number.isFinite(ageDays) ? Math.max(0, 6 - ageDays / 14) : 0;
  return Math.round((engagement + networkBoost + verifiedBoost + githubBoost + recency) * 10) / 10;
}

type InteractionMaps = {
  likeCounts: Map<string, number>;
  saveCounts: Map<string, number>;
  liked: Set<string>;
  saved: Set<string>;
  connected: Set<string>;
};

async function interactionsFor(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  viewerId: string | null,
  appIds: string[],
): Promise<InteractionMaps> {
  const likeCounts = new Map<string, number>();
  const saveCounts = new Map<string, number>();
  const liked = new Set<string>();
  const saved = new Set<string>();
  const connected = new Set<string>();
  if (appIds.length === 0) return { likeCounts, saveCounts, liked, saved, connected };

  const [likesRes, savesRes, connectionsRes] = await Promise.all([
    sb.from("app_likes").select("app_id,user_id").in("app_id", appIds),
    sb.from("app_saves").select("app_id,user_id").in("app_id", appIds),
    viewerId
      ? sb
          .from("connections")
          .select("a,b")
          .or(`a.eq.${viewerId},b.eq.${viewerId}`)
      : Promise.resolve({ data: [] as { a: string; b: string }[] }),
  ]);
  for (const row of (likesRes.data ?? []) as { app_id: string; user_id: string }[]) {
    likeCounts.set(row.app_id, (likeCounts.get(row.app_id) ?? 0) + 1);
    if (viewerId && row.user_id === viewerId) liked.add(row.app_id);
  }
  for (const row of (savesRes.data ?? []) as { app_id: string; user_id: string }[]) {
    saveCounts.set(row.app_id, (saveCounts.get(row.app_id) ?? 0) + 1);
    if (viewerId && row.user_id === viewerId) saved.add(row.app_id);
  }
  for (const row of (connectionsRes.data ?? []) as { a: string; b: string }[]) {
    if (!viewerId) continue;
    connected.add(row.a === viewerId ? row.b : row.a);
  }
  return { likeCounts, saveCounts, liked, saved, connected };
}

function baseFromRow(
  row: Record<string, unknown>,
  icons: Record<string, string>,
  interactions: InteractionMaps,
): AppListItem {
  const iconPath = (row.icon_path as string | null) ?? null;
  const profile = profileOf(row.profiles as ProfileJoin);
  const uploaderId = (row.uploader_id as string | null) ?? null;
  const network = !!uploaderId && interactions.connected.has(uploaderId);
  const gh = githubCacheOf(row.github_cache);
  const likeCount = interactions.likeCounts.get(row.id as string) ?? 0;
  const saveCount = interactions.saveCounts.get(row.id as string) ?? 0;
  const status = ((row.status as string) ?? "unpaid") as AppStatus;
  const base = {
    id: row.id as string,
    slug: (row.slug as string | null) ?? null,
    title: row.title as string,
    tagline: (row.tagline as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    subcategory: (row.subcategory as string | null) ?? null,
    category: (row.category as string | null) ?? null,
    tags: (row.tags as string[] | null) ?? null,
    pricing: (row.pricing as string | null) ?? null,
    pricing_text: (row.pricing_text as string | null) ?? null,
    platforms: (row.platforms as string[] | null) ?? null,
    license: (row.license as string | null) ?? null,
    alternative_to: (row.alternative_to as string | null) ?? null,
    alternatives: (row.alternatives as string[] | null) ?? null,
    github_repo:
      (row.github_repo as string | null) ??
      githubRepoSlug(row.repo_url as string | null) ??
      null,
    discount_code: (row.discount_code as string | null) ?? null,
    is_ai_native: Boolean(row.is_ai_native),
    is_self_hosted: Boolean(row.is_self_hosted),
    is_coming_soon: Boolean(row.is_coming_soon),
    verified: Boolean(row.verified),
    status,
    icon_url: iconPath ? icons[iconPath] ?? null : null,
    created_at: row.created_at as string,
    updated_at: (row.updated_at as string | null) ?? (row.created_at as string),
    author: profile.name,
    author_username: profile.username,
    uploader_id: uploaderId,
    repo_stars: (row.repo_stars as number | null) ?? gh?.stars ?? null,
    repo_forks: (row.repo_forks as number | null) ?? gh?.forks ?? null,
    repo_open_issues: (row.repo_open_issues as number | null) ?? gh?.openIssues ?? null,
    repo_license: (row.repo_license as string | null) ?? gh?.license ?? null,
    repo_language: (row.repo_language as string | null) ?? gh?.language ?? null,
    repo_pushed_at: (row.repo_pushed_at as string | null) ?? gh?.pushedAt ?? null,
    repo_synced_at: (row.repo_synced_at as string | null) ?? gh?.fetchedAt ?? null,
    github_cache: gh,
    like_count: likeCount,
    save_count: saveCount,
    liked: interactions.liked.has(row.id as string),
    saved: interactions.saved.has(row.id as string),
    network,
    score: 0,
  } satisfies AppListItem;
  base.score = computeAppScore(base);
  return base;
}

async function withIcons(
  rows: Record<string, unknown>[],
  interactions: InteractionMaps = {
    likeCounts: new Map(),
    saveCounts: new Map(),
    liked: new Set(),
    saved: new Set(),
    connected: new Set(),
  },
): Promise<AppListItem[]> {
  const icons = await signPaths(
    "app-icons",
    rows.map((r) => (r.icon_path as string | null) ?? "").filter(Boolean),
  );
  return rows.map((row) => baseFromRow(row, icons, interactions));
}

export async function listApps(limit = 120): Promise<AppListItem[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.apps);

  const sb = supabasePublic();
  const { data } = await sb
    .from("apps")
    .select(APP_CARD_FIELDS)
    .in("status", ["approved", "live_under_review"])
    .is("removed_at", null)
    .order("updated_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  return withIcons((data ?? []) as Record<string, unknown>[]);
}

/** Public catalog with real viewer-specific interaction state. */
export async function listAppsForViewer(limit = 200): Promise<AppListItem[]> {
  const [user, sb] = await Promise.all([getUser(), supabaseServer()]);
  const { data } = await sb
    .from("apps")
    .select(APP_CARD_FIELDS)
    .in("status", ["approved", "live_under_review"])
    .is("removed_at", null)
    .order("updated_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  const rows = (data ?? []) as Record<string, unknown>[];
  const interactions = await interactionsFor(
    sb,
    user?.id ?? null,
    rows.map((row) => row.id as string),
  );
  return withIcons(rows, interactions);
}

export async function appsByUploader(
  uploaderId: string,
  limit = 6,
): Promise<AppListItem[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.apps);

  const sb = supabasePublic();
  const { data } = await sb
    .from("apps")
    .select(APP_CARD_FIELDS)
    .eq("uploader_id", uploaderId)
    .in("status", ["approved", "live_under_review"])
    .is("removed_at", null)
    .order("updated_at", { ascending: false })
    .limit(limit);

  return withIcons((data ?? []) as Record<string, unknown>[]);
}

/** Owner dashboard: every non-removed listing with real stats. */
export async function listMyApps(): Promise<MyAppRecord[]> {
  const user = await getUser();
  if (!user) return [];
  const sb = await supabaseServer();
  const { data } = await sb
    .from("apps")
    .select(APP_DETAIL_FIELDS)
    .eq("uploader_id", user.id)
    .is("removed_at", null)
    .order("updated_at", { ascending: false });
  const rows = (data ?? []) as Record<string, unknown>[];
  const ids = rows.map((row) => row.id as string);
  const interactions = await interactionsFor(sb, user.id, ids);
  const icons = await signPaths(
    "app-icons",
    rows.map((r) => (r.icon_path as string | null) ?? "").filter(Boolean),
  );
  const shotPaths = rows.flatMap((r) => ((r.screenshot_paths as string[] | null) ?? []));
  const shots = await signPaths("app-screenshots", shotPaths);
  const counts = new Map<string, { views: number; clicks: number }>();
  if (ids.length > 0) {
    const { data: events } = await sb
      .from("app_events")
      .select("app_id,kind")
      .in("app_id", ids)
      .eq("is_bot", false);
    for (const event of (events ?? []) as { app_id: string; kind: string }[]) {
      const current = counts.get(event.app_id) ?? { views: 0, clicks: 0 };
      if (event.kind === "view") current.views += 1;
      if (event.kind === "click") current.clicks += 1;
      counts.set(event.app_id, current);
    }
  }
  return rows.map((row) => {
    const base = baseFromRow(row, icons, interactions);
    const count = counts.get(base.id) ?? { views: 0, clicks: 0 };
    const rowShots = ((row.screenshot_paths as string[] | null) ?? [])
      .map((path) => shots[path])
      .filter((url): url is string => !!url);
    return {
      ...base,
      views: count.views,
      clicks: count.clicks,
      screenshot_urls: rowShots,
      paid_at: (row.paid_at as string | null) ?? null,
      approved_at: (row.approved_at as string | null) ?? null,
      removed_at: (row.removed_at as string | null) ?? null,
    };
  });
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

export const appDetail = cache(async (slugOrId: string): Promise<AppDetail | null> => {
  const row = await rowBySlugOrId(slugOrId);
  if (!row) return null;
  const user = await getUser();
  const isUploader = !!user && row.uploader_id === user.id;
  const iconPath = (row.icon_path as string | null) ?? null;
  const screenshotPaths = ((row.screenshot_paths as string[] | null) ?? []) as string[];
  const [icons, screenshots] = await Promise.all([
    signPaths("app-icons", iconPath ? [iconPath] : []),
    signPaths("app-screenshots", screenshotPaths),
  ]);
  const profile = profileOf(row.profiles as ProfileJoin);
  const sb = await supabaseServer();
  const interactions = await interactionsFor(sb, user?.id ?? null, [row.id as string]);
  const base = baseFromRow(row, icons, interactions);

  return {
    ...base,
    author: profile.name,
    author_username: profile.username,
    uploader_id: (row.uploader_id as string | null) ?? null,
    developer_bio: (row.developer_bio as string | null) ?? null,
    screenshot_urls: screenshotPaths.map((p) => screenshots[p]).filter((u): u is string => !!u),
    repo_url: (row.repo_url as string | null) ?? null,
    docs_url: (row.docs_url as string | null) ?? null,
    website_url: (row.website_url as string | null) ?? null,
    contact_email: (row.contact_email as string | null) ?? null,
    repo_forks: (row.repo_forks as number | null) ?? base.github_cache?.forks ?? null,
    repo_open_issues: (row.repo_open_issues as number | null) ?? base.github_cache?.openIssues ?? null,
    repo_license: (row.repo_license as string | null) ?? base.github_cache?.license ?? null,
    repo_last_commit_at: (row.repo_last_commit_at as string | null) ?? base.github_cache?.lastCommitAt ?? null,
    built_for: (row.built_for as string | null) ?? null,
    key_features: (row.key_features as string[] | null) ?? null,
    paid_at: (row.paid_at as string | null) ?? null,
    approved_at: (row.approved_at as string | null) ?? null,
    removed_at: (row.removed_at as string | null) ?? null,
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
      "id,slug,title,status,icon_path,screenshot_paths,tagline,description,category,subcategory,tags,pricing,pricing_text,platforms,alternatives,alternative_to,license,website_url,repo_url,docs_url,github_repo,discount_code,is_ai_native,is_self_hosted,is_coming_soon,github_cache,uploader_id,removed_at",
    )
    .eq("id", id)
    .eq("uploader_id", user.id)
    .maybeSingle();
  if (!data) return null;
  const row = data as Record<string, unknown>;
  const iconPath = (row.icon_path as string | null) ?? null;
  const screenshotPaths = ((row.screenshot_paths as string[] | null) ?? []) as string[];
  const [icons, screenshots] = await Promise.all([
    signPaths("app-icons", iconPath ? [iconPath] : []),
    signPaths("app-screenshots", screenshotPaths),
  ]);
  const alternatives = (row.alternatives as string[] | null) ?? [];
  const legacyAlternative = (row.alternative_to as string | null) ?? null;
  return {
    id: row.id as string,
    slug: (row.slug as string | null) ?? null,
    title: row.title as string,
    status: ((row.status as string) ?? "unpaid") as AppStatus,
    icon_path: iconPath,
    screenshot_paths: screenshotPaths,
    icon_url: iconPath ? icons[iconPath] ?? null : null,
    screenshot_urls: screenshotPaths.map((p) => screenshots[p]).filter(Boolean),
    github_cache: githubCacheOf(row.github_cache),
    values: {
      title: row.title as string,
      tagline: (row.tagline as string | null) ?? "",
      description: (row.description as string | null) ?? "",
      category: (row.category as string | null) ?? "",
      subcategory: (row.subcategory as string | null) ?? "",
      tags: ((row.tags as string[] | null) ?? []).join(", "),
      pricing: (row.pricing as string | null) ?? "",
      pricingText: (row.pricing_text as string | null) ?? "",
      platforms: (row.platforms as string[] | null) ?? [],
      alternatives: (alternatives.length ? alternatives : legacyAlternative ? [legacyAlternative] : []).join(", "),
      license: (row.license as string | null) ?? "",
      websiteUrl: (row.website_url as string | null) ?? "",
      githubRepo: (row.github_repo as string | null) ?? (row.repo_url as string | null) ?? "",
      discountCode: (row.discount_code as string | null) ?? "",
      isAiNative: Boolean(row.is_ai_native),
      isSelfHosted: Boolean(row.is_self_hosted),
      isComingSoon: Boolean(row.is_coming_soon),
    },
  };
});

export async function relatedApps(
  category: string | null,
  excludeId: string,
  limit = 3,
): Promise<AppListItem[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.apps);

  const sb = supabasePublic();
  let query = sb
    .from("apps")
    .select(APP_CARD_FIELDS)
    .in("status", ["approved", "live_under_review"])
    .is("removed_at", null)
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
    .in("status", ["approved", "live_under_review"])
    .is("removed_at", null)
    .order("updated_at", { ascending: false })
    .limit(5000);
  return (data ?? []).map((row) => ({
    id: row.id as string,
    slug: (row.slug as string | null) ?? null,
    updated_at: (row.updated_at as string | null) ?? (row.created_at as string),
  }));
}

export function isOpenSourceApp(app: Pick<AppListItem, "license">): boolean {
  return isOsiLicense(app.license);
}
