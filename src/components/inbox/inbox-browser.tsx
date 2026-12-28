"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, Menu, Search, X } from "lucide-react";
import { useSidebar } from "@/components/shell/sidebar-context";
import { markSidebarSectionSeen } from "@/components/shell/sidebar-seen";
import {
  decideJoinRequest,
  markAllInboxRead,
  markInboxRead,
  markInboxUnread,
  undoJoinDecision,
} from "@/lib/actions/inbox";
import { safeNotificationHref } from "@/lib/notifications";
import {
  INBOX_TYPES,
  collapseInbox,
  filterInbox,
  groupByDay,
  inboxStatusLine,
  isActionItem,
  isUnread,
  type InboxItem,
  type InboxSegment,
  type InboxTypeFilter,
} from "@/lib/inbox";
import { InboxCard } from "./inbox-card";

type Toast = { message: string; undo?: () => void | Promise<void> };

const TYPE_LABEL: Record<Exclude<InboxTypeFilter, "all">, string> = {
  joins: "join",
  reviews: "review",
  signals: "signal",
  members: "member",
};

export function InboxBrowser({
  items,
  now,
  userId,
}: {
  items: InboxItem[];
  now: number;
  userId?: string;
}) {
  const router = useRouter();
  const { openMobile } = useSidebar();
  const [list, setList] = useState(items);
  const [segment, setSegment] = useState<InboxSegment>("all");
  const [type, setType] = useState<InboxTypeFilter>("all");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [updates, setUpdates] = useState<Record<string, boolean>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the optimistic list in step with fresh server data.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setList(items);
  }, [items]);

  // Viewing the inbox clears the Notifications sidebar count.
  useEffect(() => {
    markSidebarSectionSeen("notifications", userId);
  }, [userId]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const unread = list.filter(isUnread).length;
  const action = list.filter(isActionItem).length;
  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  const statusLine = inboxStatusLine(unread, action);

  const groups = useMemo(
    () =>
      groupByDay(
        collapseInbox(filterInbox(list, { segment, type, query })),
        now
      ),
    [list, segment, type, query, now]
  );

  const visibleCount = groups.reduce((sum, group) => sum + group.entries.length, 0);

  function showToast(message: string, undo?: () => void | Promise<void>) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, undo });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  async function handleOpen(item: InboxItem) {
    if (!item.read_at) {
      setList((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row
        )
      );
      // Persist before navigating. A navigation can cancel a pending request.
      const result = await markInboxRead(item.id);
      if (!result.ok) {
        setList((prev) =>
          prev.map((row) => (row.id === item.id ? { ...row, read_at: null } : row))
        );
        showToast(result.error ?? "Could not mark this as read.");
        return;
      }
      router.refresh();
    }
    router.push(safeNotificationHref(item.href));
  }

  async function handleToggleRead(item: InboxItem) {
    const wasUnread = isUnread(item);
    const nextReadAt = wasUnread ? new Date().toISOString() : null;
    setList((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, read_at: nextReadAt } : row
      )
    );
    const result = wasUnread
      ? await markInboxRead(item.id)
      : await markInboxUnread(item.id);
    if (!result.ok) {
      setList((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, read_at: item.read_at } : row
        )
      );
      showToast(
        result.error ??
          (wasUnread
            ? "Could not mark this as read."
            : "Could not mark this as unread.")
      );
      return;
    }
    showToast(wasUnread ? "Marked as read" : "Marked as unread");
    router.refresh();
  }

  async function handleMarkAll() {
    if (unread === 0) return;
    const snapshot = list;
    setList((prev) =>
      prev.map((row) =>
        row.read_at ? row : { ...row, read_at: new Date().toISOString() }
      )
    );
    const result = await markAllInboxRead();
    if (!result.ok) {
      setList(snapshot);
      showToast(result.error ?? "Could not mark everything as read.");
      return;
    }
    showToast("All marked as read");
    router.refresh();
  }

  async function handleDecide(item: InboxItem, decision: "approve" | "decline") {
    const request = item.joinRequest;
    if (!request || !item.canDecide || pendingId) return;
    setPendingId(item.id);

    const result = await decideJoinRequest({
      notificationId: item.id,
      requestId: request.id,
      decision,
    });
    setPendingId(null);

    if (!result.ok) {
      showToast(result.error ?? "Could not answer this request.");
      return;
    }

    if (decision === "approve") {
      const snapshot = list;
      setList((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                read_at: row.read_at ?? new Date().toISOString(),
                joinRequest: row.joinRequest
                  ? { ...row.joinRequest, status: "approved" }
                  : row.joinRequest,
              }
            : row
        )
      );
      showToast(`${result.actorName ?? "Applicant"} joined ${result.groupName ?? "the group"}`, async () => {
        const undo = await undoJoinDecision({
          notificationId: item.id,
          requestId: request.id,
        });
        if (!undo.ok) {
          showToast(undo.error ?? "Could not undo this.");
          return;
        }
        setList(snapshot);
        showToast("Approval undone");
        router.refresh();
      });
    } else {
      const snapshot = list;
      setList((prev) => prev.filter((row) => row.id !== item.id));
      showToast("Request declined", async () => {
        const undo = await undoJoinDecision({
          notificationId: item.id,
          requestId: request.id,
        });
        if (!undo.ok) {
          showToast(undo.error ?? "Could not undo this.");
          return;
        }
        setList(snapshot);
        showToast("Request restored");
        router.refresh();
      });
    }

    router.refresh();
  }

  function toggleSearch() {
    setSearchOpen((open) => {
      if (open) setQuery("");
      return !open;
    });
  }

  return (
    <div className="ib-page">
      <header className="ib-head">
        <div className="ib-head-row">
          <button
            type="button"
            className="ib-icon-btn ib-menu-btn"
            aria-label="Open navigation"
            aria-controls="app-sidebar"
            onClick={openMobile}
          >
            <Menu className="h-[22px] w-[22px]" strokeWidth={2.1} aria-hidden />
          </button>
          <div className="ib-head-actions">
            <button
              type="button"
              className={`ib-icon-btn${searchOpen ? " is-on" : ""}`}
              aria-label={searchOpen ? "Close search" : "Search notifications"}
              aria-expanded={searchOpen}
              onClick={toggleSearch}
            >
              <Search className="h-[22px] w-[22px]" strokeWidth={2.1} aria-hidden />
            </button>
            <button
              type="button"
              className="ib-icon-btn"
              aria-label="Mark all read"
              onClick={handleMarkAll}
              disabled={unread === 0}
            >
              <CheckCheck className="h-[22px] w-[22px]" strokeWidth={2.1} aria-hidden />
            </button>
          </div>
        </div>

        <h1 className="ib-page-title">Notifications</h1>
        <p className="ib-status" aria-live="polite">
          {statusLine}
        </p>

        {searchOpen && (
          <div className="ib-search">
            <Search className="ib-search-icon" strokeWidth={1.8} aria-hidden />
            <input
              ref={searchRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              className="ib-search-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search notifications"
              aria-label="Search notifications"
              autoComplete="off"
            />
            {query.length > 0 && (
              <button
                type="button"
                className="ib-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
              >
                <X className="h-4 w-4" strokeWidth={2.4} aria-hidden />
              </button>
            )}
          </div>
        )}

        <div className="ib-segments" role="tablist" aria-label="Filter notifications">
          {(
            [
              { value: "all", label: "All", count: null },
              { value: "unread", label: "Unread", count: unread },
              { value: "action", label: "Action", count: action },
            ] as const
          ).map((option) => {
            const active = segment === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={active}
                className={`ib-segment${active ? " is-active" : ""}`}
                onClick={() => setSegment(option.value)}
              >
                {option.label}
                {option.count != null && (
                  <span className={`ib-segment-count${active ? " is-active" : ""}`}>
                    {option.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="ib-chips" role="group" aria-label="Filter by type">
          {INBOX_TYPES.map((option) => {
            const active = type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                className={`ib-chip${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setType(option.value)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="ib-main">
        {visibleCount === 0 ? (
          <div className="ib-empty">
            {searching ? (
              <>
                <span className="ib-empty-octagon" aria-hidden="true">
                  <Search className="h-6 w-6" strokeWidth={2.2} />
                </span>
                <h2 className="ib-empty-title">
                  No notifications match &lsquo;{trimmed}&rsquo;
                </h2>
                <p className="ib-empty-copy">Try a different word, or clear the search.</p>
                <button
                  type="button"
                  className="ib-empty-btn"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                >
                  Clear search
                </button>
              </>
            ) : segment === "unread" ? (
              <>
                <span className="ib-empty-octagon" aria-hidden="true">
                  <Check className="h-7 w-7" strokeWidth={2.6} />
                </span>
                <h2 className="ib-empty-title">All caught up</h2>
                <p className="ib-empty-copy">No unread notifications</p>
                <button
                  type="button"
                  className="ib-empty-btn"
                  onClick={() => setSegment("all")}
                >
                  View all
                </button>
              </>
            ) : segment === "action" ? (
              <>
                <h2 className="ib-empty-title">Nothing needs action</h2>
                <p className="ib-empty-copy">
                  Join requests that wait for your answer will show here.
                </p>
              </>
            ) : type !== "all" ? (
              <p className="ib-empty-quiet">
                No {TYPE_LABEL[type]} notifications
              </p>
            ) : (
              <>
                <h2 className="ib-empty-title">No notifications yet</h2>
                <p className="ib-empty-copy">
                  Activity from your groups will show here.
                </p>
              </>
            )}
          </div>
        ) : (
          <>
            {groups.map((group, index) => (
              <section key={group.key} aria-label={group.label}>
                <h2 className={`ib-group-label${index === 0 ? " is-first" : ""}`}>
                  {group.label}
                </h2>
                <div className="ib-list">
                  {group.entries.map((entry) => (
                    <InboxCard
                      key={entry.item.id}
                      entry={entry}
                      now={now}
                      pending={pendingId === entry.item.id}
                      updatesOpen={!!updates[entry.item.id]}
                      onToggleUpdates={() =>
                        setUpdates((prev) => ({
                          ...prev,
                          [entry.item.id]: !prev[entry.item.id],
                        }))
                      }
                      onOpen={handleOpen}
                      onToggleRead={handleToggleRead}
                      onMarkAllRead={() => void handleMarkAll()}
                      onDecide={handleDecide}
                    />
                  ))}
                </div>
              </section>
            ))}

            {segment === "all" && type === "all" && !searching && (
              <p className="ib-footer">
                <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden />
                You&apos;re all caught up
              </p>
            )}
          </>
        )}
      </div>

      {toast && (
        <div className="ib-toast" role="status">
          <p className="ib-toast-text">{toast.message}</p>
          {toast.undo ? (
            <button
              type="button"
              className="ib-toast-undo"
              onClick={async () => {
                const undo = toast.undo;
                setToast(null);
                if (toastTimer.current) clearTimeout(toastTimer.current);
                if (undo) await undo();
              }}
            >
              Undo
            </button>
          ) : (
            <button
              type="button"
              className="ib-toast-close"
              aria-label="Dismiss"
              onClick={() => setToast(null)}
            >
              <X className="h-4 w-4" strokeWidth={2.4} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
