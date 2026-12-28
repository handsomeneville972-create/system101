"use client";

import { Bookmark, Plus, Star, Users } from "lucide-react";
import type {
  GroupChatMember,
  GroupChatSignal,
  GroupShelfBook,
} from "@/lib/data/group-chat";
import { SignalCard } from "./SignalCard";
import {
  BookCover,
  EmptyWeb,
  OctAvatar,
  OnlineWeb,
  SpiderWeb,
  signalHasEnded,
} from "./group-ui";

function roleLabel(role: string): string {
  return role.replace(/[_-]+/g, " ").trim() || "member";
}

function isAdminRole(role: string): boolean {
  const value = role.toLowerCase();
  return value === "leader" || value === "admin" || value === "owner";
}

const HEADING_CLS =
  "mb-3 px-0.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#a3a3a3]";

/* ---------------------------------------------------------------------- */
/* Suggy                                                                   */
/* ---------------------------------------------------------------------- */

function signalMatches(signal: GroupChatSignal, query: string): boolean {
  if (!query) return true;
  return [signal.title, signal.body, signal.authorName, signal.hashtags.join(" ")]
    .join(" ")
    .toLowerCase()
    .includes(query);
}

export function SuggySection({
  signals,
  now,
  query,
  highlightedSignalId,
  voteBusy,
  onVote,
  onOpenCreate,
  onSignalPhoto,
}: {
  signals: GroupChatSignal[];
  now: number;
  query: string;
  highlightedSignalId: string | null;
  voteBusy: { signalId: string; side: "up" | "down" } | null;
  onVote: (signal: GroupChatSignal, side: "up" | "down") => void;
  onOpenCreate: () => void;
  onSignalPhoto: (urls: string[], index: number) => void;
}) {
  const normalized = query.trim().toLowerCase();
  const inVote = signals
    .filter((signal) => signal.status === "voting" && !signalHasEnded(signal, now))
    .filter((signal) => signalMatches(signal, normalized));
  const passed = signals
    .filter((signal) => signal.status === "published")
    .filter((signal) => signalMatches(signal, normalized));

  return (
    <div className="flex flex-col gap-6 px-4 py-5">
      <button
        type="button"
        onClick={onOpenCreate}
        className="flex items-center justify-center gap-2.5 rounded-full bg-white px-5 py-3.5 text-[15px] font-bold text-black active:scale-[0.98]"
      >
        <SpiderWeb size={19} aria-hidden /> Create Signal
      </button>

      <section aria-labelledby="gc-suggy-in-vote">
        <h2 id="gc-suggy-in-vote" className={HEADING_CLS}>
          In vote
        </h2>
        <div className="flex flex-col gap-3.5">
          {inVote.map((signal) => (
            <SignalCard
              key={signal.id}
              signal={signal}
              now={now}
              highlighted={highlightedSignalId === signal.id}
              busy={voteBusy?.signalId === signal.id ? voteBusy.side : null}
              onVote={onVote}
              onPhoto={onSignalPhoto}
            />
          ))}
          {inVote.length === 0 ? (
            <EmptyWeb
              label={
                normalized
                  ? "No signals in vote match"
                  : "No signals in vote right now"
              }
            />
          ) : null}
        </div>
      </section>

      <section aria-labelledby="gc-suggy-passed">
        <h2 id="gc-suggy-passed" className={HEADING_CLS}>
          Passed
        </h2>
        <div className="flex flex-col gap-3.5">
          {passed.map((signal) => (
            <SignalCard
              key={signal.id}
              signal={signal}
              now={now}
              highlighted={highlightedSignalId === signal.id}
              busy={voteBusy?.signalId === signal.id ? voteBusy.side : null}
              onVote={onVote}
              onPhoto={onSignalPhoto}
            />
          ))}
          {passed.length === 0 ? (
            <EmptyWeb
              label={
                normalized ? "No passed signals match" : "No passed signals yet"
              }
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Members                                                                 */
/* ---------------------------------------------------------------------- */

export function MembersSection({
  members,
  meId,
  onlineIds,
  query,
  networkBusyId,
  onOpenMember,
  onToggleNetwork,
}: {
  members: GroupChatMember[];
  meId: string;
  onlineIds: Set<string>;
  query: string;
  networkBusyId: string | null;
  onOpenMember: (member: GroupChatMember) => void;
  onToggleNetwork: (member: GroupChatMember) => void;
}) {
  const normalized = query.trim().toLowerCase();
  const visible = members.filter((member) => {
    if (!normalized) return true;
    return [member.name, member.handle, member.username ?? "", member.role]
      .join(" ")
      .toLowerCase()
      .includes(normalized);
  });
  const networked = visible.filter((member) => member.networked);
  const others = visible.filter((member) => !member.networked);

  const row = (member: GroupChatMember) => {
    const self = member.id === meId;
    const online = !self && onlineIds.has(member.id);
    const busy = networkBusyId === member.id;
    return (
      <div
        key={member.id}
        className="flex items-center gap-3.5 rounded-[18px] border border-[rgba(235,235,235,0.14)] bg-[#171717] px-4 py-3"
      >
        <button
          type="button"
          onClick={() => onOpenMember(member)}
          aria-label={`Open profile for ${member.name}`}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left active:opacity-80"
        >
          <OctAvatar name={member.name} size={54} online={online} />
          <span className="block min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[16px] font-bold text-white">
                {member.name}
              </span>
              {isAdminRole(member.role) ? (
                <span className="rounded-full border border-[rgba(235,235,235,0.38)] px-2.5 py-px text-[10px] font-bold uppercase tracking-wide text-[#a3a3a3]">
                  {roleLabel(member.role)}
                </span>
              ) : null}
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#a3a3a3]">
              <span className="truncate">{member.handle}</span>
              {self ? (
                <>
                  <span aria-hidden>·</span>
                  <span>You</span>
                </>
              ) : online ? (
                <>
                  <span aria-hidden>·</span>
                  <OnlineWeb size={13} />
                  <span>online</span>
                </>
              ) : (
                <>
                  <span aria-hidden>·</span>
                  <span>offline</span>
                </>
              )}
            </span>
          </span>
        </button>
        {self ? (
          <span className="shrink-0 rounded-full border border-[rgba(235,235,235,0.14)] px-4 py-2 text-[13px] font-semibold text-[#a3a3a3]">
            You
          </span>
        ) : (
          <button
            type="button"
            disabled={busy}
            aria-pressed={member.networked}
            aria-label={`${member.networked ? "Remove network with" : "Network with"} ${member.name}`}
            onClick={() => onToggleNetwork(member)}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold active:scale-95 disabled:opacity-60"
            style={
              member.networked
                ? {
                    background: "transparent",
                    color: "#ffffff",
                    border: "1px solid rgba(235,235,235,0.38)",
                  }
                : { background: "#ffffff", color: "#000000" }
            }
          >
            {busy ? (
              <span
                className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden
              />
            ) : null}
            {member.networked ? "Networked" : "Network"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 px-4 py-5">
      {networked.length > 0 ? (
        <section aria-labelledby="gc-members-networked">
          <h2 id="gc-members-networked" className={HEADING_CLS}>
            Networked
          </h2>
          <div className="flex flex-col gap-2.5">{networked.map(row)}</div>
        </section>
      ) : null}
      {others.length > 0 ? (
        <section aria-labelledby="gc-members-all">
          <h2 id="gc-members-all" className={HEADING_CLS}>
            All members
          </h2>
          <div className="flex flex-col gap-2.5">{others.map(row)}</div>
        </section>
      ) : null}
      {visible.length === 0 ? (
        <EmptyWeb label={normalized ? "No members match" : "No members yet"} />
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Shelf                                                                   */
/* ---------------------------------------------------------------------- */

export function ShelfSection({
  shelf,
  query,
  shelfBusyId,
  onToggleShelf,
  onAddBook,
}: {
  shelf: GroupShelfBook[];
  query: string;
  shelfBusyId: string | null;
  onToggleShelf: (book: GroupShelfBook) => void;
  onAddBook: () => void;
}) {
  const normalized = query.trim().toLowerCase();
  const visible = shelf.filter((book) => {
    if (!normalized) return true;
    return [book.title, book.author, book.format, book.addedByName ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(normalized);
  });

  return (
    <div className="flex flex-col gap-3.5 px-4 py-5">
      <p className="px-0.5 text-[14px] text-[#a3a3a3]">Books on this group&apos;s Shelf</p>
      {visible.map((book) => {
        const busy = shelfBusyId === book.id;
        return (
          <div
            key={book.id}
            className="flex items-center gap-4 rounded-[18px] border border-[rgba(235,235,235,0.14)] bg-[#151515] p-4"
          >
            <BookCover
              title={book.title}
              author={book.author}
              coverUrl={book.coverUrl}
              width={58}
              height={80}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16.5px] font-bold text-white">
                {book.title}
              </p>
              <p className="mt-0.5 truncate text-[13px] text-[#a3a3a3]">
                {book.author} · {book.format}
              </p>
              <p className="mt-1.5 flex items-center gap-1 text-[12.5px] font-semibold text-white">
                <Star
                  size={13}
                  fill="currentColor"
                  className={book.rating > 0 ? "" : "text-[#737373]"}
                  aria-hidden
                />
                {book.rating > 0 ? book.rating.toFixed(1) : "New"}
                {book.ratingCount > 0 ? (
                  <span className="font-normal text-[#737373]">
                    ({book.ratingCount})
                  </span>
                ) : null}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              aria-pressed={true}
              aria-label={`Remove ${book.title} from the group shelf`}
              onClick={() => onToggleShelf(book)}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-[rgba(235,235,235,0.38)] px-5 py-2.5 text-[13.5px] font-bold text-white active:scale-95 disabled:opacity-60"
            >
              {busy ? (
                <span
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden
                />
              ) : (
                <Bookmark size={14} fill="currentColor" aria-hidden />
              )}
              Saved
            </button>
          </div>
        );
      })}
      {visible.length === 0 ? (
        <EmptyWeb
          label={
            normalized ? "No books match" : "No books on the group shelf yet"
          }
        />
      ) : null}
      <button
        type="button"
        onClick={onAddBook}
        className="mt-1 flex items-center justify-center gap-2 rounded-full border border-[rgba(235,235,235,0.38)] px-5 py-3.5 text-[14.5px] font-bold text-white active:scale-[0.98]"
      >
        <Plus size={17} aria-hidden /> Add book
      </button>
    </div>
  );
}

export function MembersEmptyIcon() {
  return <Users size={18} aria-hidden />;
}
