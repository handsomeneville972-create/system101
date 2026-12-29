import "server-only";

import { interestLabel } from "@/lib/domain";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { cachedSignedUrls } from "@/lib/media-signing";
import { premiumBadgeUserIds } from "@/lib/entitlements";
import { listApps, type AppListItem } from "@/lib/data/apps";

export type SocialPersonResult = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  bio: string | null;
  interestLabel: string | null;
  verified: boolean;
  premiumBadge: boolean;
};

export async function searchSocialPeople(
  query: string,
  limit = 20,
): Promise<SocialPersonResult[]> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  const raw = query.trim().replace(/[(),]/g, " ").replace(/\s+/g, " ").slice(0, 80);
  if (!user || !raw) return [];
  const pattern = `%${raw}%`;
  const { data } = await sb
    .from("profiles")
    .select("id, display_name, username, avatar_url, bio, interest, verified")
    .or(
      `display_name.ilike.${pattern},username.ilike.${pattern},bio.ilike.${pattern}`,
    )
    .not("username", "is", null)
    .order("display_name", { ascending: true })
    .limit(limit);
  const rows = (data ?? []) as {
    id: string;
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
    bio: string | null;
    interest: string | null;
    verified: boolean | null;
  }[];
  const paths = rows
    .map((row) => row.avatar_url)
    .filter((path): path is string => Boolean(path));
  const [signed, premium] = await Promise.all([
    paths.length > 0
      ? cachedSignedUrls("avatars", paths)
      : Promise.resolve({} as Record<string, string>),
    premiumBadgeUserIds(rows.map((row) => row.id)),
  ]);
  return rows.map((row) => ({
    id: row.id,
    name: row.display_name?.trim() || row.username || "Member",
    username: row.username,
    avatarUrl: row.avatar_url ? signed[row.avatar_url] ?? null : null,
    bio: row.bio?.trim() || null,
    interestLabel: row.interest ? interestLabel(row.interest) : null,
    verified: Boolean(row.verified),
    premiumBadge: premium.has(row.id),
  }));
}

export async function searchSocialApps(query: string, limit = 12): Promise<AppListItem[]> {
  const raw = query.trim().toLowerCase();
  if (!raw) return [];
  const apps = await listApps(160).catch(() => []);
  return apps
    .filter((app) => {
      const haystack = [
        app.title,
        app.tagline,
        app.description,
        app.category,
        app.subcategory,
        ...(app.tags ?? []),
        ...(app.alternatives ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(raw);
    })
    .slice(0, limit);
}
