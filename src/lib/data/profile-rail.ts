import { supabaseServer } from "@/lib/supabase-server";
import { listApps } from "./apps";
import { networkPeople } from "./network";
import { publishedFeed } from "./suggy";

export type ProfileRailGroup = {
  id: string;
  name: string;
  slug: string;
  members: number;
};

export type ProfileRailSignal = {
  id: string;
  title: string;
  group: string;
  votes: number;
};

export type ProfileRailApp = {
  id: string;
  title: string;
  tagline: string | null;
  slug: string | null;
};

export type ProfileRailPerson = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
};

export type ProfileRailData = {
  groups: ProfileRailGroup[];
  signals: ProfileRailSignal[];
  apps: ProfileRailApp[];
  connections: ProfileRailPerson[];
  people: ProfileRailPerson[];
  networkCount: number;
};

/**
 * Data for the desktop profile right rail. It reflects the signed-in viewer's
 * web (network, suggestions and trending), matching the app-wide right rail.
 */
export async function profileRailData(): Promise<ProfileRailData> {
  const sb = await supabaseServer();
  const [network, groupsResult, apps, signals] = await Promise.all([
    networkPeople(),
    sb
      .from("groups")
      .select("id,slug,name,group_members(count)")
      .order("active", { ascending: false })
      .order("name", { ascending: true })
      .limit(4),
    listApps(4),
    publishedFeed(4),
  ]);

  const groups: ProfileRailGroup[] = (
    (groupsResult.data ?? []) as {
      id: string;
      name: string;
      slug: string;
      group_members?: { count?: number | string }[];
    }[]
  ).map((group) => ({
    id: group.id,
    name: group.name,
    slug: group.slug,
    members: Number(group.group_members?.[0]?.count ?? 0),
  }));

  const railSignals: ProfileRailSignal[] = signals.map((signal) => ({
    id: signal.id,
    title: signal.title,
    group: signal.group_name ?? "",
    votes: signal.ups + signal.downs,
  }));

  const railApps: ProfileRailApp[] = apps.map((app) => ({
    id: app.id,
    title: app.title,
    tagline: app.tagline,
    slug: app.slug,
  }));

  const connections: ProfileRailPerson[] = network.connections.map((person) => ({
    id: person.id,
    name: person.name,
    username: person.username,
    avatarUrl: person.avatarUrl,
  }));

  const people: ProfileRailPerson[] = network.suggestions.map((person) => ({
    id: person.id,
    name: person.name,
    username: person.username,
    avatarUrl: person.avatarUrl,
  }));

  return {
    groups,
    signals: railSignals,
    apps: railApps,
    connections,
    people,
    networkCount: connections.length,
  };
}