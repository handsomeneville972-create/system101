import { cacheLife, cacheTag } from "next/cache";
import { PUBLIC_FEED_CACHE, TAGS } from "@/lib/cache";
import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabasePublic } from "@/lib/supabase-public";
import { supabaseServer } from "@/lib/supabase-server";

/**
 * One read of the interest graph feeds both Find'em surfaces: the counts, the
 * member previews and the "People here" list. Nothing here is invented; an
 * interest with no groups has no activity and no avatars.
 */

export type PersonPreview = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
};

export type GroupSummary = {
  id: string;
  slug: string;
  name: string;
  active: boolean;
  memberCount: number;
  members: PersonPreview[];
  lastActiveAt: string;
};

export type InterestSummary = {
  slug: string;
  groups: GroupSummary[];
  groupCount: number;
  people: PersonPreview[];
  peopleCount: number;
  lastActiveAt: string | null;
};

export type InterestDetail = {
  summary: InterestSummary;
  /** Member ids the current user has already networked with. */
  networked: string[];
  signedIn: boolean;
  currentUserId: string | null;
};

type ProfileRow = {
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

type MemberRow = {
  user_id: string;
  joined_at: string | null;
  profiles: ProfileRow | ProfileRow[] | null;
};

type GroupRow = {
  id: string;
  slug: string;
  name: string;
  interest: string;
  active: boolean;
  created_at: string;
  group_members: MemberRow[] | null;
};

const PREVIEW_LIMIT = 5;
const PEOPLE_LIMIT = 24;

function profileOf(value: ProfileRow | ProfileRow[] | null): ProfileRow | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function newest(dates: (string | null | undefined)[]): string | null {
  let top: number | null = null;
  let iso: string | null = null;
  for (const value of dates) {
    if (!value) continue;
    const time = new Date(value).getTime();
    if (Number.isNaN(time)) continue;
    if (top === null || time > top) {
      top = time;
      iso = value;
    }
  }
  return iso;
}

/** Sign every preview avatar in one storage request. */
async function signAvatars(people: PersonPreview[]): Promise<void> {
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

async function readGraph(): Promise<Record<string, InterestSummary>> {
  const sb = supabasePublic();
  const { data, error } = await sb
    .from("groups")
    .select(
      "id, slug, name, interest, active, created_at, group_members(user_id, joined_at, profiles(display_name, username, avatar_url))"
    );

  if (error) {
    console.error("[findem] groups read failed", error.message);
    return {};
  }

  const people = new Map<string, PersonPreview>();
  const summaries: Record<string, InterestSummary> = {};
  const memberIdsByInterest: Record<string, Set<string>> = {};

  ((data ?? []) as unknown as GroupRow[]).forEach((row) => {
    const members = (row.group_members ?? []).map((member) => {
      const profile = profileOf(member.profiles);
      const person: PersonPreview = {
        id: member.user_id,
        name: profile?.display_name?.trim() || profile?.username || "Member",
        username: profile?.username ?? null,
        avatarUrl: profile?.avatar_url ?? null,
      };
      people.set(person.id, person);
      return { person, joinedAt: member.joined_at };
    });

    const summary: GroupSummary = {
      id: row.id,
      slug: row.slug,
      name: row.name,
      active: row.active,
      memberCount: members.length,
      members: members.slice(0, PREVIEW_LIMIT).map((entry) => entry.person),
      lastActiveAt:
        newest([row.created_at, ...members.map((entry) => entry.joinedAt)]) ?? row.created_at,
    };

    const bucket = (summaries[row.interest] ??= {
      slug: row.interest,
      groups: [],
      groupCount: 0,
      people: [],
      peopleCount: 0,
      lastActiveAt: null,
    });
    bucket.groups.push(summary);

    const idSet = (memberIdsByInterest[row.interest] ??= new Set<string>());
    members.forEach((entry) => idSet.add(entry.person.id));
  });

  for (const [slug, bucket] of Object.entries(summaries)) {
    bucket.groupCount = bucket.groups.length;
    bucket.groups.sort(
      (a, b) => Number(b.active) - Number(a.active) || b.lastActiveAt.localeCompare(a.lastActiveAt)
    );
    const ids = Array.from(memberIdsByInterest[slug] ?? []);
    bucket.peopleCount = ids.length;
    bucket.people = ids
      .map((id) => people.get(id))
      .filter((person): person is PersonPreview => !!person)
      .slice(0, PEOPLE_LIMIT);
    bucket.lastActiveAt = newest(bucket.groups.map((group) => group.lastActiveAt));
  }

  const previews = Object.values(summaries).flatMap((bucket) => bucket.people);
  await signAvatars(previews);

  return summaries;
}

/** Counts, member previews and activity for every interest. Public and cached. */
export async function findemGraph(): Promise<Record<string, InterestSummary>> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.groups);
  return readGraph();
}

const EMPTY: InterestSummary = {
  slug: "",
  groups: [],
  groupCount: 0,
  people: [],
  peopleCount: 0,
  lastActiveAt: null,
};

export async function interestDetail(slug: string): Promise<InterestDetail> {
  const [graph, user] = await Promise.all([findemGraph(), getUser()]);
  const summary = graph[slug] ?? { ...EMPTY, slug };

  let networked: string[] = [];
  if (user) {
    const sb = await supabaseServer();
    const { data } = await sb
      .from("connections")
      .select("a, b")
      .or(`a.eq.${user.id},b.eq.${user.id}`);
    networked = ((data ?? []) as { a: string; b: string }[]).map((row) =>
      row.a === user.id ? row.b : row.a
    );
  }

  return {
    summary,
    networked,
    signedIn: !!user,
    currentUserId: user?.id ?? null,
  };
}
