/**
 * GitHub metadata for app listings. Best-effort only: a failed lookup never
 * blocks a save, and the UI labels stored values with their sync date.
 */

export type RepoStats = {
  stars: number;
  language: string | null;
  pushedAt: string | null;
  syncedAt: string;
};

const GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);

export function parseGithubRepo(url: string | null | undefined): {
  owner: string;
  repo: string;
} | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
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

type GithubApiRepo = {
  stargazers_count?: unknown;
  language?: unknown;
  pushed_at?: unknown;
};

export async function fetchRepoStats(
  repoUrl: string | null | undefined
): Promise<RepoStats | null> {
  const parsed = parseGithubRepo(repoUrl);
  if (!parsed) return null;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "DeSystem-App-Directory",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
      {
        headers,
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      }
    );
    if (!response.ok) return null;
    const body = (await response.json()) as GithubApiRepo;
    const stars = Number(body.stargazers_count);
    return {
      stars: Number.isFinite(stars) && stars >= 0 ? Math.round(stars) : 0,
      language: typeof body.language === "string" ? body.language.slice(0, 40) : null,
      pushedAt: typeof body.pushed_at === "string" ? body.pushed_at : null,
      syncedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
