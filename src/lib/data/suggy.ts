import { cacheLife, cacheTag } from "next/cache";
import { supabasePublic } from "@/lib/supabase-public";
import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { signedAvatar } from "@/lib/data/profiles";
import { cachedSignedUrls, requestSignedChatPaths } from "@/lib/media-signing";
import { isExternalUrl, mediaBucketForPath } from "@/lib/post-media";
import { PUBLIC_FEED_CACHE, TAGS } from "@/lib/cache";
import {
  SUGGY_RULES,
  groupHandle,
  isPassedSignal,
  normalizeTag,
  passRatePct,
  parseSignalCopy,
  type SuggyComment,
  type SuggyListItem,
  type SuggyPage,
  type SuggyPerson,
  type SuggySignal,
  type SuggyVote,
} from "@/lib/suggy";

/* ------------------------------------------------------------------------- */
/* Older public helpers (home + group page)                                   */
/* ------------------------------------------------------------------------- */

export type FeedSignal = {
  id: string;
  title: string;
  description: string | null;
  hashtags: string[] | null;
  created_at: string;
  group_name: string | null;
  group_slug: string | null;
  ups: number;
  downs: number;
  my_vote: boolean | null;
};

type RawFeed = {
  id: string;
  title: string;
  description: string | null;
  hashtags: string[] | null;
  created_at: string;
  groups: { name: string; slug: string } | { name: string; slug: string }[] | null;
  suggy_global_votes: { up: boolean; voter_id: string }[] | null;
};

function pickGroup(g: RawFeed["groups"]) {
  if (!g) return null;
  return Array.isArray(g) ? g[0] ?? null : g;
}

async function publishedFeedRows(limit: number): Promise<RawFeed[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.suggy);

  const sb = supabasePublic();
  const { data } = await sb
    .from("suggies")
    .select(
      "id, title, description, hashtags, created_at, groups(name, slug), suggy_global_votes(up, voter_id)"
    )
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);

  return (data ?? []) as RawFeed[];
}

export async function publishedFeed(limit = 30): Promise<FeedSignal[]> {
  const [rows, user] = await Promise.all([publishedFeedRows(limit), getUser()]);

  return rows.map((s) => {
    const votes = s.suggy_global_votes ?? [];
    const group = pickGroup(s.groups);
    return {
      id: s.id,
      title: s.title,
      description: s.description,
      hashtags: s.hashtags,
      created_at: s.created_at,
      group_name: group?.name ?? null,
      group_slug: group?.slug ?? null,
      ups: votes.filter((v) => v.up).length,
      downs: votes.filter((v) => !v.up).length,
      my_vote: user ? votes.find((v) => v.voter_id === user.id)?.up ?? null : null,
    };
  });
}

export type TrendingSignal = {
  id: string;
  title: string;
  score: number;
  pass_rate: number;
  group_slug: string | null;
  group_name: string | null;
};

/** Passed signals, ranked by net votes. The home rail shows the pass rate. */
export async function trendingSignals(limit = 5): Promise<TrendingSignal[]> {
  "use cache";
  cacheLife(PUBLIC_FEED_CACHE);
  cacheTag(TAGS.suggy);

  const sb = supabasePublic();
  const { data } = await sb
    .from("suggies")
    .select("id, title, created_at, groups(name, slug), suggy_global_votes(up)")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(50);

  return ((data ?? []) as RawFeed[])
    .map((s) => {
      const votes = s.suggy_global_votes ?? [];
      const up = votes.filter((v) => v.up).length;
      const down = votes.filter((v) => !v.up).length;
      const group = pickGroup(s.groups);
      return {
        id: s.id,
        title: s.title,
        score: up - down,
        pass_rate: passRatePct(up, down),
        passed: isPassedSignal(up, down),
        group_slug: group?.slug ?? null,
        group_name: group?.name ?? null,
      };
    })
    .filter((signal) => signal.passed)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export type GroupSignal = {
  id: string;
  title: string;
  description: string | null;
  hashtags: string[] | null;
  status: string;
  votes_yes: number;
  votes_no: number;
  decide_by: string;
  created_at: string;
  outcome_reason: string | null;
  my_vote: boolean | null;
};

type RawGroupSignal = Omit<GroupSignal, "my_vote"> & {
  suggy_votes: { up: boolean; voter_id: string }[] | null;
};

export async function groupSignals(groupId: string): Promise<GroupSignal[]> {
  const sb = await supabaseServer();
  const user = await getUser();
  const { data } = await sb
    .from("suggies")
    .select(
      "id, title, description, hashtags, status, votes_yes, votes_no, decide_by, created_at, outcome_reason, suggy_votes(up, voter_id)"
    )
    .eq("group_id", groupId)
    .neq("status", "draft")
    .order("created_at", { ascending: false });

  return ((data ?? []) as RawGroupSignal[]).map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    hashtags: s.hashtags,
    status: s.status,
    votes_yes: s.votes_yes,
    votes_no: s.votes_no,
    decide_by: s.decide_by,
    created_at: s.created_at,
    outcome_reason: s.outcome_reason,
    my_vote: user
      ? (s.suggy_votes ?? []).find((v) => v.voter_id === user.id)?.up ?? null
      : null,
  }));
}

/* ------------------------------------------------------------------------- */
/* Suggy showcase                                                             */
/* ------------------------------------------------------------------------- */

const BASE_SELECT =
  "id,group_id,title,description,hashtags,status,votes_yes,votes_no,created_at";
const EXTENDED_SELECT =
  "id,group_id,title,description,hashtags,status,votes_yes,votes_no,created_at,author_id,media,list_items,view_count";

type SignalRow = {
  id: string;
  group_id: string;
  title: string;
  description: string | null;
  hashtags: string[] | null;
  status: string;
  created_at: string;
  author_id?: string | null;
  media?: string[] | null;
  list_items?: unknown;
  view_count?: number | null;
};

type GroupRow = {
  id: string;
  name: string;
  slug: string;
  leader_id: string | null;
};

type MembershipRow = { group_id: string; role: string };

type VoteRow = {
  suggy_id: string;
  voter_id: string;
  up: boolean;
  created_at: string;
};

type CommentRow = {
  id: string;
  suggy_id: string;
  user_id: string;
  body: string;
  created_at: string;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  verified?: boolean | null;
};

type DbError = { code?: string; message?: string } | null;

/** Extras arrive with the Suggy migration. Until it runs the page still works. */
let extendedSchema: boolean | null = null;

function isMissingColumn(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    /column .* does not exist/i.test(error.message ?? "") ||
    /could not find the '[a-z_]+' column/i.test(error.message ?? "")
  );
}

function isMissingTable(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /relation .* does not exist/i.test(error.message ?? "") ||
    /could not find the table/i.test(error.message ?? "")
  );
}

function sanitizeListItems(value: unknown): SuggyListItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as { label?: unknown; meta?: unknown };
    if (typeof record.label !== "string" || !record.label.trim()) return [];
    return [
      {
        label: record.label.trim(),
        ...(typeof record.meta === "string" && record.meta.trim()
          ? { meta: record.meta.trim() }
          : {}),
      },
    ];
  });
}

function personOf(
  profile: ProfileRow | undefined,
  fallbackName = "Member"
): SuggyPerson {
  return {
    id: profile?.id ?? "",
    name:
      profile?.display_name?.trim() ||
      profile?.username ||
      fallbackName,
    username: profile?.username ?? null,
    avatarUrl: profile ? null : null,
    verified: Boolean(profile?.verified),
  };
}

type ServerClient = Awaited<ReturnType<typeof supabaseServer>>;

async function loadSignalRows(
  sb: ServerClient,
  limit: number,
  cursor: string | null,
  signalId: string | null = null
): Promise<{ rows: SignalRow[]; extended: boolean }> {
  const attempts = extendedSchema === false ? [false] : extendedSchema === true ? [true] : [true, false];

  for (const extended of attempts) {
    const select = extended ? EXTENDED_SELECT : BASE_SELECT;
    let query = sb
      .from("suggies")
      .select(select)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(limit + 1);

    if (signalId) query = query.eq("id", signalId);
    else if (cursor) query = query.lt("created_at", cursor);

    const { data, error } = await query;
    if (!error) {
      extendedSchema = extended;
      return { rows: (data ?? []) as unknown as SignalRow[], extended };
    }

    if (extended && isMissingColumn(error)) continue;
    throw new Error(error.message);
  }

  return { rows: [], extended: false };
}

/**
 * One read of the passed showcase. Counts, the viewer's vote, comments, saves
 * and voter profiles all come from this function so no component invents a
 * number. Signals that are not published or are below the threshold never
 * leave the data layer.
 */
export async function listSuggyPage(
  cursor: string | null = null,
  limit: number = SUGGY_RULES.pageSize,
  signalId: string | null = null
): Promise<SuggyPage> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  const { rows: rawRows, extended } = await loadSignalRows(sb, limit, cursor, signalId);

  if (rawRows.length === 0) return { items: [], nextCursor: null };

  const rows = rawRows.slice(0, limit);
  const nextCursor =
    !signalId && rawRows.length > limit ? rows[rows.length - 1]?.created_at ?? null : null;

  const ids = rows.map((row) => row.id);
  const groupIds = Array.from(new Set(rows.map((row) => row.group_id)));

  const [groupsResult, membershipsResult, votesResult, commentsResult, savedResult] =
    await Promise.all([
      sb.from("groups").select("id,name,slug,leader_id").in("id", groupIds),
      user
        ? sb.from("group_members").select("group_id,role").eq("user_id", user.id)
        : Promise.resolve({ data: [] as MembershipRow[] }),
      sb
        .from("suggy_votes")
        .select("suggy_id,voter_id,up,created_at")
        .in("suggy_id", ids)
        .order("created_at", { ascending: false }),
      sb
        .from("suggy_comments")
        .select("id,suggy_id,user_id,body,created_at")
        .in("suggy_id", ids)
        .order("created_at", { ascending: true }),
      user
        ? sb
            .from("suggy_saves")
            .select("suggy_id")
            .eq("user_id", user.id)
            .in("suggy_id", ids)
        : Promise.resolve({ data: [] as { suggy_id: string }[], error: null }),
    ]);

  if (votesResult.error) throw new Error(votesResult.error.message);

  const groups = new Map(
    ((groupsResult.data ?? []) as GroupRow[]).map((group) => [group.id, group])
  );
  const memberships = new Map(
    ((membershipsResult.data ?? []) as MembershipRow[]).map((row) => [
      row.group_id,
      row.role,
    ])
  );
  const votes = (votesResult.data ?? []) as VoteRow[];
  const comments =
    "error" in commentsResult && commentsResult.error && isMissingTable(commentsResult.error)
      ? []
      : ((commentsResult.data ?? []) as CommentRow[]);
  const savedIds = new Set(
    "error" in savedResult && savedResult.error && isMissingTable(savedResult.error)
      ? []
      : ((savedResult.data ?? []) as { suggy_id: string }[]).map(
          (row) => row.suggy_id
        )
  );

  const votesBySignal = new Map<string, VoteRow[]>();
  for (const vote of votes) {
    const list = votesBySignal.get(vote.suggy_id) ?? [];
    list.push(vote);
    votesBySignal.set(vote.suggy_id, list);
  }

  const commentsBySignal = new Map<string, CommentRow[]>();
  for (const comment of comments) {
    const list = commentsBySignal.get(comment.suggy_id) ?? [];
    list.push(comment);
    commentsBySignal.set(comment.suggy_id, list);
  }

  const profileIds = new Set<string>();
  rows.forEach((row) => {
    if (row.author_id) profileIds.add(row.author_id);
    else {
      const leader = groups.get(row.group_id)?.leader_id;
      if (leader) profileIds.add(leader);
    }
  });
  votes.forEach((vote) => profileIds.add(vote.voter_id));
  comments.forEach((comment) => profileIds.add(comment.user_id));

  const profilesResult =
    profileIds.size > 0
      ? await sb
          .from("profiles")
          .select("id,display_name,username,avatar_url,verified")
          .in("id", Array.from(profileIds))
      : { data: [] as ProfileRow[] };

  const profiles = new Map(
    ((profilesResult.data ?? []) as ProfileRow[]).map((profile) => [
      profile.id,
      profile,
    ])
  );

  const avatarPaths = Array.from(
    new Set(
      Array.from(profiles.values())
        .map((profile) => profile.avatar_url)
        .filter((path): path is string => !!path)
    )
  );
  const allMediaPaths = rows.flatMap((row) =>
    Array.isArray(row.media)
      ? row.media.filter((value): value is string => typeof value === "string")
      : []
  );
  const postMediaPaths = allMediaPaths.filter(
    (path) => !isExternalUrl(path) && mediaBucketForPath(path) === "post-media"
  );
  const chatMediaPaths = allMediaPaths.filter(
    (path) => !isExternalUrl(path) && mediaBucketForPath(path) === "chat"
  );
  const [signed, postMediaSigned, chatMediaSigned] = await Promise.all([
    avatarPaths.length > 0
      ? cachedSignedUrls("avatars", avatarPaths)
      : Promise.resolve({} as Record<string, string>),
    postMediaPaths.length > 0
      ? cachedSignedUrls("post-media", postMediaPaths)
      : Promise.resolve({} as Record<string, string>),
    chatMediaPaths.length > 0
      ? requestSignedChatPaths("chat", chatMediaPaths)
      : Promise.resolve({} as Record<string, string>),
  ]);

  function signedMedia(entry: string): string | null {
    if (isExternalUrl(entry)) return entry;
    if (mediaBucketForPath(entry) === "chat") return chatMediaSigned[entry] ?? null;
    return postMediaSigned[entry] ?? null;
  }

  function person(id: string, fallbackName = "Member"): SuggyPerson {
    const profile = profiles.get(id);
    const result = personOf(profile, fallbackName);
    if (profile?.avatar_url) {
      result.avatarUrl = signed[profile.avatar_url] ?? null;
    }
    return result;
  }

  const items = rows
    .map((row): SuggySignal | null => {
      const group = groups.get(row.group_id);
      if (!group) return null;

      const signalVotes = votesBySignal.get(row.id) ?? [];
      const upvotes = signalVotes.filter((vote) => vote.up).length;
      const downvotes = signalVotes.filter((vote) => !vote.up).length;
      if (!isPassedSignal(upvotes, downvotes)) return null;

      const authorId = row.author_id ?? group.leader_id ?? "";
      const parsed = parseSignalCopy(row.title, row.description);
      const storedItems = sanitizeListItems(row.list_items);
      const signalComments = (commentsBySignal.get(row.id) ?? []).map(
        (comment): SuggyComment => ({
          id: comment.id,
          body: comment.body,
          createdAt: comment.created_at,
          author: person(comment.user_id),
        })
      );

      const voters: SuggyPerson[] = [];
      const seenVoters = new Set<string>();
      for (const vote of signalVotes) {
        if (seenVoters.has(vote.voter_id)) continue;
        seenVoters.add(vote.voter_id);
        voters.push(person(vote.voter_id));
      }

      const myVote = user
        ? signalVotes.find((vote) => vote.voter_id === user.id)
        : undefined;

      const media = (Array.isArray(row.media) ? row.media : [])
        .filter((entry): entry is string => typeof entry === "string")
        .map((entry) => signedMedia(entry))
        .filter((url): url is string => !!url)
        .slice(0, 4);

      const hashtags = Array.from(
        new Set(((row.hashtags ?? []) as string[]).map(normalizeTag).filter(Boolean))
      );

      return {
        id: row.id,
        title: row.title,
        body: parsed.body,
        listItems: storedItems.length ? storedItems : parsed.listItems,
        media,
        hashtags,
        createdAt: row.created_at,
        group: {
          id: group.id,
          name: group.name,
          slug: group.slug,
          handle: groupHandle(group.slug),
          isJoined: memberships.has(group.id),
          role: memberships.get(group.id) ?? null,
        },
        author: person(authorId, group.name),
        upvotes,
        downvotes,
        currentUserVote: (myVote ? (myVote.up ? "up" : "down") : null) as SuggyVote,
        commentCount: signalComments.length,
        comments: signalComments,
        viewCount: extended ? row.view_count ?? 0 : 0,
        saved: savedIds.has(row.id),
        voters: voters.slice(0, 8),
        status: row.status,
      };
    })
    .filter((signal): signal is SuggySignal => signal !== null);

  return { items, nextCursor };
}

/** Direct-load one passed signal for /suggy/[id]. */
export async function getSuggySignalById(id: string): Promise<SuggySignal | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }
  const page = await listSuggyPage(null, 1, id);
  return page.items[0] ?? null;
}

/** Viewer details used by the page header and the reply composer. */
export async function suggyViewerProfile(): Promise<{
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
} | null> {
  const user = await getUser();
  if (!user) return null;

  const sb = await supabaseServer();
  const { data } = await sb
    .from("profiles")
    .select("id,display_name,username,avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const profile = data as ProfileRow | null;
  const avatarUrl =
    profile?.avatar_url ? await signedAvatar(profile.avatar_url) : null;

  return {
    id: user.id,
    name:
      profile?.display_name?.trim() ||
      profile?.username ||
      user.email?.split("@")[0] ||
      "You",
    username: profile?.username ?? null,
    avatarUrl,
  };
}
