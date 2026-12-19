import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { PUBLIC_FEED_CACHE, TAGS } from "@/lib/cache";
import { interestLabel } from "@/lib/domain";
import { handleOf, isUuid } from "@/lib/urls";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { appsByUploader, type AppListItem } from "@/lib/data/apps";
import { listEbooks, type EbookListItem } from "@/lib/data/ebooks";

export type ProfileGroup = {
  slug: string;
  name: string;
  interest: string;
  active: boolean;
};

export type PublicProfile = {
  id: string;
  display_name: string | null;
  username: string;
  avatar_path: string | null;
  avatar_url: string | null;
  interest: string | null;
  interest_label: string | null;
  bio: string | null;
  goals: string | null;
  created_at: string;
  groups: ProfileGroup[];
  apps: AppListItem[];
  ebooks: EbookListItem[];
};

type GroupJoin =
  | { id: string; slug: string; name: string; interest: string; active: boolean }
  | { id: string; slug: string; name: string; interest: string; active: boolean }[]
  | null;

function groupOf(g: GroupJoin): ProfileGroup | null {
  const v = Array.isArray(g) ? g[0] : g;
  return v ? { slug: v.slug, name: v.name, interest: v.interest, active: v.active } : null;
}

export async function signedAvatar(path: string | null): Promise<string | null> {
  if (!path) return null;
  if (isExternalAvatarUrl(path)) return path;
  const admin = supabaseAdmin();
  const { data } = await admin.storage.from("avatars").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/**
 * Resolve a public handle to its profile. Accepts a current username, a kept
 * alias from an earlier username, or a legacy internal id. The id never
 * changes; only the name in front of it does.
 */
export const profileFromHandle = cache(
  async (handle: string): Promise<PublicProfile | null> => {
    const name = handleOf(handle);
    if (!name) return null;
    if (isUuid(name)) return profileById(name);

    const admin = supabaseAdmin();
    const { data: direct } = await admin
      .from("profiles")
      .select("id")
      .eq("username", name)
      .maybeSingle();
    if (direct?.id) return profileById(direct.id as string);

    // Alias lookup needs the public-identities migration; skip it on error.
    const { data: alias } = await admin
      .from("username_aliases")
      .select("profile_id")
      .eq("username", name)
      .maybeSingle();
    if (alias?.profile_id) return profileById(alias.profile_id as string);
    return null;
  },
);

/** Public profiles for the sitemap: current name only, no aliases. */
export async function profilesForSitemap(
  limit = 500,
): Promise<{ username: string; created_at: string }[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.profiles);

  const { data } = await supabaseAdmin()
    .from("profiles")
    .select("username,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  return ((data ?? []) as { username: string | null; created_at: string }[])
    .filter((row): row is { username: string; created_at: string } => !!row.username)
    .map((row) => ({ username: row.username, created_at: row.created_at }));
}

export const profileById = cache(async (id: string): Promise<PublicProfile | null> => {
  const sb = await supabaseServer();
  const { data } = await sb
    .from("profiles")
    .select("id, display_name, username, avatar_url, interest, bio, goals, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;

  const [{ data: memberships }, ebooks, apps, avatarUrl] = await Promise.all([
    sb
      .from("group_members")
      .select("role, groups(id, slug, name, interest, active)")
      .eq("user_id", id),
    listEbooks("all", 6, id),
    appsByUploader(id, 6),
    signedAvatar(data.avatar_url ?? null),
  ]);

  const groups = ((memberships ?? []) as { groups: GroupJoin }[])
    .map((m) => groupOf(m.groups))
    .filter((g): g is ProfileGroup => !!g)
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));

  const interest = data.interest ?? null;

  return {
    id: data.id as string,
    display_name: (data.display_name as string | null) ?? null,
    username: (data.username as string | null) ?? "",
    avatar_path: (data.avatar_url as string | null) ?? null,
    avatar_url: avatarUrl,
    interest,
    interest_label: interestLabel(interest),
    bio: (data.bio as string | null) ?? null,
    goals: (data.goals as string | null) ?? null,
    created_at: data.created_at as string,
    groups,
    apps,
    ebooks,
  };
});
