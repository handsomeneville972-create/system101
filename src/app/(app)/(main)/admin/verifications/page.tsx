import dynamic from "next/dynamic";
import { notFound, redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { TablePageSkeleton } from "@/components/ui/page-skeletons";

const VerificationAdminList = dynamic(
  () =>
    import("@/components/admin/VerificationAdminList").then((mod) => mod.VerificationAdminList),
  { loading: () => <TablePageSkeleton label="Loading verifications…" rows={6} /> },
);

export const instant = false;

export default async function AdminVerificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/admin/verifications");
  if (!isAdmin(user.email)) notFound();
  const { q } = await searchParams;
  const query = (q ?? "").trim().replace(/[,()]/g, "").slice(0, 80);
  const admin = supabaseAdmin();
  let request = admin
    .from("profiles")
    .select("id, display_name, username, avatar_url, verified, verified_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (query) {
    request = request.or(`display_name.ilike.%${query}%,username.ilike.%${query}%`);
  }
  const { data } = await request;
  const rows = ((data ?? []) as {
    id: string;
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
    verified: boolean;
    verified_at: string | null;
    created_at: string;
  }[]).map((row) => ({
    id: row.id,
    name: row.display_name?.trim() || row.username || "Member",
    username: row.username,
    verified: Boolean(row.verified),
    verifiedAt: row.verified_at,
    createdAt: row.created_at,
  }));

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 pb-24 pt-6 sm:px-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">Admin</p>
      <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-white">
        Identity verification
      </h1>
      <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">
        Verification is granted by admins only. It is separate from the Plus membership badge
        and should only be used for real identity verification.
      </p>
      <form method="GET" className="mt-4 flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search name or username"
          aria-label="Search members"
          className="min-h-[42px] min-w-0 flex-1 rounded-full border border-white/12 bg-black px-4 text-[13px] text-white outline-none placeholder:text-zinc-500 focus:border-white/30"
        />
        <button
          type="submit"
          className="min-h-[42px] rounded-full bg-white px-4 text-[13px] font-extrabold text-zinc-950"
        >
          Search
        </button>
      </form>
      <VerificationAdminList rows={rows} />
    </div>
  );
}
