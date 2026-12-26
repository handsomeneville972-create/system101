import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  fetchGithubStats,
  githubCacheFromStats,
  githubCacheOf,
  githubRepoSlug,
  isGithubCacheStale,
} from "@/lib/github";

export type GithubCacheResponseRow = {
  id: string;
  github_cache: ReturnType<typeof githubCacheFromStats> | null;
  repo_stars: number | null;
  repo_forks: number | null;
  repo_open_issues: number | null;
  repo_license: string | null;
  repo_language: string | null;
  repo_last_commit_at: string | null;
  repo_synced_at: string | null;
  failed?: boolean;
};

export async function ensureFreshGithubCaches(
  appIds?: string[],
): Promise<Record<string, GithubCacheResponseRow>> {
  const admin = supabaseAdmin();
  let query = admin
    .from("apps")
    .select("id,github_repo,repo_url,github_cache,repo_stars,repo_forks,repo_open_issues,repo_license,repo_language,repo_last_commit_at,repo_synced_at")
    .not("github_repo", "is", null)
    .is("removed_at", null);
  if (appIds && appIds.length > 0) query = query.in("id", appIds.slice(0, 30));
  const { data } = await query.limit(30);
  const rows = (data ?? []) as Array<{
    id: string;
    github_repo: string | null;
    repo_url: string | null;
    github_cache: unknown;
    repo_stars: number | null;
    repo_forks: number | null;
    repo_open_issues: number | null;
    repo_license: string | null;
    repo_language: string | null;
    repo_last_commit_at: string | null;
    repo_synced_at: string | null;
  }>;
  const result: Record<string, GithubCacheResponseRow> = {};
  await Promise.all(
    rows.slice(0, 10).map(async (row) => {
      const repo = row.github_repo ?? githubRepoSlug(row.repo_url);
      const existing = githubCacheOf(row.github_cache);
      let cache = existing;
      let failed = false;
      if (repo && isGithubCacheStale(existing)) {
        const fetched = await fetchGithubStats(repo);
        if (fetched.ok) {
          cache = githubCacheFromStats(fetched.stats);
          await admin
            .from("apps")
            .update({
              github_cache: cache,
              repo_stars: fetched.stats.stars,
              repo_forks: fetched.stats.forks,
              repo_open_issues: fetched.stats.openIssues,
              repo_license: fetched.stats.license,
              repo_language: fetched.stats.language,
              repo_pushed_at: fetched.stats.pushedAt,
              repo_last_commit_at: fetched.stats.lastCommitAt,
              repo_synced_at: fetched.stats.fetchedAt,
            })
            .eq("id", row.id);
        } else {
          failed = true;
        }
      }
      result[row.id] = {
        id: row.id,
        github_cache: cache,
        repo_stars: cache?.stars ?? row.repo_stars,
        repo_forks: cache?.forks ?? row.repo_forks,
        repo_open_issues: cache?.openIssues ?? row.repo_open_issues,
        repo_license: cache?.license ?? row.repo_license,
        repo_language: cache?.language ?? row.repo_language,
        repo_last_commit_at: cache?.lastCommitAt ?? row.repo_last_commit_at,
        repo_synced_at: cache?.fetchedAt ?? row.repo_synced_at,
        failed,
      };
    }),
  );
  return result;
}
