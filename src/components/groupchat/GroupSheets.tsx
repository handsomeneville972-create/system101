"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  Flag,
  MessageCircle,
  Pencil,
  Search,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  Avatar,
  GroupAvatar,
  fmtMembers,
  joinRequestsOf,
  ownAvatar,
  pendingJoinRequests,
  people,
  roleOf,
  withJoinRequests,
  type Book,
  type GroupFull,
  type Person,
  type Role,
} from "./GroupChat";

function ModalFrame({
  title,
  onClose,
  children,
  maxWidth = "max-w-[580px]",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fade-in fixed inset-0 z-[85] overflow-y-auto bg-black/65 px-3 py-6 backdrop-blur-xl"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex min-h-full items-center justify-center">
        <div
          className={cn(
            "sheet-in flex max-h-[calc(100dvh-3rem)] w-full flex-col overflow-hidden rounded-[24px] border border-[var(--line-strong)] bg-[#141416]/95 shadow-2xl",
            maxWidth
          )}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex shrink-0 items-center gap-3 border-b border-[var(--line)] px-5 py-4">
            <h2 className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="chat-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

const FIELD =
  "w-full rounded-[12px] border border-[var(--line-strong)] bg-[#101010] px-3.5 py-2.5 text-[14px] text-white outline-none transition focus:border-zinc-400";
const LABEL =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]";
const PILL_BTN =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-not-allowed disabled:opacity-45";

function personOf(memberId: string, role?: Role) {
  if (memberId === "captain") {
    return {
      id: "captain",
      name: "Captain Levi",
      handle: "@captainlevi",
      avatar: ownAvatar,
      note: role ?? "Owner",
    };
  }
  const base = people[memberId] ?? {
    id: memberId,
    name: memberId,
    handle: `@${memberId}`,
    avatar: ownAvatar,
    note: role ?? "Member",
  };
  return { ...base, note: role ?? base.note };
}

type ManageTab = "profile" | "general" | "members" | "requests" | "ownership";

export function GroupManageSheet({
  group,
  mode,
  focus,
  onClose,
  onUpdateGroup,
  onEnterGroup,
}: {
  group: GroupFull;
  mode: "profile" | "settings";
  focus?: string;
  onClose: () => void;
  onUpdateGroup: (g: GroupFull, message?: string) => void;
  onEnterGroup: (id: string) => void;
}) {
  const role = roleOf(group);
  const isOwner = role === "Owner";
  const isManager = isOwner || role === "Admin";

  const initialTab = (): ManageTab => {
    if (focus === "gs-edit") return "general";
    if (focus === "gs-members") return "members";
    if (focus === "gs-join-requests") return "requests";
    if (focus === "gs-ownership") return "ownership";
    return mode === "settings" ? "general" : "profile";
  };
  const [tab, setTab] = useState<ManageTab>(initialTab);
  const [name, setName] = useState(group.name);
  const [desc, setDesc] = useState(group.desc);
  const [rules, setRules] = useState(group.rules);
  const [tags, setTags] = useState(group.tags);
  const [memberQuery, setMemberQuery] = useState("");

  const tabs: { id: ManageTab; label: string }[] = [
    { id: "profile", label: "Profile" },
    ...(isManager
      ? ([
          { id: "general", label: "Edit" },
          { id: "members", label: "Members" },
          { id: "requests", label: "Requests" },
        ] as { id: ManageTab; label: string }[])
      : []),
    ...(isOwner ? [{ id: "ownership", label: "Ownership" } as { id: ManageTab; label: string }] : []),
  ];

  const pending = pendingJoinRequests(group);
  const memberRows = group.members.map((member) => ({
    ...personOf(member.id, member.role),
    role: member.role,
  }));
  const filteredMembers = memberRows.filter((member) => {
    const query = memberQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      member.name.toLowerCase().includes(query) ||
      member.handle.toLowerCase().includes(query) ||
      member.id.toLowerCase().includes(query)
    );
  });

  const saveGeneral = () => {
    const nextName = name.trim();
    if (!nextName) return;
    onUpdateGroup(
      {
        ...group,
        name: nextName,
        desc: desc.trim(),
        rules: rules.trim(),
        tags: tags.trim(),
      },
      "Group profile updated"
    );
  };

  const toggleRole = (memberId: string, current: Role) => {
    const next: Role = current === "Admin" ? "Member" : "Admin";
    const person = personOf(memberId);
    onUpdateGroup(
      {
        ...group,
        members: group.members.map((member) =>
          member.id === memberId ? { ...member, role: next } : member
        ),
      },
      `${person.name} is now ${next}`
    );
  };

  const removeMember = (memberId: string) => {
    const person = personOf(memberId);
    onUpdateGroup(
      {
        ...group,
        members: group.members.filter((member) => member.id !== memberId),
        memberCount: Math.max(0, group.memberCount - 1),
        online: Math.max(0, group.online - 1),
      },
      `${person.name} removed from ${group.name}`
    );
  };

  const decideRequest = (requestId: string, approve: boolean) => {
    const current = joinRequestsOf(group);
    const target = current.find((request) => request.id === requestId);
    if (!target) return;
    const requests = current.map((request) =>
      request.id === requestId
        ? { ...request, status: approve ? ("approved" as const) : ("declined" as const) }
        : request
    );
    let next = withJoinRequests(group, requests);
    if (approve && !next.members.some((member) => member.id === target.requesterId)) {
      next = {
        ...next,
        members: [...next.members, { id: target.requesterId, role: "Member" }],
        memberCount: next.memberCount + 1,
        online: next.online + 1,
      };
    }
    const person = personOf(target.requesterId);
    onUpdateGroup(
      next,
      approve
        ? `${person.name} added to ${group.name}`
        : `Request from ${person.name} declined`
    );
  };

  const transferOwnership = (memberId: string) => {
    const person = personOf(memberId);
    onUpdateGroup(
      {
        ...group,
        ownerId: memberId,
        members: group.members.map((member) =>
          member.id === memberId
            ? { ...member, role: "Owner" }
            : member.id === "captain"
              ? { ...member, role: "Admin" }
              : member
        ),
      },
      `${person.name} is now the owner of ${group.name}`
    );
    onClose();
  };

  const title =
    tab === "profile"
      ? group.name
      : tab === "general"
        ? `Edit ${group.name}`
        : tab === "members"
          ? `${group.name} members`
          : tab === "requests"
            ? `Join requests · ${group.name}`
            : `Assign new owner · ${group.name}`;

  return (
    <ModalFrame title={title} onClose={onClose} maxWidth="max-w-[620px]">
      {tabs.length > 1 ? (
        <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Group sections">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "min-h-[38px] rounded-full border px-3.5 text-[12.5px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                tab === item.id
                  ? "border-white/70 bg-white text-zinc-950"
                  : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--silver)] hover:bg-[var(--surface-3)] hover:text-white"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {tab === "profile" ? (
        <div>
          <div className="flex flex-col items-center text-center">
            <GroupAvatar group={group} size={76} />
            <h3 className="mt-3 text-[19px] font-bold tracking-tight">{group.name}</h3>
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">
              {group.category} · {group.privacy} · {fmtMembers(group.memberCount)}
            </p>
            <p className="mt-3 max-w-[440px] text-[14px] leading-relaxed text-[var(--silver)]">
              {group.desc}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-[var(--silver)]">
                <Users size={12} aria-hidden="true" /> {group.online} online
              </span>
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-[var(--silver)]">
                Created {group.created}
              </span>
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-[var(--silver)]">
                {group.approval ? "Approval required" : "Open to join"}
              </span>
            </div>
          </div>
          <div className="mt-5">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
              Group rules
            </h4>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--silver)]">
              {group.rules || "No rules set."}
            </p>
          </div>
          {group.tags ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {group.tags.split(/\s+/).filter(Boolean).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-semibold text-[var(--silver)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterGroup(group.id);
              }}
              className={cn(PILL_BTN, "bg-white text-zinc-950 hover:bg-zinc-200")}
            >
              <MessageCircle size={15} aria-hidden="true" /> Open chat
            </button>
            {isManager ? (
              <button
                type="button"
                onClick={() => setTab("general")}
                className={cn(
                  PILL_BTN,
                  "border border-[var(--line-strong)] bg-[var(--surface-3)] text-zinc-100 hover:bg-zinc-700"
                )}
              >
                <Pencil size={15} aria-hidden="true" /> Group settings
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "general" ? (
        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="gc-manage-name" className={LABEL}>Group name</label>
            <input
              id="gc-manage-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor="gc-manage-desc" className={LABEL}>Description</label>
            <textarea
              id="gc-manage-desc"
              value={desc}
              onChange={(event) => setDesc(event.target.value)}
              rows={3}
              maxLength={400}
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor="gc-manage-rules" className={LABEL}>Rules</label>
            <textarea
              id="gc-manage-rules"
              value={rules}
              onChange={(event) => setRules(event.target.value)}
              rows={3}
              maxLength={600}
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor="gc-manage-tags" className={LABEL}>Tags</label>
            <input
              id="gc-manage-tags"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              maxLength={120}
              className={FIELD}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!name.trim()}
              onClick={saveGeneral}
              className={cn(PILL_BTN, "bg-white text-zinc-950 hover:bg-zinc-200")}
            >
              <Check size={15} aria-hidden="true" /> Save changes
            </button>
            <button
              type="button"
              onClick={onClose}
              className={cn(
                PILL_BTN,
                "border border-[var(--line-strong)] bg-[var(--surface-3)] text-zinc-100 hover:bg-zinc-700"
              )}
            >
              Close
            </button>
          </div>
        </div>
      ) : null}

      {tab === "members" ? (
        <div>
          <label className="mb-3 flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5">
            <Search size={15} className="shrink-0 text-[var(--muted)]" aria-hidden="true" />
            <input
              value={memberQuery}
              onChange={(event) => setMemberQuery(event.target.value)}
              placeholder="Search members"
              aria-label="Search members"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-[var(--muted)]"
            />
          </label>
          <ul className="flex flex-col gap-1">
            {filteredMembers.map((member) => {
              const isSelf = member.id === "captain";
              return (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-2"
                >
                  <Avatar src={member.avatar} name={member.name} size={40} profile={false} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-white">
                      {member.name}
                      {isSelf ? " (you)" : ""}
                    </span>
                    <span className="block truncate text-[12px] text-[var(--muted)]">
                      {member.handle} · {member.role}
                    </span>
                  </span>
                  {isManager && !isSelf ? (
                    <span className="flex shrink-0 items-center gap-1.5">
                      {isOwner ? (
                        <button
                          type="button"
                          onClick={() => toggleRole(member.id, member.role)}
                          className="min-h-[36px] rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3 text-[12px] font-semibold text-zinc-100 transition hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                        >
                          {member.role === "Admin" ? "Make member" : "Make admin"}
                        </button>
                      ) : null}
                      {member.role !== "Owner" ? (
                        <button
                          type="button"
                          onClick={() => removeMember(member.id)}
                          aria-label={`Remove ${member.name}`}
                          title="Remove member"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-black/30 text-[var(--silver)] transition hover:border-red-400/50 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  ) : (
                    <span className="rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-bold text-[var(--silver)]">
                      {member.role}
                    </span>
                  )}
                </li>
              );
            })}
            {filteredMembers.length === 0 ? (
              <li className="py-6 text-center text-[13px] text-[var(--muted)]">
                No members match that search.
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}

      {tab === "requests" ? (
        <div>
          {pending.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-8 text-center text-[13px] text-[var(--muted)]">
              No pending join requests.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {pending.map((request) => {
                const person = personOf(request.requesterId);
                return (
                  <li
                    key={request.id}
                    className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar src={person.avatar} name={person.name} size={40} profile={false} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold text-white">
                          {person.name}
                        </span>
                        <span className="block truncate text-[12px] text-[var(--muted)]">
                          {person.handle} · {request.time}
                        </span>
                      </span>
                    </div>
                    {request.note ? (
                      <p className="mt-2 rounded-xl border border-[var(--line)] bg-black/25 px-3 py-2 text-[13px] leading-relaxed text-[var(--silver)]">
                        {request.note}
                      </p>
                    ) : null}
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => decideRequest(request.id, true)}
                        className={cn(PILL_BTN, "min-h-[40px] flex-1 bg-white text-zinc-950 hover:bg-zinc-200")}
                      >
                        <Check size={15} aria-hidden="true" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => decideRequest(request.id, false)}
                        className={cn(
                          PILL_BTN,
                          "min-h-[40px] flex-1 border border-[var(--line-strong)] bg-[var(--surface-3)] text-zinc-100 hover:bg-zinc-700"
                        )}
                      >
                        Decline
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {tab === "ownership" ? (
        <div>
          <p className="mb-3 text-[13px] leading-relaxed text-[var(--silver)]">
            Ownership moves to the member you choose. You become an Admin and keep access to
            member and join-request management.
          </p>
          <ul className="flex flex-col gap-1">
            {memberRows
              .filter((member) => member.id !== "captain" && member.role !== "Owner")
              .map((member) => (
                <li
                  key={member.id}
                  className="flex items-center gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-2"
                >
                  <Avatar src={member.avatar} name={member.name} size={40} profile={false} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-white">
                      {member.name}
                    </span>
                    <span className="block truncate text-[12px] text-[var(--muted)]">
                      {member.handle} · {member.role}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => transferOwnership(member.id)}
                    className="min-h-[38px] shrink-0 rounded-full bg-white px-3.5 text-[12px] font-bold text-zinc-950 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  >
                    Make owner
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ) : null}
    </ModalFrame>
  );
}

export type ProfileSheetPerson = Person & {
  role?: Role;
  isSelf?: boolean;
};

export function MemberProfileSheet({
  person,
  networked,
  onClose,
  onMessage,
  onToggleNetwork,
  onOpenOwnProfile,
}: {
  person: ProfileSheetPerson;
  networked: boolean;
  onClose: () => void;
  onMessage: (person: Person) => void;
  onToggleNetwork: (person: Person) => void;
  onOpenOwnProfile: () => void;
}) {
  return (
    <ModalFrame title="Profile" onClose={onClose} maxWidth="max-w-[380px]">
      <div className="flex flex-col items-center text-center">
        <Avatar src={person.avatar} name={person.name} size={76} profile={false} />
        <h3 className="mt-3 text-[19px] font-bold tracking-tight">{person.name}</h3>
        <p className="text-[13px] text-[var(--muted)]">{person.handle}</p>
        {person.role ? (
          <span className="mt-2 rounded-full bg-[var(--surface-3)] px-2.5 py-1 text-[11px] font-bold text-[var(--silver)]">
            {person.role}
          </span>
        ) : null}
        {person.note ? (
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--silver)]">{person.note}</p>
        ) : null}
        <div className="mt-5 flex w-full flex-col gap-2">
          {person.isSelf ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOwnProfile();
              }}
              className={cn(PILL_BTN, "w-full bg-white text-zinc-950 hover:bg-zinc-200")}
            >
              <UserRound size={15} aria-hidden="true" /> Open my profile
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMessage(person);
                }}
                className={cn(PILL_BTN, "w-full bg-white text-zinc-950 hover:bg-zinc-200")}
              >
                <MessageCircle size={15} aria-hidden="true" /> Message
              </button>
              <button
                type="button"
                onClick={() => onToggleNetwork(person)}
                className={cn(
                  PILL_BTN,
                  "w-full border border-[var(--line-strong)] bg-[var(--surface-3)] text-zinc-100 hover:bg-zinc-700"
                )}
              >
                <Users size={15} aria-hidden="true" />
                {networked ? "Networked" : "Network"}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className={cn(
              PILL_BTN,
              "w-full border border-[var(--line)] bg-transparent text-[var(--silver)] hover:bg-[var(--surface-3)] hover:text-white"
            )}
          >
            Close
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function BookSummarySheet({
  book,
  cover,
  onClose,
  onBrowse,
}: {
  book: Book;
  cover: (book: Book, height?: number) => ReactNode;
  onClose: () => void;
  onBrowse: () => void;
}) {
  return (
    <ModalFrame title={book.title} onClose={onClose} maxWidth="max-w-[520px]">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="w-full shrink-0 sm:w-[170px]">{cover(book, 180)}</div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[18px] font-bold tracking-tight">{book.title}</h3>
          <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
            {book.author}
          </p>
          <div className="mt-2 flex items-center gap-2 text-[12px] text-[var(--silver)]">
            <span className="inline-flex items-center gap-1">
              <Flag size={12} aria-hidden="true" /> {book.rating.toFixed(1)}
            </span>
            <span>·</span>
            <span>{book.price}</span>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-[var(--silver)]">
            {book.summary}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onBrowse();
              }}
              className={cn(PILL_BTN, "bg-white text-zinc-950 hover:bg-zinc-200")}
            >
              Browse Ebooku
            </button>
            <button
              type="button"
              onClick={onClose}
              className={cn(
                PILL_BTN,
                "border border-[var(--line-strong)] bg-[var(--surface-3)] text-zinc-100 hover:bg-zinc-700"
              )}
            >
              Close
            </button>
          </div>
        </div>
      </div>
      {book.reviews.length > 0 ? (
        <div className="mt-5 border-t border-[var(--line)] pt-4">
          <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            Reader notes
          </h4>
          <ul className="mt-2 flex flex-col gap-2.5">
            {book.reviews.map((review) => (
              <li
                key={`${review.name}-${review.text.slice(0, 12)}`}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-3"
              >
                <p className="text-[12px] font-bold text-white">{review.name}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--silver)]">
                  {review.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </ModalFrame>
  );
}
