"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { TAGS } from "@/lib/cache";
import { actionRateLimit } from "@/lib/action-limit";
import { fetchRepoStats } from "@/lib/github";
import {
  APP_LIMITS,
  UPLOAD_LIMITS,
} from "@/lib/app-fields";
import {
  readAppForm,
  slugifyTitle,
  validateAppValues,
  type AppFormData,
} from "@/lib/app-validation";

export type FormState = { error?: string; ok?: boolean };

export type UploadTarget = { path: string; token: string };

const ICON_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const SCREENSHOT_EXT: Record<string, string> = {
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
  const admin = supabaseAdmin();
  await admin.storage.from(bucket).remove(uniq);
}

/** Claim a free slug. Drafts from other users are invisible under RLS, so the
 * insert itself is still guarded with a unique-violation retry. */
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
  if (iconExt && !ICON_EXT[iconExt]) {
    return { error: "Icon must be JPG, PNG or WebP." };
  }

  for (const ext of input.screenshotExts) {
    const e = ext.toLowerCase().replace(/^\./, "");
    if (!SCREENSHOT_EXT[e]) return { error: "Screenshots must be JPG, PNG or WebP." };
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
}): Promise<{ error?: string; iconSize?: number }> {
  if (!input.iconPath) return { error: "App icon is required." };
  if (!input.iconPath.startsWith(`${input.userId}/`)) return { error: "Invalid icon path." };
  const iconExt = extOf(input.iconPath);
  if (!ICON_EXT[iconExt]) return { error: "Icon must be JPG, PNG or WebP." };

  if (input.screenshotPaths.length < APP_LIMITS.screenshotsMin) {
    return { error: "Add at least one screenshot." };
  }
  if (input.screenshotPaths.length > APP_LIMITS.screenshotsMax) {
    return { error: `Maximum ${APP_LIMITS.screenshotsMax} screenshots.` };
  }

  for (const path of input.screenshotPaths) {
    if (!path.startsWith(`${input.userId}/`)) return { error: "Invalid screenshot path." };
    if (!SCREENSHOT_EXT[extOf(path)]) {
      return { error: "Screenshots must be JPG, PNG or WebP." };
    }
  }

  const iconMeta = await objectMeta("app-icons", input.iconPath);
  if (!iconMeta) return { error: "App icon was not uploaded." };
  const iconSize = Number((iconMeta.metadata as { size?: number } | null)?.size ?? 0);
  const iconType = String((iconMeta.metadata as { mimetype?: string } | null)?.mimetype ?? "");
  if (iconSize <= 0 || iconSize > UPLOAD_LIMITS.iconBytes) {
    return { error: "Icon must be 1 byte–2MB." };
  }
  if (!Object.values(ICON_EXT).includes(iconType)) {
    return { error: "Unexpected icon file type." };
  }

  for (const path of input.screenshotPaths) {
    const meta = await objectMeta("app-screenshots", path);
    if (!meta) return { error: "A screenshot was not uploaded." };
    const size = Number((meta.metadata as { size?: number } | null)?.size ?? 0);
    const type = String((meta.metadata as { mimetype?: string } | null)?.mimetype ?? "");
    if (size <= 0 || size > UPLOAD_LIMITS.screenshotBytes) {
      return { error: "Screenshot must be 1 byte–5MB." };
    }
    if (!Object.values(SCREENSHOT_EXT).includes(type)) {
      return { error: "Unexpected screenshot file type." };
    }
  }

  return { iconSize };
}

function repoColumns(stats: Awaited<ReturnType<typeof fetchRepoStats>>) {
  if (!stats) {
    return {
      repo_stars: null,
      repo_language: null,
      repo_pushed_at: null,
      repo_synced_at: null,
    };
  }
  return {
    repo_stars: stats.stars,
    repo_language: stats.language,
    repo_pushed_at: stats.pushedAt,
    repo_synced_at: stats.syncedAt,
  };
}

function listingPayload(data: AppFormData) {
  return {
    title: data.title,
    tagline: data.tagline,
    description: data.description,
    developer_bio: data.developerBio,
    category: data.category,
    tags: data.tags,
    pricing: data.pricing,
    platforms: data.platforms,
    key_features: data.keyFeatures,
    built_for: data.builtFor,
    alternatives: data.alternatives,
    alternative_to: data.alternatives[0] ?? null,
    license: data.license,
    website_url: data.websiteUrl,
    repo_url: data.repoUrl,
    docs_url: data.docsUrl,
    contact_email: data.contactEmail,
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

  const rights = formData.get("rights") === "on";
  if (!rights) return { error: "You must confirm you own the rights." };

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

  const stats = await fetchRepoStats(data.repoUrl);
  const sb = await supabaseServer();

  let slug = await availableSlug(data.title);
  let created: { id: string; slug: string | null } | null = null;
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: row, error } = await sb
      .from("apps")
      .insert({
        ...listingPayload(data),
        ...repoColumns(stats),
        slug,
        icon_path: iconPath,
        screenshot_paths: screenshotPaths,
        status: "draft",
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
  redirect(`/apps/${created.slug ?? slug}?preview=1`);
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
  if (formData.get("rights") !== "on") {
    return { error: "You must confirm you own the rights." };
  }

  const parsed = validateAppValues(readAppForm(formData));
  if (!parsed.data) return { error: parsed.errors[0] ?? "Check the listing details." };
  const data = parsed.data;

  const sb = await supabaseServer();
  const { data: existing } = await sb
    .from("apps")
    .select(
      "id,slug,status,icon_path,screenshot_paths,uploader_id,repo_url,repo_stars,repo_language,repo_pushed_at,repo_synced_at"
    )
    .eq("id", id)
    .eq("uploader_id", user.id)
    .maybeSingle();
  if (!existing) return { error: "Listing not found." };
  if (existing.status === "removed") return { error: "This listing was removed." };

  const iconPath = String(formData.get("icon_path") ?? existing.icon_path ?? "");
  const screenshotPaths = String(formData.get("screenshot_paths") ?? "")
    .split(",")
    .map((path) => path.trim())
    .filter(Boolean);

  const media = await validateMedia({ userId: user.id, iconPath, screenshotPaths });
  if (media.error) return { error: media.error };

  const stats = await fetchRepoStats(data.repoUrl);
  const sameRepo = ((existing.repo_url as string | null) ?? null) === data.repoUrl;
  const repoUpdate = stats
    ? repoColumns(stats)
    : sameRepo
      ? {}
      : repoColumns(null);

  const { error } = await sb
    .from("apps")
    .update({
      ...listingPayload(data),
      ...repoUpdate,
      icon_path: iconPath,
      screenshot_paths: screenshotPaths,
    })
    .eq("id", id)
    .eq("uploader_id", user.id);

  if (error) return { error: error.message };

  const oldScreenshots = ((existing.screenshot_paths as string[] | null) ?? []).filter(
    (path) => !screenshotPaths.includes(path)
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
  // Editing a live listing returns to the live page; drafts return to preview.
  redirect(
    `/apps/${existing.slug ?? id}${existing.status === "published" ? "" : "?preview=1"}`
  );
}

/** Best-effort cleanup for uploads that never became a listing. */
export async function discardUploads(input: {
  iconPath?: string;
  screenshotPaths?: string[];
}): Promise<void> {
  const user = await getUser();
  if (!user) return;
  const icon = input.iconPath && input.iconPath.startsWith(`${user.id}/`) ? [input.iconPath] : [];
  const shots = (input.screenshotPaths ?? []).filter((path) =>
    path.startsWith(`${user.id}/`)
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
  const { data } = await sb
    .from("apps")
    .update({ status: "removed" })
    .eq("id", id)
    .eq("uploader_id", user.id)
    .select("slug")
    .maybeSingle();

  updateTag(TAGS.apps);
  revalidatePath("/");
  revalidatePath("/apps");
  if (data?.slug) revalidatePath(`/apps/${data.slug}`);
  revalidatePath("/dashboard/apps");
  redirect("/dashboard/apps");
}
