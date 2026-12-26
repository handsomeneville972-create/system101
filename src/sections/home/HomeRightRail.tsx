"use client";

import {
  ArrowRight,
  BookOpen,
  ChevronsDown,
  ChevronsUp,
  Flag,
  Hash,
  LayoutGrid,
  LogOut,
  MessageCircle,
  MessagesSquare,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Pin,
  Star,
  Trash2,
  UserRound,
  Users,
  VolumeX,
} from "lucide-react";
import { LinkifiedText } from "@/components/ui/linkified-text";
import {
  Avatar,
  BulbIcon,
  CommunityAppCard,
  MenuItem,
  MenuShell,
  OnlineWeb,
  OctIcon,
  SectionHeader,
  ShelfGroupAvatar,
  WebGraphic,
  bookCover,
  isActiveNow,
  presenceText,
  useNow,
} from "./homeShared";
import {
  GROUP_META,
  HOME_DEFAULTS,
  HOME_STATS,
  SHOWN_APPS,
  SHOWN_BOOKS,
  SHOWN_GROUPS,
  SHOWN_SUGGY,
  networkStack,
  onlineMembers,
  people,
  suggested,
  trending,
  type Book,
  type CommunityApp,
  type Group,
  type GroupRole,
  type HomeProfileDetail,
  type HomeSection,
  type HomeSheetKind,
  type Person,
  type Suggy,
} from "./homeData";

export type HomeRightRailProps = {
  expanded: boolean;
  rightCollapsed: boolean;
  onToggleRightCollapsed: () => void;
  networked: Set<string>;
  onToggleNetwork: (person: Person) => void;
  onOpenProfile?: (detail: HomeProfileDetail) => void;
  onMessagePerson?: (personId: string) => void;
  onNavigate?: (section: HomeSection) => void;
  onOpenSheet?: (kind: HomeSheetKind) => void;
  onOpenApp?: (app: CommunityApp) => void;
  onOpenBook?: (book: Book) => void;
  onOpenGroup?: (group: Group) => void;
  onGroupAction?: (group: Group, action: string) => void;
  showToast: (message: string) => void;
  votes: Record<string, number>;
  onVote: (suggy: Suggy, dir: number) => void;
  rateFor: (suggy: Suggy) => number;
  joinedGroups: Set<string>;
  onToggleJoin: (group: Group) => void;
  openMenu: string | null;
  setOpenMenu: (value: string | null) => void;
};

function SuggyShelfCard({
  signal,
  vote,
  rate,
  onVote,
  showToast,
  onOpenProfile,
  onOpenGroup,
}: {
  signal: Suggy;
  vote: number;
  rate: number;
  onVote: (suggy: Suggy, dir: number) => void;
  showToast: (message: string) => void;
  onOpenProfile?: (detail: HomeProfileDetail) => void;
  onOpenGroup?: (group: Group) => void;
}) {
  const author = signal.author ? people[signal.author] : undefined;
  const group = SHOWN_GROUPS.find((item) => item.name === signal.group);
  return (
    <article className="card static-card flex flex-col p-4">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={`View ${signal.group} group profile`}
          title={`View ${signal.group}`}
          onClick={(event) => {
            event.stopPropagation();
            if (group) onOpenGroup?.(group);
          }}
          className="spin-hover inline-flex shrink-0 cursor-pointer rounded-full"
        >
          <OctIcon size={34}>
            <BulbIcon size={18} />
          </OctIcon>
        </button>
        <span className="text-[11px] font-bold tracking-[0.18em] text-[var(--silver)]">
          SUGGY
        </span>
        <span className="ml-auto flex min-w-0 items-center gap-1.5">
          {author ? (
            <Avatar
              src={author.avatar}
              name={author.name}
              size={24}
              handle={author.handle}
              note={author.note}
              onProfile={onOpenProfile}
            />
          ) : null}
          <span className="truncate text-[12px] text-[var(--muted)]">
            {author ? `${author.name} · ` : ""}
            {signal.group}
          </span>
        </span>
      </div>
      <h3 className="card-title mt-3 text-[16px] font-bold leading-snug tracking-tight [overflow-wrap:anywhere]">
        {signal.title}
      </h3>
      <p className="mt-1.5 flex-1 text-[14px] leading-relaxed text-[var(--silver)] [overflow-wrap:anywhere]">
        <LinkifiedText text={signal.desc} />
      </p>
      {signal.tags ? (
        <p className="mt-2 text-[13px] font-medium text-zinc-300">
          {signal.tags}
        </p>
      ) : null}
      <div className="card-stats mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-2.5 py-1 text-[12px] font-bold text-zinc-100">
          {rate}% pass rate
        </span>
        <span className="inline-flex items-center rounded-full border border-[var(--line-strong)] bg-black/40 p-0.5">
          <button
            type="button"
            aria-label={`Vote for ${signal.title}`}
            aria-pressed={vote === 1}
            onClick={() => onVote(signal, 1)}
            className={`inline-flex h-7 w-8 items-center justify-center rounded-full transition ${
              vote === 1
                ? "bg-white text-zinc-950"
                : "text-zinc-200 hover:bg-[var(--surface-3)]"
            }`}
          >
            <ChevronsUp size={16} strokeWidth={2.7} aria-hidden="true" />
          </button>
          <span className="px-1 text-[13px] font-semibold">Vote</span>
          <button
            type="button"
            aria-label={`Vote against ${signal.title}`}
            aria-pressed={vote === -1}
            onClick={() => onVote(signal, -1)}
            className={`inline-flex h-7 w-8 items-center justify-center rounded-full transition ${
              vote === -1
                ? "bg-white text-zinc-950"
                : "text-zinc-200 hover:bg-[var(--surface-3)]"
            }`}
          >
            <ChevronsDown size={16} strokeWidth={2.7} aria-hidden="true" />
          </button>
        </span>
        <button
          type="button"
          onClick={() =>
            showToast(`${signal.comments} comments on this signal`)
          }
          className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
        >
          <MessageCircle size={15} aria-hidden="true" /> {signal.comments}
        </button>
      </div>
    </article>
  );
}

function GroupShelfCard({
  group,
  joined,
  onToggleJoin,
  onOpenGroup,
  onGroupAction,
  openMenu,
  setOpenMenu,
}: {
  group: Group;
  joined: boolean;
  onToggleJoin: (group: Group) => void;
  onOpenGroup?: (group: Group) => void;
  onGroupAction?: (group: Group, action: string) => void;
  openMenu: string | null;
  setOpenMenu: (value: string | null) => void;
}) {
  const meta = GROUP_META[group.id];
  const role: GroupRole | null = joined ? meta?.role ?? null : null;
  const pending = meta?.pendingRequests ?? 0;
  const menuOpen = openMenu === `home-grp-${group.id}`;
  const close = () => setOpenMenu(null);
  const action = (label: string) => {
    close();
    onGroupAction?.(group, label);
  };
  const joinRequestsLabel = `Join requests${
    pending ? ` (${pending} pending)` : ""
  }`;
  return (
    <article className="card hover-card relative p-4">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          aria-label={`View ${group.name} group profile`}
          title={`View ${group.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onOpenGroup?.(group);
          }}
          className="spin-hover inline-flex shrink-0 cursor-pointer rounded-full"
        >
          <ShelfGroupAvatar group={group} size={46} />
        </button>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label={`More actions for ${group.name}`}
            aria-expanded={menuOpen}
            onClick={(event) => {
              event.stopPropagation();
              setOpenMenu(menuOpen ? null : `home-grp-${group.id}`);
            }}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
          >
            <MoreHorizontal size={19} aria-hidden="true" />
          </button>
          {menuOpen ? (
            <MenuShell
              label={`${group.name} actions`}
              className="right-0 top-[calc(100%+6px)] w-60"
            >
              <MenuItem
                label="View group"
                icon={<Users size={16} />}
                onClick={() => {
                  close();
                  onOpenGroup?.(group);
                }}
              />
              {joined ? (
                <MenuItem
                  label="Open chat"
                  icon={<MessagesSquare size={16} />}
                  onClick={() => action("Open chat")}
                />
              ) : (
                <MenuItem
                  label="Join group"
                  icon={<UserRound size={16} />}
                  onClick={() => {
                    close();
                    onToggleJoin(group);
                  }}
                />
              )}
              {joined ? (
                <>
                  <MenuItem
                    label={
                      meta?.muted
                        ? "Unmute notifications"
                        : "Mute notifications"
                    }
                    icon={<VolumeX size={16} />}
                    onClick={() =>
                      action(
                        meta?.muted
                          ? "Unmute notifications"
                          : "Mute notifications"
                      )
                    }
                  />
                  <MenuItem
                    label={meta?.pinnedGroup ? "Unpin group" : "Pin group"}
                    icon={<Pin size={16} />}
                    onClick={() =>
                      action(meta?.pinnedGroup ? "Unpin group" : "Pin group")
                    }
                  />
                </>
              ) : null}
              {(role === "Admin" || role === "Owner") ? (
                <>
                  <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
                  <MenuItem
                    label="Group settings"
                    icon={<Users size={16} />}
                    onClick={() => action("Group settings")}
                  />
                  <MenuItem
                    label={joinRequestsLabel}
                    icon={<UserRound size={16} />}
                    onClick={() => action(joinRequestsLabel)}
                  />
                  <MenuItem
                    label="Edit group profile"
                    icon={<Pencil size={16} />}
                    onClick={() => action("Edit group profile")}
                  />
                  <MenuItem
                    label="Manage members"
                    icon={<Users size={16} />}
                    onClick={() => action("Manage members")}
                  />
                </>
              ) : null}
              {role === "Owner" ? (
                <>
                  <MenuItem
                    label="Assign new owner"
                    icon={<UserRound size={16} />}
                    onClick={() => action("Assign new owner")}
                  />
                  <MenuItem
                    label="Delete group"
                    icon={<Trash2 size={16} />}
                    danger
                    onClick={() => action("Delete group")}
                  />
                </>
              ) : null}
              <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
              <MenuItem
                label="Report group"
                icon={<Flag size={16} />}
                danger
                onClick={() => action("Report group")}
              />
              {joined ? (
                <MenuItem
                  label="Leave group"
                  icon={<LogOut size={16} />}
                  danger
                  onClick={() => action("Leave group")}
                />
              ) : null}
            </MenuShell>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onOpenGroup?.(group)}
        className="card-title mt-3 block w-full text-left text-[16px] font-bold tracking-tight"
      >
        {group.name}
      </button>
      <p className="mt-0.5 text-[13px] text-[var(--muted)]">{group.members}</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--silver)]">
        <LinkifiedText text={group.blurb} />
      </p>
      <p className="card-stats mt-3 flex items-center gap-1.5 text-[13px] text-[var(--silver)]">
        <Users size={15} aria-hidden="true" />
        <OnlineWeb size={15} />
        <span>{group.online} online</span>
      </p>
      <button
        type="button"
        aria-pressed={joined}
        onClick={() => onToggleJoin(group)}
        className={`mt-3.5 w-full rounded-full py-2 text-[14px] font-bold transition ${
          joined
            ? "border border-[var(--line-strong)] bg-[var(--surface-3)] text-[var(--silver)]"
            : "bg-white text-zinc-950 hover:bg-zinc-200"
        }`}
      >
        {joined ? "Joined" : "Join"}
      </button>
      <button
        type="button"
        aria-label={`View group ${group.name}`}
        onClick={() => onOpenGroup?.(group)}
        className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 text-[14px] font-bold text-zinc-100 transition hover:bg-zinc-700"
      >
        View group{" "}
        <ArrowRight size={14} className="cta-arrow" aria-hidden="true" />
      </button>
    </article>
  );
}

export function HomeRightRail({
  expanded,
  rightCollapsed,
  onToggleRightCollapsed,
  networked,
  onToggleNetwork,
  onOpenProfile,
  onMessagePerson,
  onNavigate,
  onOpenSheet,
  onOpenApp,
  onOpenBook,
  onOpenGroup,
  onGroupAction,
  showToast,
  votes,
  onVote,
  rateFor,
  joinedGroups,
  onToggleJoin,
  openMenu,
  setOpenMenu,
}: HomeRightRailProps) {
  const now = useNow();
  return (
    <aside
      aria-label="Your web"
      className={`mx-auto w-full shrink-0 pb-8 transition-[width] duration-300 lg:mx-0 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:py-5 lg:pr-1 ${
        rightCollapsed
          ? "max-w-[680px] lg:w-[64px]"
          : expanded
            ? "max-w-[680px] lg:w-[308px]"
            : "max-w-[940px] lg:w-[336px]"
      }`}
    >
      {rightCollapsed ? (
        <div className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2 py-2 lg:flex-col lg:rounded-[24px] lg:px-0 lg:py-3">
          <button
            type="button"
            onClick={onToggleRightCollapsed}
            aria-label="Expand network panel"
            title="Expand network panel"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)]"
          >
            <PanelRightOpen size={18} aria-hidden="true" />
          </button>
          <span className="spin-hover inline-flex">
            <OctIcon size={38}>
              <WebGraphic size={24} />
            </OctIcon>
          </span>
          <span className="inline-flex items-center gap-1.5 px-1 text-[13px] text-[var(--silver)]">
            <Users size={15} aria-hidden="true" />
            <OnlineWeb size={14} /> {HOME_STATS.onlineCount}
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-4 pr-0.5">
          <div className="flex items-center px-1 pt-1 lg:pt-0">
            <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
              Your web
            </span>
            <button
              type="button"
              onClick={onToggleRightCollapsed}
              aria-label="Collapse network panel"
              title="Collapse network panel"
              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
            >
              <PanelRightClose size={17} aria-hidden="true" />
            </button>
          </div>

          {/* Opaque rail base: keeps the right-corner honeycomb only in the
              outer gutters/header so it never draws under rail copy or cards. */}
          <div className="flex flex-col gap-4 bg-[var(--bg)]">
          <section
            className="card relative overflow-hidden p-5"
            aria-label="Network"
          >
            <WebGraphic
              size={190}
              className="absolute -right-12 -top-12 opacity-50"
            />
            <div className="relative">
              <h2 className="text-[19px] font-bold tracking-tight">Network</h2>
              <p className="mt-1 text-[14px] text-[var(--silver)]">
                <span className="font-bold text-white">
                  {HOME_STATS.networkingCount.toLocaleString()}
                </span>{" "}
                signals connected
              </p>
              <div className="mt-4 flex items-center gap-2">
                {networkStack.map((person, index) => (
                  <span key={person.id} className={index > 0 ? "-ml-3" : ""}>
                    <Avatar
                      src={person.avatar}
                      name={person.name}
                      size={34}
                      handle={person.handle}
                      note={person.note}
                      onProfile={onOpenProfile}
                    />
                  </span>
                ))}
                <span className="ml-1 text-[12px] font-semibold text-[var(--muted)]">
                  {HOME_STATS.webGrowthLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenSheet?.("network")}
                className="mt-4 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
              >
                Open Network
              </button>
            </div>
          </section>

          {HOME_DEFAULTS.showSuggested ? (
            <section className="card p-5" aria-label="Suggested to network">
              <h2 className="text-[16px] font-bold tracking-tight">
                Suggested to network
              </h2>
              <ul className="mt-3 flex flex-col gap-3.5">
                {suggested.map((person) => {
                  const isOn = networked.has(person.id);
                  return (
                    <li key={person.id} className="flex items-center gap-3">
                      <Avatar
                        src={person.avatar}
                        name={person.name}
                        size={42}
                        handle={person.handle}
                        note={person.note}
                        onProfile={onOpenProfile}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-bold leading-tight">
                          {person.name}
                        </p>
                        <p className="truncate text-[12px] text-[var(--muted)]">
                          {person.handle} · {person.note}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-pressed={isOn}
                        onClick={() => onToggleNetwork(person)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${
                          isOn
                            ? "border border-[var(--line-strong)] bg-[var(--surface-3)] text-[var(--silver)]"
                            : "bg-white text-zinc-950 hover:bg-zinc-200"
                        }`}
                      >
                        {isOn ? "Networked" : "Network"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section className="card p-5" aria-label="Online members">
            <h2 className="flex items-center gap-1.5 text-[16px] font-bold tracking-tight">
              <Users size={17} aria-hidden="true" />
              <OnlineWeb size={16} />
              Online members
              <span className="ml-auto text-[13px] font-semibold text-[var(--muted)]">
                {HOME_STATS.onlineCount}
              </span>
            </h2>
            <ul className="mt-3 flex flex-col gap-3.5">
              {onlineMembers.map((person) => {
                const presence = presenceText(person.id, now);
                return (
                  <li
                    key={person.id}
                    title={presence ?? undefined}
                    data-presence={presence ?? "hidden"}
                    className="flex w-full items-center gap-3 rounded-2xl transition hover:bg-[var(--surface-3)]"
                  >
                    <Avatar
                      src={person.avatar}
                      name={person.name}
                      size={40}
                      badge={isActiveNow(person.id)}
                      handle={person.handle}
                      note={person.note}
                      onProfile={onOpenProfile}
                    />
                    <button
                      type="button"
                      onClick={() => onMessagePerson?.(person.id)}
                      aria-label={`Message ${person.name}`}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="min-w-0 flex-1 py-1">
                        <span className="block truncate text-[14px] font-bold leading-tight">
                          {person.name}
                        </span>
                        <span className="block truncate text-[12px] text-[var(--muted)]">
                          {person.handle}
                        </span>
                        <span className="sr-only">
                          {presence ? `. ${presence}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {HOME_DEFAULTS.showTrending ? (
            <section className="card p-5" aria-label="Trending hashtags">
              <h2 className="text-[16px] font-bold tracking-tight">
                Trending in the web
              </h2>
              <ul className="mt-2">
                {trending.map((item) => (
                  <li key={item.tag}>
                    <button
                      type="button"
                      onClick={() => onNavigate?.("suggy")}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-[var(--surface-3)]"
                    >
                      <span className="spin-hover inline-flex">
                        <OctIcon size={30}>
                          <Hash size={14} aria-hidden="true" />
                        </OctIcon>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold leading-tight">
                          {item.tag}
                        </span>
                        <span className="block text-[12px] text-[var(--muted)]">
                          {item.count}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {HOME_DEFAULTS.shelfSuggy && SHOWN_SUGGY.length > 0 ? (
            <section aria-label="Suggy showcase">
              <SectionHeader
                icon={<BulbIcon size={19} />}
                title="Suggy"
                subtitle="Passed signals only"
                onViewAll={() => onNavigate?.("suggy")}
              />
              <div className="flex flex-col gap-3">
                {SHOWN_SUGGY.map((signal) => (
                  <SuggyShelfCard
                    key={signal.id}
                    signal={signal}
                    vote={votes[signal.id] ?? 0}
                    rate={rateFor(signal)}
                    onVote={onVote}
                    showToast={showToast}
                    onOpenProfile={onOpenProfile}
                    onOpenGroup={onOpenGroup}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {HOME_DEFAULTS.shelfApps && SHOWN_APPS.length > 0 ? (
            <section aria-label="Apps showcase">
              <SectionHeader
                icon={<LayoutGrid size={19} aria-hidden="true" />}
                title="Apps"
                subtitle="Uploaded by community members"
                onViewAll={() => onNavigate?.("apps")}
              />
              <div className="flex flex-col gap-3">
                {SHOWN_APPS.map((app) => (
                  <CommunityAppCard
                    key={app.id}
                    app={app}
                    onView={(item) => onOpenApp?.(item)}
                    onProfile={onOpenProfile}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {HOME_DEFAULTS.shelfBooks && SHOWN_BOOKS.length > 0 ? (
            <section aria-label="Books showcase">
              <SectionHeader
                icon={<BookOpen size={19} aria-hidden="true" />}
                title="Books on Ebooku"
                subtitle="From authors in your network"
                onViewAll={() => onNavigate?.("ebooku")}
              />
              <div className="flex flex-col gap-3">
                {SHOWN_BOOKS.map((book) => (
                  <article key={book.id} className="card p-3">
                    {bookCover(book)}
                    <div className="mt-3 flex items-center gap-1 text-[13px] font-semibold">
                      <Star
                        size={14}
                        className="fill-white text-white"
                        aria-hidden="true"
                      />{" "}
                      {book.rating.toFixed(1)}
                      <span className="ml-auto text-[13px] font-bold">
                        {book.price}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenBook?.(book)}
                      className="mt-2.5 w-full rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] py-2 text-[13px] font-bold transition hover:bg-zinc-700"
                    >
                      Summary
                    </button>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {HOME_DEFAULTS.shelfGroups && SHOWN_GROUPS.length > 0 ? (
            <section aria-label="Groups showcase">
              <SectionHeader
                icon={<Users size={19} aria-hidden="true" />}
                title="Groups for you"
                subtitle="From your network interests"
                onViewAll={() => onNavigate?.("findem")}
              />
              <div className="flex flex-col gap-3">
                {SHOWN_GROUPS.map((group) => (
                  <GroupShelfCard
                    key={group.id}
                    group={group}
                    joined={joinedGroups.has(group.id)}
                    onToggleJoin={onToggleJoin}
                    onOpenGroup={onOpenGroup}
                    onGroupAction={onGroupAction}
                    openMenu={openMenu}
                    setOpenMenu={setOpenMenu}
                  />
                ))}
              </div>
            </section>
          ) : null}
          </div>
        </div>
      )}
    </aside>
  );
}
