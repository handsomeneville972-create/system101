"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { TAGS } from "@/lib/cache";
import { isAdmin } from "@/lib/admin";
import { actionRateLimit } from "@/lib/action-limit";
import {
  fetchGithubStats,
  githubCacheFromStats,
  githubCacheOf,
  githubRepoSlug,
} from "@/lib/github";
import { APP_LIMITS, UPLOAD_LIMITS } from "@/lib/app-fields";
import { appListingsLimit, getViewerEntitlements } from "@/lib/entitlements";
import {
  readAppForm,
  slugifyTitle,
  validateAppValues,
  type AppFormData,
} from "@/lib/app-validation";

export type FormState = { error?: string; ok?: boolean };
export type UploadTarget = { path: string; token: string };

const IMAGE_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function extOf(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function isUniqueViolation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "23505" || /duplicate key|unique/i.test(error.message ?? "");
}

async function objectMeta(bucket: string, path: string) {
  const parts = path.split("/");
  const name = parts.pop();
  const folder = parts.join("/");
  if (!name) return null;
  const admin = supabaseAdmin();
  const { data } = await admin.storage.from(bucket).list(folder, { search: name, limit: 100 });
  return (data ?? []).find((file) => file.name === name) ?? null;
}

async function removeObjects(bucket: string, paths: string[]) {
  const uniq = Array.from(new Set(paths.filter(Boolean)));
  if (uniq.length === 0) return;
  await supabaseAdmin().storage.from(bucket).remove(uniq);
}

async function availableSlug(title: string): Promise<string> {
  const sb = await supabaseServer();
  const base = slugifyTitle(title);
  for (let suffix = 1; suffix <= 40; suffix++) {
    const candidate = suffix === 1 ? base : `${base}-${suffix}`;
    const { data } = await sb.from("apps").select("id").eq("slug", candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-${randomUUID().slice(0, 6)}`;
}

export async function prepareUpload(input: {
  iconExt?: string;
  screenshotExts: string[];
}): Promise<
  | { error: string }
  | { icon?: UploadTarget; screenshots: UploadTarget[] }
> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("apps.upload.prepare", user.id, {
    limit: 60,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const iconExt = input.iconExt?.toLowerCase().replace(/^\./, "") ?? "";
  if (iconExt && !IMAGE_EXT[iconExt]) return { error: "Icon must be JPG, PNG or WebP." };
  for (const ext of input.screenshotExts) {
    const e = ext.toLowerCase().replace(/^\./, "");
    if (!IMAGE_EXT[e]) return { error: "Screenshots must be JPG, PNG or WebP." };
  }
  if (input.screenshotExts.length > APP_LIMITS.screenshotsMax) {
    return { error: `Maximum ${APP_LIMITS.screenshotsMax} screenshots.` };
  }

  const admin = supabaseAdmin();
  let icon: UploadTarget | undefined;
  if (iconExt) {
    const iconPath = `${user.id}/${randomUUID()}.${iconExt}`;
    const signed = await admin.storage.from("app-icons").createSignedUploadUrl(iconPath);
    if (signed.error || !signed.data) {
      return { error: signed.error?.message ?? "Could not prepare icon upload." };
    }
    icon = { path: signed.data.path, token: signed.data.token };
  }
  const screenshots: UploadTarget[] = [];
  for (const rawExt of input.screenshotExts) {
    const ext = rawExt.toLowerCase().replace(/^\./, "");
    const path = `${user.id}/${randomUUID()}.${ext}`;
    const signed = await admin.storage.from("app-screenshots").createSignedUploadUrl(path);
    if (signed.error || !signed.data) {
      return { error: signed.error?.message ?? "Could not prepare screenshot upload." };
    }
    screenshots.push({ path: signed.data.path, token: signed.data.token });
  }
  return { icon, screenshots };
}

async function validateMedia(input: {
  userId: string;
  iconPath: string;
  screenshotPaths: string[];
}): Promise<{ error?: string }> {
  if (!input.iconPath) return { error: "App icon is required." };
  if (!input.iconPath.startsWith(`${input.userId}/`)) return { error: "Invalid icon path." };
  if (!IMAGE_EXT[extOf(input.iconPath)]) return { error: "Icon must be JPG, PNG or WebP." };
  if (input.screenshotPaths.length < APP_LIMITS.screenshotsMin) {
    return { error: "Add at least one screenshot." };
  }
  if (input.screenshotPaths.length > APP_LIMITS.screenshotsMax) {
    return { error: `Maximum ${APP_LIMITS.screenshotsMax} screenshots.` };
  }
  for (const path of input.screenshotPaths) {
    if (!path.startsWith(`${input.userId}/`)) return { error: "Invalid screenshot path." };
    if (!IMAGE_EXT[extOf(path)]) return { error: "Screenshots must be JPG, PNG or WebP." };
  }
  const iconMeta = await objectMeta("app-icons", input.iconPath);
  if (!iconMeta) return { error: "App icon was not uploaded." };
  const iconSize = Number((iconMeta.metadata as { size?: number } | null)?.size ?? 0);
  const iconType = String((iconMeta.metadata as { mimetype?: string } | null)?.mimetype ?? "");
  if (iconSize <= 0 || iconSize > UPLOAD_LIMITS.iconBytes) return { error: "Icon must be under 2MB." };
  if (!Object.values(IMAGE_EXT).includes(iconType)) return { error: "Unexpected icon file type." };

  for (const path of input.screenshotPaths) {
    const meta = await objectMeta("app-screenshots", path);
    if (!meta) return { error: "A screenshot was not uploaded." };
    const size = Number((meta.metadata as { size?: number } | null)?.size ?? 0);
    const type = String((meta.metadata as { mimetype?: string } | null)?.mimetype ?? "");
    if (size <= 0 || size > UPLOAD_LIMITS.screenshotBytes) {
      return { error: "Screenshot must be under 5MB." };
    }
    if (!Object.values(IMAGE_EXT).includes(type)) return { error: "Unexpected screenshot file type." };
  }
  return {};
}

function listingPayload(data: AppFormData) {
  return {
    title: data.title,
    tagline: data.tagline,
    description: data.description,
    category: data.category,
    subcategory: data.subcategory,
    tags: data.tags,
    pricing: data.pricing,
    pricing_text: data.pricingText,
    platforms: data.platforms,
    alternatives: data.alternatives,
    alternative_to: data.alternatives[0] ?? null,
    license: data.license,
    website_url: data.websiteUrl,
    github_repo: data.githubRepo,
    repo_url: data.githubRepo ? `https://github.com/${data.githubRepo}` : null,
    discount_code: data.discountCode,
    is_ai_native: data.isAiNative,
    is_self_hosted: data.isSelfHosted,
    is_coming_soon: data.isComingSoon,
  };
}

async function repoColumns(githubRepo: string | null, previousCache?: unknown) {
  if (!githubRepo) {
    return {
      github_repo: null,
      github_cache: null,
      repo_stars: null,
      repo_forks: null,
      repo_open_issues: null,
      repo_license: null,
      repo_language: null,
      repo_pushed_at: null,
      repo_last_commit_at: null,
      repo_synced_at: null,
    };
  }
  const result = await fetchGithubStats(githubRepo);
  if (result.ok) {
    const cache = githubCacheFromStats(result.stats);
    return {
      github_repo: githubRepo,
      github_cache: cache,
      repo_stars: result.stats.stars,
      repo_forks: result.stats.forks,
      repo_open_issues: result.stats.openIssues,
      repo_license: result.stats.license,
      repo_language: result.stats.language,
      repo_pushed_at: result.stats.pushedAt,
      repo_last_commit_at: result.stats.lastCommitAt,
      repo_synced_at: result.stats.fetchedAt,
    };
  }
  const prev = githubCacheOf(previousCache);
  if (prev) {
    return {
      github_repo: githubRepo,
      github_cache: prev,
      repo_stars: prev.stars,
      repo_forks: prev.forks,
      repo_open_issues: prev.openIssues,
      repo_license: prev.license,
      repo_language: prev.language,
      repo_last_commit_at: prev.lastCommitAt,
      repo_synced_at: prev.fetchedAt,
    };
  }
  return {
    github_repo: githubRepo,
    github_cache: null,
    repo_stars: null,
    repo_forks: null,
    repo_open_issues: null,
    repo_license: null,
    repo_language: null,
    repo_pushed_at: null,
    repo_last_commit_at: null,
    repo_synced_at: null,
  };
}

export async function createApp(formData: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("apps.create", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };
  if (formData.get("rights") !== "on") {
    return { error: "You must confirm you own the rights to this app." };
  }
  const entitlements = await getViewerEntitlements(user.id);
  const listingLimit = appListingsLimit(entitlements);
  const { count: listingCount } = await supabaseAdmin()
    .from("apps")
    .select("id", { count: "exact", head: true })
    .eq("uploader_id", user.id);
  if ((listingCount ?? 0) >= listingLimit) {
    return {
      error:
        listingLimit === 1
          ? "Your plan includes 1 app listing. Plus members can publish multiple listings."
          : `Your ${entitlements.plan.name} plan includes ${listingLimit} app listings.`,
    };
  }

  const parsed = validateAppValues(readAppForm(formData));
  if (!parsed.data) return { error: parsed.errors[0] ?? "Check the listing details." };
  const data = parsed.data;

  const iconPath = String(formData.get("icon_path") ?? "");
  const screenshotPaths = String(formData.get("screenshot_paths") ?? "")
    .split(",")
    .map((path) => path.trim())
    .filter(Boolean);
  const media = await validateMedia({ userId: user.id, iconPath, screenshotPaths });
  if (media.error) return { error: media.error };

  const repo = await repoColumns(data.githubRepo);
  const sb = await supabaseServer();
  let slug = await availableSlug(data.title);
  let created: { id: string; slug: string | null } | null = null;
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: row, error } = await sb
      .from("apps")
      .insert({
        ...listingPayload(data),
        ...repo,
        slug,
        icon_path: iconPath,
        screenshot_paths: screenshotPaths,
        status: "live_under_review",
        uploader_id: user.id,
      })
      .select("id,slug")
      .single();
    if (!error && row) {
      created = row as { id: string; slug: string | null };
      break;
    }
    lastError = error?.message ?? "Could not create listing.";
    if (!isUniqueViolation(error)) break;
    slug = `${slugifyTitle(data.title)}-${randomUUID().slice(0, 6)}`;
  }

  if (!created) {
    await removeObjects("app-icons", [iconPath]);
    await removeObjects("app-screenshots", screenshotPaths);
    return { error: lastError ?? "Could not create listing." };
  }

  updateTag(TAGS.apps);
  revalidatePath("/apps");
  revalidatePath("/dashboard/apps");
  redirect(`/apps/${created.slug ?? slug}`);
}

export async function updateApp(formData: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("apps.update", user.id, {
    limit: 40,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };
  const id = String(formData.get("app_id") ?? "");
  if (!id) return { error: "Missing listing." };
  if (formData.get("rights") !== "on") return { error: "You must confirm you own the rights to this app." };

  const parsed = validateAppValues(readAppForm(formData));
  if (!parsed.data) return { error: parsed.errors[0] ?? "Check the listing details." };
  const data = parsed.data;

  const sb = await supabaseServer();
  const { data: existing } = await sb
    .from("apps")
    .select("id,slug,status,icon_path,screenshot_paths,uploader_id,github_repo,repo_url,github_cache")
    .eq("id", id)
    .eq("uploader_id", user.id)
    .maybeSingle();
  if (!existing) return { error: "Listing not found." };

  const iconPath = String(formData.get("icon_path") ?? existing.icon_path ?? "");
  const screenshotPaths = String(formData.get("screenshot_paths") ?? "")
    .split(",")
    .map((path) => path.trim())
    .filter(Boolean);
  const media = await validateMedia({ userId: user.id, iconPath, screenshotPaths });
  if (media.error) return { error: media.error };

  const sameRepo =
    ((existing.github_repo as string | null) ??
      githubRepoSlug(existing.repo_url as string | null)) === data.githubRepo;
  const repo = sameRepo ? {} : await repoColumns(data.githubRepo, existing.github_cache);

  const { error } = await sb
    .from("apps")
    .update({
      ...listingPayload(data),
      ...repo,
      icon_path: iconPath,
      screenshot_paths: screenshotPaths,
      ...(existing.status === "unpaid" ? { status: "live_under_review" } : {}),
    })
    .eq("id", id)
    .eq("uploader_id", user.id);
  if (error) return { error: error.message };

  const oldScreenshots = ((existing.screenshot_paths as string[] | null) ?? []).filter(
    (path) => !screenshotPaths.includes(path),
  );
  const oldIcon =
    existing.icon_path && existing.icon_path !== iconPath ? [existing.icon_path as string] : [];
  await removeObjects("app-screenshots", oldScreenshots);
  await removeObjects("app-icons", oldIcon);

  updateTag(TAGS.apps);
  revalidatePath("/");
  revalidatePath("/apps");
  revalidatePath(`/apps/${existing.slug ?? id}`);
  revalidatePath("/dashboard/apps");
  redirect(
    `/apps/${existing.slug ?? id}${
      existing.status === "approved" || existing.status === "live_under_review" ? "" : "?preview=1"
    }`,
  );
}

export async function discardUploads(input: {
  iconPath?: string;
  screenshotPaths?: string[];
}): Promise<void> {
  const user = await getUser();
  if (!user) return;
  const icon = input.iconPath && input.iconPath.startsWith(`${user.id}/`) ? [input.iconPath] : [];
  const shots = (input.screenshotPaths ?? []).filter((path) =>
    path.startsWith(`${user.id}/`),
  );
  await removeObjects("app-icons", icon);
  await removeObjects("app-screenshots", shots);
}

export async function removeApp(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in");
  const id = String(formData.get("app_id") ?? "");
  if (!id) return;
  const sb = await supabaseServer();
  const { data: owned } = await sb
    .from("apps")
    .select("id,slug")
    .eq("id", id)
    .eq("uploader_id", user.id)
    .maybeSingle();
  if (!owned) return;
  const admin = supabaseAdmin();
  await admin.from("apps").update({ removed_at: new Date().toISOString() }).eq("id", id).eq("uploader_id", user.id);
  updateTag(TAGS.apps);
  revalidatePath("/");
  revalidatePath("/apps");
  if (owned.slug) revalidatePath(`/apps/${owned.slug}`);
  revalidatePath("/dashboard/apps");
  redirect("/apps?tab=myapps");
}

export async function toggleAppLike(
  appId: string,
  liked: boolean,
): Promise<{ ok: boolean; count?: number; error?: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!appId) return { ok: false, error: "Missing app." };
  const limited = await actionRateLimit("apps.like", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const sb = await supabaseServer();
  const result = liked
    ? await sb.from("app_likes").upsert({ app_id: appId, user_id: user.id }, { onConflict: "app_id,user_id" })
    : await sb.from("app_likes").delete().eq("app_id", appId).eq("user_id", user.id);
  if (result.error) return { ok: false, error: "Could not update that like." };
  const { count } = await sb
    .from("app_likes")
    .select("app_id", { count: "exact", head: true })
    .eq("app_id", appId);
  updateTag(TAGS.apps);
  revalidatePath("/apps");
  return { ok: true, count: count ?? 0 };
}

export async function toggleAppSave(
  appId: string,
  saved: boolean,
): Promise<{ ok: boolean; count?: number; error?: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!appId) return { ok: false, error: "Missing app." };
  const limited = await actionRateLimit("apps.save", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const sb = await supabaseServer();
  const result = saved
    ? await sb.from("app_saves").upsert({ app_id: appId, user_id: user.id }, { onConflict: "app_id,user_id" })
    : await sb.from("app_saves").delete().eq("app_id", appId).eq("user_id", user.id);
  if (result.error) return { ok: false, error: "Could not update that save." };
  const { count } = await sb
    .from("app_saves")
    .select("app_id", { count: "exact", head: true })
    .eq("app_id", appId);
  updateTag(TAGS.apps);
  revalidatePath("/apps");
  return { ok: true, count: count ?? 0 };
}

export async function refreshGithubStatus(
  appId: string,
): Promise<{ ok: boolean; cache?: ReturnType<typeof githubCacheFromStats>; error?: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("apps.github.refresh", user.id, {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };
  if (!appId) return { ok: false, error: "Missing app." };
  const sb = await supabaseServer();
  const { data: app } = await sb
    .from("apps")
    .select("id,github_repo,repo_url,github_cache")
    .eq("id", appId)
    .maybeSingle();
  if (!app) return { ok: false, error: "App not found." };
  const repo =
    (app.github_repo as string | null) ?? githubRepoSlug(app.repo_url as string | null);
  if (!repo) return { ok: false, error: "No GitHub repository linked." };
  const result = await fetchGithubStats(repo);
  if (!result.ok) {
    const cached = githubCacheOf(app.github_cache);
    return { ok: false, error: result.message, cache: cached ?? undefined };
  }
  const cache = githubCacheFromStats(result.stats);
  const admin = supabaseAdmin();
  await admin
    .from("apps")
    .update({
      github_cache: cache,
      repo_stars: result.stats.stars,
      repo_forks: result.stats.forks,
      repo_open_issues: result.stats.openIssues,
      repo_license: result.stats.license,
      repo_language: result.stats.language,
      repo_pushed_at: result.stats.pushedAt,
      repo_last_commit_at: result.stats.lastCommitAt,
      repo_synced_at: result.stats.fetchedAt,
    })
    .eq("id", appId);
  updateTag(TAGS.apps);
  revalidatePath("/apps");
  return { ok: true, cache };
}

/** Admin review: approve a paid listing that is live under review. */
export async function approveApp(
  appId: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) {
    return { ok: false, error: "Not allowed." };
  }
  if (!appId) return { ok: false, error: "Missing app." };

  const admin = supabaseAdmin();
  const nowIso = new Date().toISOString();
  const { data, error } = await admin
    .from("apps")
    .update({ status: "approved", approved_at: nowIso })
    .eq("id", appId)
    .eq("status", "live_under_review")
    .select("slug")
    .maybeSingle();

  if (error) return { ok: false, error: "Could not approve that app." };
  if (!data) return { ok: false, error: "App is not awaiting review." };

  updateTag(TAGS.apps);
  revalidatePath("/apps");
  revalidatePath(`/apps/${data.slug ?? appId}`);
  revalidatePath("/admin/apps");
  revalidatePath("/dashboard/apps");
  return { ok: true };
}
