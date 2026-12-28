"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  Info,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { interestLabel } from "@/lib/domain";
import { leaveGroup } from "@/lib/actions/groups";
import { OctIcon } from "@/components/shell/oct-icon";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { MessagesMenuItem } from "@/components/messages/messages-ui";

export type GroupListRow = {
  id: string;
  slug: string;
  name: string;
  interest: string;
  active: boolean;
  memberCount: number;
  role: string | null;
  lastRoomEmoji?: string | null;
  lastRoomName?: string | null;
  lastBody?: string | null;
  lastSender?: string | null;
  totalUnread?: number;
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
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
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

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2200);
  };

  const copyLink = async (group: GroupListRow) => {
    const url = `${window.location.origin}/groups?group=${encodeURIComponent(group.slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      showNotice("Group link copied");
    } catch {
      showNotice("Could not copy link");
    }
  };

  const handleLeave = async (group: GroupListRow) => {
    if (!group.role || group.role === "leader" || busyId) return;
    if (!window.confirm(`Leave ${group.name}?`)) return;
    setBusyId(group.id);
    try {
      const formData = new FormData();
      formData.set("group_id", group.id);
      const result = await leaveGroup({}, formData);
      if (result?.error) {
        showNotice(result.error);
        return;
      }
      showNotice(`Left ${group.name}`);
      router.refresh();
    } catch (error) {
      // Server action redirects on success; rethrow the redirect control flow.
      const digest =
        error && typeof error === "object" && "digest" in error
          ? String((error as { digest?: unknown }).digest ?? "")
          : "";
      if (/NEXT_REDIRECT/.test(digest) || (error instanceof Error && /NEXT_REDIRECT/.test(error.message))) {
        throw error;
      }
      showNotice("Could not leave this group.");
    } finally {
      setBusyId(null);
    }
  };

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
              const menuOpen = openMenu === group.id;
              return (
                <li key={group.id} className="relative">
                  <div
                    className={`flex items-center gap-2 rounded-[18px] border p-1.5 pr-2.5 transition ${
                      active
                        ? "border-white/35 bg-[var(--surface-3)] shadow-[0_8px_24px_rgba(0,0,0,.35)]"
                        : "border-transparent bg-[var(--surface-2)] hover:border-[var(--line)] hover:bg-[#141416]"
                    }`}
                  >
                    <Link
                      href={`/groups?group=${encodeURIComponent(group.slug)}`}
                      scroll={false}
                      aria-current={active ? "page" : undefined}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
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
                          <span className="text-zinc-600"> · </span>
                          {group.memberCount} member{group.memberCount === 1 ? "" : "s"}
                          {group.active ? "" : " · forming"}
                        </p>
                        <p className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-[11px] text-zinc-500">
                          <span className="shrink-0 font-semibold text-zinc-300">
                            {group.lastRoomEmoji ?? "💬"} {group.lastRoomName ?? "Main"}
                          </span>
                          {group.lastBody || group.lastSender ? (
                            <>
                              <span className="shrink-0 text-zinc-600">·</span>
                              <span className="truncate">
                                {group.lastSender &&
                                group.lastBody?.trim() &&
                                !group.lastBody.trim().startsWith(group.lastSender)
                                  ? `${group.lastSender}: `
                                  : ""}
                                {group.lastBody?.trim() || "Attachment"}
                              </span>
                            </>
                          ) : (
                            <span className="truncate text-zinc-600">No messages yet</span>
                          )}
                        </p>
                      </div>
                    </Link>
                    {(group.totalUnread ?? 0) > 0 ? (
                      <span
                        aria-label={`${group.totalUnread} unread`}
                        className={`inline-flex h-[21px] min-w-[21px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold leading-none ${
                          active ? "bg-zinc-950 text-white" : "bg-white text-zinc-950"
                        }`}
                      >
                        {(group.totalUnread ?? 0) > 99 ? "99+" : group.totalUnread}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Group actions for ${group.name}`}
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      onClick={() =>
                        setOpenMenu((current) =>
                          current === group.id ? null : group.id,
                        )
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                    >
                      <MoreHorizontal size={16} aria-hidden />
                    </button>
                    {menuOpen ? (
                      <AnchoredMenu
                        label={`${group.name} actions`}
                        className="right-0 top-[calc(100%+4px)] w-56"
                        onClose={() => setOpenMenu(null)}
                      >
                        <MessagesMenuItem
                          label="Open group chat"
                          icon={<MessageCircle size={16} aria-hidden />}
                          onClick={() => {
                            setOpenMenu(null);
                            router.push(`/groups?group=${encodeURIComponent(group.slug)}`);
                          }}
                        />
                        <MessagesMenuItem
                          label="View group page"
                          icon={<Info size={16} aria-hidden />}
                          onClick={() => {
                            setOpenMenu(null);
                            router.push(`/groups/${encodeURIComponent(group.slug)}`);
                          }}
                        />
                        <MessagesMenuItem
                          label="Copy group link"
                          icon={<Copy size={16} aria-hidden />}
                          onClick={() => {
                            setOpenMenu(null);
                            void copyLink(group);
                          }}
                        />
                        {group.role && group.role !== "leader" ? (
                          <>
                            <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
                            <MessagesMenuItem
                              label={busyId === group.id ? "Leaving\u2026" : "Leave group"}
                              icon={<LogOut size={16} aria-hidden />}
                              danger
                              onClick={() => {
                                setOpenMenu(null);
                                void handleLeave(group);
                              }}
                            />
                          </>
                        ) : null}
                      </AnchoredMenu>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {notice ? (
        <p
          role="status"
          className="mx-3 mb-3 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-center text-[12px] font-semibold text-zinc-200"
        >
          {notice}
        </p>
      ) : null}
    </aside>
  );
}
