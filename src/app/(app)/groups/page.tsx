import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, UsersRound } from "lucide-react";
import { getUser } from "@/lib/auth";
import { myGroups } from "@/lib/data/groups";
import { OctIcon } from "@/components/shell/oct-icon";

export const instant = false;

export const metadata: Metadata = {
  title: "Group Chat",
};

export default async function GroupChatIndexPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/groups");

  const memberships = await myGroups();
  const groups = memberships.flatMap(({ role, group }) =>
    group ? [{ role, ...group }] : []
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
      <div className="flex items-center gap-3">
        <span className="spin-hover inline-flex">
          <OctIcon size={44}>
            <UsersRound className="h-5 w-5" strokeWidth={1.8} aria-hidden />
          </OctIcon>
        </span>
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight">Group Chat</h1>
          <p className="text-[13px] text-[var(--muted)]">
            Rooms you belong to. Pick a group to open its chat.
          </p>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center px-6 py-12 text-center">
          <OctIcon size={56}>
            <UsersRound className="h-6 w-6" strokeWidth={1.8} aria-hidden />
          </OctIcon>
          <h2 className="mt-4 text-[17px] font-bold tracking-tight">
            No group chats yet
          </h2>
          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-[var(--muted)]">
            Join a group and its chat will show up here.
          </p>
          <Link
            href="/findem"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-5 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            Find groups
          </Link>
        </div>
      ) : (
        <ul className="card mt-6 flex flex-col gap-1 p-2">
          {groups.map((group) => (
            <li key={group.id}>
              <Link
                href={`/messages/${group.slug}`}
                className="flex items-center gap-3 rounded-[16px] px-3 py-3.5 transition hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <OctIcon size={40}>
                  <UsersRound
                    className="h-[19px] w-[19px]"
                    strokeWidth={1.8}
                    aria-hidden
                  />
                </OctIcon>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-white">
                    {group.name}
                  </span>
                  <span className="block truncate text-[12px] capitalize text-[var(--muted)]">
                    {group.role} · {group.active ? "Active" : "Forming"}
                  </span>
                </span>
                <ArrowRight
                  size={16}
                  className="shrink-0 text-[var(--muted)]"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
