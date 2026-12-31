import Link from "next/link";
import dynamic from "next/dynamic";
import { notFound, redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";

const AppReviewDecision = dynamic(
  () => import("@/components/admin/AppReviewDecision").then((mod) => mod.AppReviewDecision),
  { loading: () => <Skeleton className="h-8 w-24 rounded-full" /> },
);
import { isAdmin } from "@/lib/admin";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const instant = false;

type ReviewRow = {
  id: string;
  slug: string | null;
  title: string;
  tagline: string | null;
  uploader_id: string;
  website_url: string | null;
  github_repo: string | null;
  paid_at: string | null;
  created_at: string;
};

const TH =
  "px-3 py-2 text-left text-[11px] font-medium uppercase tracking-widest text-zinc-500";
const TD = "px-3 py-2.5 text-sm text-zinc-300";

function shortDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function AdminAppsPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/admin/apps");
  if (!isAdmin(user.email)) notFound();

  const admin = supabaseAdmin();
  const { data } = await admin
    .from("apps")
    .select("id,slug,title,tagline,uploader_id,website_url,github_repo,paid_at,created_at")
    .eq("status", "live_under_review")
    .is("removed_at", null)
    .order("paid_at", { ascending: true })
    .limit(100);

  const apps = (data as ReviewRow[] | null) ?? [];
  const ownerIds = [...new Set(apps.map((row) => row.uploader_id))];
  const { data: profiles } = ownerIds.length
    ? await admin.from("profiles").select("id,display_name,username").in("id", ownerIds)
    : { data: [] };
  const owners = new Map(
    (profiles ?? []).map((profile) => [
      profile.id as string,
      (profile.display_name as string | null) || (profile.username as string | null) || "Member",
    ]),
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">App review</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Paid listings are live to the public while under review. Approve them when checked.
          </p>
        </div>
        <Link
          href="/admin/payouts"
          className="rounded-full border hairline px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white"
        >
          Payouts
        </Link>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4">
          <h2 className="text-sm font-medium">Live · Under review</h2>
          <span className="text-[11px] text-zinc-500">{apps.length} waiting</span>
        </div>

        {apps.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            Nothing waiting for review.
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="border-b hairline">
                  <th className={TH}>App</th>
                  <th className={TH}>Maker</th>
                  <th className={TH}>Links</th>
                  <th className={TH}>Paid</th>
                  <th className={TH}>Action</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((row) => (
                  <tr key={row.id} className="border-b border-white/[0.04] last:border-0">
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/apps/${row.slug ?? row.id}`}
                        className="font-semibold text-white hover:underline"
                      >
                        {row.title}
                      </Link>
                      {row.tagline ? (
                        <p className="mt-0.5 max-w-[260px] truncate text-xs text-zinc-500">
                          {row.tagline}
                        </p>
                      ) : null}
                    </td>
                    <td className={TD}>{owners.get(row.uploader_id) ?? "Member"}</td>
                    <td className={TD}>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {row.website_url ? (
                          <a
                            href={row.website_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-300 underline hover:text-white"
                          >
                            Website
                          </a>
                        ) : null}
                        {row.github_repo ? (
                          <a
                            href={`https://github.com/${row.github_repo}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-300 underline hover:text-white"
                          >
                            GitHub
                          </a>
                        ) : null}
                        {!row.website_url && !row.github_repo ? "—" : null}
                      </div>
                    </td>
                    <td className={TD}>{shortDate(row.paid_at)}</td>
                    <td className="px-3 py-2.5">
                      <AppReviewDecision id={row.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
