"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Plus, Search, Users } from "lucide-react";
import { interestLabel } from "@/lib/domain";
import { OctIcon } from "@/components/shell/oct-icon";

export type GroupListRow = {
  id: string;
  slug: string;
  name: string;
  interest: string;
  active: boolean;
  memberCount: number;
  role: string | null;
};

export function GroupsList({
  groups,
  selectedSlug,
  className = "",
}: {
  groups: GroupListRow[];
  selectedSlug: string | null;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return groups;
    return groups.filter((group) =>
      [group.name, group.interest, interestLabel(group.interest) ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [groups, query]);

  return (
    <aside
      aria-label="Groups list"
      className={`min-h-0 w-full shrink-0 flex-col border-r border-[var(--line)] bg-black md:flex md:w-[340px] ${className}`}
    >
      <div className="shrink-0 px-3 pb-2.5 pt-3">
        <div className="flex items-center gap-2.5">
          <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center">
            <span className="oct oct-frame absolute inset-0 bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800" />
            <span className="oct absolute bg-[#17171a]" style={{ inset: 1.5 }} />
            <Users size={18} className="relative z-10 text-zinc-100" aria-hidden />
          </span>
          <h1 className="min-w-0 flex-1 truncate text-[22px] font-bold tracking-tight text-white">
            Groups
          </h1>
          <Link
            href="/groups/new"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12px] font-bold text-zinc-950 transition hover:bg-zinc-200"
          >
            <Plus size={14} aria-hidden /> Create group
          </Link>
        </div>
        <label className="mt-3 flex h-10 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5">
          <Search size={15} className="shrink-0 text-[var(--muted)]" aria-hidden />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your groups"
            aria-label="Search your groups"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-[var(--muted)]"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-5 text-center">
            <Users size={22} className="mx-auto text-zinc-500" aria-hidden />
            <p className="mt-2 text-[13px] font-bold text-zinc-200">
              {groups.length === 0 ? "No groups yet" : "No matching groups"}
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-zinc-500">
              {groups.length === 0
                ? "Create a room, invite people and start a signal."
                : "Try another name or interest."}
            </p>
            {groups.length === 0 ? (
              <Link
                href="/groups/new"
                className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-[12px] font-bold text-zinc-950 hover:bg-zinc-200"
              >
                Create the first group
              </Link>
            ) : null}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {filtered.map((group) => {
              const active = group.slug === selectedSlug;
              const interest = interestLabel(group.interest) ?? group.interest;
              return (
                <li key={group.id}>
                  <Link
                    href={`/groups?group=${encodeURIComponent(group.slug)}`}
                    scroll={false}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-[18px] border p-2.5 transition ${
                      active
                        ? "border-white/35 bg-[var(--surface-3)] shadow-[0_8px_24px_rgba(0,0,0,.35)]"
                        : "border-transparent bg-[var(--surface-2)] hover:border-[var(--line)] hover:bg-[#141416]"
                    }`}
                  >
                    <OctIcon size={42}>
                      <Users size={19} aria-hidden />
                    </OctIcon>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="min-w-0 flex-1 truncate text-[14px] font-bold text-white">
                          {group.name}
                        </p>
                        {group.role ? (
                          <span className="shrink-0 rounded-full bg-black/40 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-zinc-400">
                            {group.role === "leader" ? "Admin" : "Member"}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-[12px] text-zinc-400">
                        {interest}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                        {group.memberCount} member{group.memberCount === 1 ? "" : "s"}
                        {group.active ? "" : " · forming"}
                      </p>
                    </div>
                    <MoreHorizontal size={16} className="shrink-0 text-zinc-500" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
