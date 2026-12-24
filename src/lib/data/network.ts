import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { getUser } from "@/lib/auth";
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

  const { data } = await supabaseAdmin().storage.from("avatars").createSignedUrls(paths, 3600);
  const signed = new Map<string, string>();
  (data ?? []).forEach((row) => {
    if (row.path && row.signedUrl) signed.set(row.path, row.signedUrl);
  });

  for (const person of people) {
    if (!person.avatarUrl || isExternalAvatarUrl(person.avatarUrl)) continue;
    person.avatarUrl = signed.get(person.avatarUrl) ?? null;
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
