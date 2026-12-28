import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { getUser } from "@/lib/auth";
import { resolveStorageUrls } from "@/lib/media-signing";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";

/**
 * The Network surface lists real members: the people this user is networked
 * with, plus members they can still network with. No seeded accounts.
 */

export type NetworkPerson = {
  id: string;
  name: string;
  username: string;
  interest: string | null;
  avatarUrl: string | null;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  interest: string | null;
  avatar_url: string | null;
};

const SUGGESTION_LIMIT = 12;

function toPerson(row: ProfileRow): NetworkPerson {
  const username = (row.username ?? "").trim();
  return {
    id: row.id,
    name: row.display_name?.trim() || username || "Member",
    username,
    interest: row.interest,
    avatarUrl: row.avatar_url,
  };
}

async function signAvatars(people: NetworkPerson[]): Promise<void> {
  const paths = Array.from(
    new Set(
      people
        .map((person) => person.avatarUrl)
        .filter((value): value is string => !!value && !isExternalAvatarUrl(value))
    )
  );
  if (paths.length === 0) return;

  const resolved = await resolveStorageUrls("avatars", paths);
  for (const person of people) {
    if (!person.avatarUrl || isExternalAvatarUrl(person.avatarUrl)) continue;
    person.avatarUrl = resolved[person.avatarUrl] ?? null;
  }
}

/** True when the signed-in member is networked with this member. */
export async function networkedWith(peerId: string): Promise<boolean> {
  const user = await getUser();
  if (!user || !peerId || peerId === user.id) return false;
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("connections")
    .select("a")
    .or(
      `and(a.eq.${user.id},b.eq.${peerId}),and(b.eq.${user.id},a.eq.${peerId})`
    )
    .maybeSingle();
  if (error) {
    console.error("[network] connection read failed", error.message);
    return false;
  }
  return Boolean(data);
}

export type NetworkPeople = {
  userId: string | null;
  connections: NetworkPerson[];
  suggestions: NetworkPerson[];
};

export type ProfileNetwork = {
  connectionCount: number;
  networkingCount: number;
  connections: NetworkPerson[];
  networking: NetworkPerson[];
};

/**
 * Public read-only network lists for a profile. Connections are the people
 * already in that member's network; networking is the remaining member pool
 * they can still network with. Counts reflect the full lists.
 */
export async function profileNetwork(
  ownerId: string,
  listLimit = 60,
): Promise<ProfileNetwork> {
  const empty: ProfileNetwork = {
    connectionCount: 0,
    networkingCount: 0,
    connections: [],
    networking: [],
  };
  if (!ownerId) return empty;

  const admin = supabaseAdmin();
  const [{ data: links, error: linksError }, { data: profileRows, error: profilesError }] =
    await Promise.all([
      admin.from("connections").select("a,b").or(`a.eq.${ownerId},b.eq.${ownerId}`),
      admin
        .from("profiles")
        .select("id, display_name, username, interest, avatar_url")
        .neq("id", ownerId)
        .not("username", "is", null)
        .order("display_name", { ascending: true })
        .limit(1000),
    ]);

  if (linksError) {
    console.error("[network] profile connections read failed", linksError.message);
  }
  if (profilesError) {
    console.error("[network] profile members read failed", profilesError.message);
  }

  const connectedIds = new Set(
    ((links ?? []) as { a: string; b: string }[]).map((row) =>
      row.a === ownerId ? row.b : row.a,
    ),
  );
  const all = ((profileRows ?? []) as ProfileRow[])
    .map(toPerson)
    .filter((person) => Boolean(person.username));
  const connections = all.filter((person) => connectedIds.has(person.id));
  const networking = all.filter((person) => !connectedIds.has(person.id));
  const shownConnections = connections.slice(0, listLimit);
  const shownNetworking = networking.slice(0, listLimit);
  await signAvatars([...shownConnections, ...shownNetworking]);

  return {
    connectionCount: connections.length,
    networkingCount: networking.length,
    connections: shownConnections,
    networking: shownNetworking,
  };
}

export async function networkPeople(): Promise<NetworkPeople> {
  const user = await getUser();
  if (!user) return { userId: null, connections: [], suggestions: [] };

  const sb = await supabaseServer();
  const { data: links, error: linkError } = await sb
    .from("connections")
    .select("a, b")
    .or(`a.eq.${user.id},b.eq.${user.id}`);

  if (linkError) {
    console.error("[network] connections read failed", linkError.message);
    return { userId: user.id, connections: [], suggestions: [] };
  }

  const connectedIds = ((links ?? []) as { a: string; b: string }[]).map((row) =>
    row.a === user.id ? row.b : row.a
  );

  const [{ data: connectedRows }, { data: suggestionRows }] = await Promise.all([
    connectedIds.length > 0
      ? sb
          .from("profiles")
          .select("id, display_name, username, interest, avatar_url")
          .in("id", connectedIds)
          .order("display_name", { ascending: true })
      : Promise.resolve({ data: [] as ProfileRow[] }),
    sb
      .from("profiles")
      .select("id, display_name, username, interest, avatar_url")
      .neq("id", user.id)
      .not("username", "is", null)
      .order("created_at", { ascending: false })
      .limit(SUGGESTION_LIMIT + connectedIds.length),
  ]);

  const connected = ((connectedRows ?? []) as ProfileRow[]).map(toPerson).filter((p) => p.username);
  const connectedSet = new Set(connected.map((p) => p.id));
  const suggestions = ((suggestionRows ?? []) as ProfileRow[])
    .map(toPerson)
    .filter((p) => p.username && !connectedSet.has(p.id))
    .slice(0, SUGGESTION_LIMIT);

  await signAvatars([...connected, ...suggestions]);

  return { userId: user.id, connections: connected, suggestions };
}
