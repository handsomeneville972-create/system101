"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { TAGS } from "@/lib/cache";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { actionRateLimit } from "@/lib/action-limit";
import { INTERESTS } from "@/lib/domain";
import { isGenderDisplay, type GenderDisplay } from "@/lib/gender";
import { checkUsername, usernameError } from "@/lib/username";
import {
  BANNER_SPEC,
  bannerDimensionError,
  readImageDimensions,
} from "@/lib/image-dimensions";

export type FormState = { error?: string; ok?: boolean };

function revalidateIdentity() {
  updateTag(TAGS.avatars);
  updateTag(TAGS.profiles);
  revalidatePath("/", "layout");
  revalidatePath("/home");
  revalidatePath("/profile");
  revalidatePath("/settings");
  revalidatePath("/messages");
  revalidatePath("/groups");
}

export async function updateOwnProfile(input: {
  displayName: string;
  username?: string;
  bio?: string;
  category?: string;
  goals?: string;
}): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("profile.update", user.id, {
    limit: 30,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const displayName = input.displayName.trim();
  if (!displayName || displayName.length > 60) {
    return { error: "Display name is required (60 characters max)." };
  }
  const bio = (input.bio ?? "").trim();
  if (bio.length > 300) return { error: "Bio is too long." };
  const goals = (input.goals ?? "").trim();
  if (goals.length > 200) return { error: "Goals are too long." };

  let interest: string | undefined;
  if (input.category) {
    const match = INTERESTS.find(
      (item) => item.slug === input.category || item.label === input.category,
    );
    if (!match) return { error: "Pick a valid category." };
    interest = match.slug;
  }

  const sb = await supabaseServer();

  if (input.username) {
    const checked = checkUsername(input.username);
    if (!checked.ok) return { error: usernameError(checked) };
    const { data, error } = await sb.rpc("set_username", {
      p_username: checked.username,
    });
    if (error) return { error: "Could not save your username." };
    const result = (data ?? {}) as { status?: string; next_change_at?: string | null };
    if (result.status === "taken") return { error: "That username is taken." };
    if (result.status === "reserved") return { error: "That username is reserved." };
    if (result.status === "invalid") {
      return { error: usernameError({ ok: false, username: checked.username, reason: "format" }) };
    }
    if (result.status === "cooldown") {
      const date = result.next_change_at
        ? new Date(result.next_change_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "a later date";
      return { error: `You can change your username again on ${date}.` };
    }
    if (result.status !== "ok" && result.status !== "unchanged") {
      return { error: "Could not save your username." };
    }
  }

  const patch: Record<string, unknown> = {
    display_name: displayName,
    bio: bio || null,
    goals: goals || null,
  };
  if (interest) patch.interest = interest;
  const { error } = await sb.from("profiles").update(patch).eq("id", user.id);
  if (error) return { error: error.message };

  revalidateIdentity();
  return { ok: true };
}

/** Save the icon-only gender display shown beside the visitor Network pill. */
export async function updateGenderDisplay(
  genderDisplay: GenderDisplay | string,
): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  if (!isGenderDisplay(genderDisplay)) {
    return { error: "Pick a valid option." };
  }
  const limited = await actionRateLimit("profile.gender", user.id, {
    limit: 60,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const admin = supabaseAdmin();
  const { data, error: readError } = await admin.auth.admin.getUserById(user.id);
  if (readError || !data.user) return { error: "Could not read your profile." };
  const meta = {
    ...((data.user.user_metadata ?? {}) as Record<string, unknown>),
    gender_display: genderDisplay,
  };
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    user_metadata: meta,
  });
  if (error) return { error: "Could not save your gender." };

  revalidateIdentity();
  return { ok: true };
}

export type AvatarTarget = { path: string; token: string };

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function extOf(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export async function prepareAvatarUpload(input: {
  ext: string;
}): Promise<{ error: string } | AvatarTarget> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("profile.avatar.prepare", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const ext = input.ext.toLowerCase().replace(/^\./, "");
  if (!EXT_MIME[ext]) return { error: "Use JPG, PNG or WebP." };

  const admin = supabaseAdmin();
  const path = `${user.id}/avatar-${randomUUID()}.${ext}`;
  const { data, error } = await admin.storage.from("avatars").createSignedUploadUrl(path);
  if (error || !data) return { error: error?.message ?? "Could not prepare upload." };

  return { path: data.path, token: data.token };
}

export async function setAvatar(formData: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("profile.avatar.set", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const path = String(formData.get("avatar_path") ?? "");
  if (!path.startsWith(`${user.id}/`)) return { error: "Invalid upload path." };

  const ext = extOf(path);
  if (!EXT_MIME[ext]) return { error: "Use JPG, PNG or WebP." };

  const folder = path.split("/").slice(0, -1).join("/");
  const name = path.split("/").pop()!;
  const admin = supabaseAdmin();
  const { data: list } = await admin.storage.from("avatars").list(folder, { search: name, limit: 100 });
  const meta = (list ?? []).find((f) => f.name === name);
  if (!meta) return { error: "Avatar was not uploaded." };

  const size = Number((meta.metadata as { size?: number } | null)?.size ?? 0);
  const mime = String((meta.metadata as { mimetype?: string } | null)?.mimetype ?? "");
  if (size <= 0 || size > MAX_AVATAR_BYTES) return { error: "Avatar must be under 2MB." };
  if (!Object.values(EXT_MIME).includes(mime)) return { error: "Unexpected avatar type." };

  const sb = await supabaseServer();
  const { data: old } = await sb
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const { error } = await sb.from("profiles").update({ avatar_url: path }).eq("id", user.id);
  if (error) return { error: error.message };

  const oldPath = (old?.avatar_url as string | null) ?? null;
  if (oldPath && oldPath !== path && oldPath.startsWith(`${user.id}/`)) {
    await admin.storage.from("avatars").remove([oldPath]);
  }

  revalidateIdentity();
  revalidatePath(`/u/${user.id}`);
  return { ok: true };
}

export async function removeAvatar(): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };

  const sb = await supabaseServer();
  const { data } = await sb
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const path = (data?.avatar_url as string | null) ?? null;
  const { error } = await sb.from("profiles").update({ avatar_url: null }).eq("id", user.id);
  if (error) return { error: error.message };

  if (path && path.startsWith(`${user.id}/`)) {
    await supabaseAdmin().storage.from("avatars").remove([path]);
  }

  revalidateIdentity();
  revalidatePath(`/u/${user.id}`);
  return { ok: true };
}

async function updateBannerMeta(path: string | null): Promise<string | null> {
  const user = await getUser();
  if (!user) return "Please sign in first.";
  const admin = supabaseAdmin();
  const { data, error: readError } = await admin.auth.admin.getUserById(user.id);
  if (readError || !data.user) return "Could not read your profile.";
  const meta = { ...((data.user.user_metadata ?? {}) as Record<string, unknown>) };
  if (path) meta.banner_url = path;
  else delete meta.banner_url;
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    user_metadata: meta,
  });
  if (error) return "Could not save your banner.";
  return null;
}

export async function prepareBannerUpload(input: {
  ext: string;
}): Promise<{ error: string } | AvatarTarget> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  {
    const { getViewerEntitlements } = await import("@/lib/entitlements");
    const ent = await getViewerEntitlements(user.id);
    if (!ent.values.banner_customization) {
      return { error: "Custom banners require Pro." };
    }
  }
  const limited = await actionRateLimit("profile.banner.prepare", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };
  const ext = input.ext.toLowerCase().replace(/^\./, "");
  if (!EXT_MIME[ext]) return { error: "Use JPG, PNG or WebP." };
  const path = `${user.id}/banner-${randomUUID()}.${ext}`;
  const { data, error } = await supabaseAdmin()
    .storage.from("avatars")
    .createSignedUploadUrl(path);
  if (error || !data) return { error: error?.message ?? "Could not prepare upload." };
  return { path: data.path, token: data.token };
}

export async function setBanner(formData: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  {
    const { getViewerEntitlements } = await import("@/lib/entitlements");
    const ent = await getViewerEntitlements(user.id);
    if (!ent.values.banner_customization) {
      return { error: "Custom banners require Pro." };
    }
  }
  const limited = await actionRateLimit("profile.banner.set", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };
  const path = String(formData.get("banner_path") ?? "");
  if (!path.startsWith(`${user.id}/banner-`)) {
    return { error: "Invalid upload path." };
  }
  const ext = extOf(path);
  if (!EXT_MIME[ext]) return { error: "Use JPG, PNG or WebP." };
  const admin = supabaseAdmin();
  const folder = path.split("/").slice(0, -1).join("/");
  const name = path.split("/").pop()!;
  const { data: list } = await admin
    .storage.from("avatars")
    .list(folder, { search: name, limit: 100 });
  const metaFile = (list ?? []).find((file) => file.name === name);
  if (!metaFile) return { error: "Banner was not uploaded." };
  const size = Number((metaFile.metadata as { size?: number } | null)?.size ?? 0);
  const mime = String((metaFile.metadata as { mimetype?: string } | null)?.mimetype ?? "");
  if (size <= 0 || size > BANNER_SPEC.maxBytes) {
    return { error: "Banner must be under 5MB." };
  }
  if (!Object.values(EXT_MIME).includes(mime)) return { error: "Unexpected banner type." };
  const downloaded = await admin.storage.from("avatars").download(path);
  if (downloaded.error || !downloaded.data) {
    return { error: "Could not verify the banner image. Try uploading it again." };
  }
  const dimensions = readImageDimensions(
    new Uint8Array(await downloaded.data.arrayBuffer())
  );
  const dimensionError = dimensions
    ? bannerDimensionError(dimensions.width, dimensions.height)
    : "Could not read the banner image size. Upload a JPG, PNG or WebP banner.";
  if (dimensionError) {
    await admin.storage.from("avatars").remove([path]);
    return { error: dimensionError };
  }

  const previous = await admin.auth.admin.getUserById(user.id);
  const prevMeta = (previous.data.user?.user_metadata ?? {}) as Record<string, unknown>;
  const oldPath = typeof prevMeta.banner_url === "string" ? prevMeta.banner_url : null;
  const metaError = await updateBannerMeta(path);
  if (metaError) return { error: metaError };
  if (oldPath && oldPath !== path && oldPath.startsWith(`${user.id}/`)) {
    await admin.storage.from("avatars").remove([oldPath]);
  }
  revalidateIdentity();
  return { ok: true };
}

export async function removeBanner(): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const admin = supabaseAdmin();
  const previous = await admin.auth.admin.getUserById(user.id);
  const prevMeta = (previous.data.user?.user_metadata ?? {}) as Record<string, unknown>;
  const oldPath = typeof prevMeta.banner_url === "string" ? prevMeta.banner_url : null;
  const metaError = await updateBannerMeta(null);
  if (metaError) return { error: metaError };
  if (oldPath && oldPath.startsWith(`${user.id}/`)) {
    await admin.storage.from("avatars").remove([oldPath]);
  }
  revalidateIdentity();
  return { ok: true };
}

const PROFILE_THEMES = ["default", "ember", "forest", "violet", "ocean", "gold"] as const;

export async function updateProfileTheme(theme: string): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const next = String(theme ?? "default");
  if (!(PROFILE_THEMES as readonly string[]).includes(next)) {
    return { error: "Pick a valid profile theme." };
  }
  const limited = await actionRateLimit("profile.theme", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };
  if (next !== "default") {
    const { getViewerEntitlements } = await import("@/lib/entitlements");
    const ent = await getViewerEntitlements(user.id);
    if (!ent.values.profile_themes) {
      return { error: "Profile themes require Pro." };
    }
  }
  const sb = await supabaseServer();
  const { error } = await sb
    .from("profiles")
    .update({ profile_theme: next })
    .eq("id", user.id);
  if (error) return { error: error.message || "Could not save your profile theme." };
  revalidateIdentity();
  revalidatePath("/profile");
  return { ok: true };
}
