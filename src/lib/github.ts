/**
 * GitHub metadata for app listings. Real API calls only; cached responses are
 * reused for 30 minutes and preserved as fallback on failures/rate limits.
 */

export type RepoStats = {
  stars: number;
  forks: number;
  openIssues: number;
  license: string | null;
  language: string | null;
  pushedAt: string | null;
  lastCommitAt: string | null;
  fetchedAt: string;
  /** legacy alias */
  syncedAt: string;
};

export type GithubCache = {
  stars: number;
  forks: number;
  lastCommitAt: string | null;
  language: string | null;
  openIssues: number;
  license: string | null;
  pushedAt?: string | null;
  fetchedAt: string;
};

export const GITHUB_CACHE_TTL_MS = 30 * 60 * 1000;

const GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);

export function parseGithubRepo(url: string | null | undefined): {
  owner: string;
  repo: string;
} | null {
  if (!url) return null;
  const trimmed = url.trim().replace(/\.git$/, "").replace(/\/+$/, "");
  const plain = trimmed.match(/^([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)\/([A-Za-z0-9._-]+)$/);
  if (plain) {
    return { owner: plain[1], repo: plain[2].replace(/\.git$/i, "") };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || !GITHUB_HOSTS.has(parsed.hostname.toLowerCase())) {
    return null;
  }
  const [owner, rawRepo] = parsed.pathname.split("/").filter(Boolean);
  if (!owner || !rawRepo) return null;
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(owner)) return null;
  const repo = rawRepo.replace(/\.git$/i, "");
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(repo)) return null;
  return { owner, repo };
}

export function githubRepoSlug(url: string | null | undefined): string | null {
  const parsed = parseGithubRepo(url);
  return parsed ? `${parsed.owner}/${parsed.repo}` : null;
}

type GithubApiRepo = {
  stargazers_count?: unknown;
  forks_count?: unknown;
  open_issues_count?: unknown;
  language?: unknown;
  pushed_at?: unknown;
  updated_at?: unknown;
  license?: { spdx_id?: unknown; name?: unknown } | null;
};

type GithubCommit = {
  commit?: {
    author?: { date?: unknown };
    committer?: { date?: unknown };
  };
};

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "DeSystem-App-Directory",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export type GithubFetchResult =
  | { ok: true; stats: RepoStats }
  | { ok: false; kind: "notfound" | "rate" | "network"; message: string };

export async function fetchGithubStats(
  repoUrl: string | null | undefined
): Promise<GithubFetchResult> {
  const parsed = parseGithubRepo(repoUrl);
  if (!parsed) return { ok: false, kind: "notfound", message: "Not a GitHub repository." };
  try {
    const repoTarget = `${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`;
    const response = await fetch(`https://api.github.com/repos/${repoTarget}`, {
      headers: githubHeaders(),
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
    });
    if (response.status === 404) {
      return { ok: false, kind: "notfound", message: "Repository not found." };
    }
    if (response.status === 403 || response.status === 429) {
      return { ok: false, kind: "rate", message: "GitHub rate limit reached." };
    }
    if (!response.ok) {
      return { ok: false, kind: "network", message: `GitHub request failed (${response.status}).` };
    }
    const body = (await response.json()) as GithubApiRepo;
    const stars = Number(body.stargazers_count);
    const forks = Number(body.forks_count);
    const openIssues = Number(body.open_issues_count);
    const license =
      typeof body.license?.spdx_id === "string" && body.license.spdx_id !== "NOASSERTION"
        ? body.license.spdx_id
        : typeof body.license?.name === "string"
          ? body.license.name
          : null;
    const pushedAt = typeof body.pushed_at === "string" ? body.pushed_at : null;
    let lastCommitAt: string | null = pushedAt;
    try {
      const commitResponse = await fetch(
        `https://api.github.com/repos/${repoTarget}/commits?per_page=1`,
        {
          headers: githubHeaders(),
          signal: AbortSignal.timeout(4500),
          cache: "no-store",
        },
      );
      if (commitResponse.ok) {
        const commits = (await commitResponse.json()) as GithubCommit[];
        const commit = commits[0]?.commit;
        const date = commit?.committer?.date ?? commit?.author?.date;
        if (typeof date === "string") lastCommitAt = date;
      }
    } catch {
      // Keep pushed_at as the last commit fallback.
    }
    const fetchedAt = new Date().toISOString();
    return {
      ok: true,
      stats: {
        stars: Number.isFinite(stars) && stars >= 0 ? Math.round(stars) : 0,
        forks: Number.isFinite(forks) && forks >= 0 ? Math.round(forks) : 0,
        openIssues: Number.isFinite(openIssues) && openIssues >= 0 ? Math.round(openIssues) : 0,
        license,
        language: typeof body.language === "string" ? body.language.slice(0, 60) : null,
        pushedAt,
        lastCommitAt,
        fetchedAt,
        syncedAt: fetchedAt,
      },
    };
  } catch {
    return { ok: false, kind: "network", message: "GitHub could not be reached." };
  }
}

/** Legacy helper retained for app save flows: returns stats or null. */
export async function fetchRepoStats(
  repoUrl: string | null | undefined
): Promise<RepoStats | null> {
  const result = await fetchGithubStats(repoUrl);
  return result.ok ? result.stats : null;
}

export function githubCacheFromStats(stats: RepoStats): GithubCache {
  return {
    stars: stats.stars,
    forks: stats.forks,
    lastCommitAt: stats.lastCommitAt ?? stats.pushedAt,
    language: stats.language,
    openIssues: stats.openIssues,
    license: stats.license,
    pushedAt: stats.pushedAt,
    fetchedAt: stats.fetchedAt,
  };
}

export function githubCacheOf(value: unknown): GithubCache | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const fetchedAt = typeof row.fetchedAt === "string" ? row.fetchedAt : null;
  if (!fetchedAt) return null;
  return {
    stars: Number(row.stars ?? 0) || 0,
    forks: Number(row.forks ?? 0) || 0,
    lastCommitAt: typeof row.lastCommitAt === "string" ? row.lastCommitAt : null,
    language: typeof row.language === "string" ? row.language : null,
    openIssues: Number(row.openIssues ?? 0) || 0,
    license: typeof row.license === "string" ? row.license : null,
    pushedAt: typeof row.pushedAt === "string" ? row.pushedAt : null,
    fetchedAt,
  };
}

export function isGithubCacheStale(cache: GithubCache | null | undefined): boolean {
  if (!cache?.fetchedAt) return true;
  const fetched = Date.parse(cache.fetchedAt);
  if (!Number.isFinite(fetched)) return true;
  return Date.now() - fetched >= GITHUB_CACHE_TTL_MS;
}
