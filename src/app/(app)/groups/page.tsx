import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Users } from "lucide-react";
import { getUser } from "@/lib/auth";
import { myGroups } from "@/lib/data/groups";
import { supabaseServer } from "@/lib/supabase-server";
import { interestLabel } from "@/lib/domain";

export const instant = false;

export const metadata: Metadata = {
  title: "Group Chat",
};

export default async function GroupChatIndexPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/groups");

  const [memberships, groupsResult] = await Promise.all([
    myGroups(),
    (await supabaseServer())
      .from("groups")
      .select("id,slug,name,interest,active,group_members(count)")
      .order("active", { ascending: false })
      .order("name", { ascending: true }),
  ]);

  const joined = new Map(
    memberships
      .filter((entry) => entry.group)
      .map((entry) => [entry.group!.id, entry.role]),
  );
  const groups = ((groupsResult.data ?? []) as {
    id: string;
    slug: string;
    name: string;
    interest: string;
    active: boolean;
    group_members?: { count?: number | string }[];
  }[]).map((group) => ({
    ...group,
    memberCount: Number(group.group_members?.[0]?.count ?? 0),
    role: joined.get(group.id) ?? null,
  }));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Group Chat</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Your rooms, discussions, signals and votes.
          </p>
        </div>
        <Link
          href="/groups/new"
          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          <Plus size={16} aria-hidden /> Create group
        </Link>
      </div>

      {groups.length === 0 ? (
        <section className="mt-8 rounded-3xl border border-[var(--line)] bg-[var(--surface-2)] p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-zinc-400" aria-hidden />
          <h2 className="mt-3 text-lg font-bold">No groups yet</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Create a room, invite people by username and start a signal.
          </p>
          <Link
            href="/groups/new"
            className="mt-5 inline-flex rounded-full bg-white px-5 py-2.5 text-sm font-bold text-zinc-950"
          >
            Create the first group
          </Link>
        </section>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {groups.map((group) => (
            <li
              key={group.id}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-sm font-bold">
                {group.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-white">{group.name}</p>
                <p className="text-xs text-zinc-400">
                  {interestLabel(group.interest) ?? group.interest} · {group.memberCount} member{group.memberCount === 1 ? "" : "s"}
                  {group.role ? ` · ${group.role}` : ""}
                </p>
              </div>
              {group.role ? (
                <Link
                  href={`/messages/${group.slug}`}
                  className="rounded-full bg-white px-4 py-2 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200"
                >
                  Open chat
                </Link>
              ) : (
                <Link
                  href={`/groups/${group.slug}`}
                  className="rounded-full bg-[var(--surface-3)] px-4 py-2 text-sm font-bold text-zinc-100 transition hover:bg-zinc-700"
                >
                  View group
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
