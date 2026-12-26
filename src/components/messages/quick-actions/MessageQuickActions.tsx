"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  Copy,
  Info,
  MoreVertical,
  Pencil,
  Pin,
  PinOff,
  Reply,
  Share2,
  SmilePlus,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { ChatReaction } from "@/lib/data/messages";
import { MORE_REACTIONS, QUICK_REACTIONS } from "./constants";
import { ForwardMessageDialog } from "./ForwardMessageDialog";

type Panel = "menu" | "picker" | "info" | null;

export type MessageQuickActionsProps = {
  messageId: string;
  mine: boolean;
  text: string;
  hasBody: boolean;
  kind?: string;
  canEdit?: boolean;
  canPin?: boolean;
  pinned?: boolean;
  canDelete?: boolean;
  createdAt?: string;
  senderName?: string;
  editedAt?: string | null;
  pinnedAt?: string | null;
  reactions?: ChatReaction[];
  active: boolean;
  setActive: (open: boolean) => void;
  placeBelow?: boolean;
  onReply: () => void;
  onEdit?: () => void;
  onPin?: () => void;
  onDelete?: () => void | Promise<void>;
  onReact: (emoji: string) => void;
  onNotify?: (message: string) => void;
  onForwarded?: () => void;
};

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function kindLabel(kind: string | undefined, hasBody: boolean): string {
  if (kind === "image" || kind === "gif" || kind === "pdf") {
    return kind === "gif" ? "GIF" : kind === "pdf" ? "PDF file" : "Image";
  }
  return hasBody ? "Text message" : "Message";
}

function formatFullTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function MessageQuickActions({
  messageId,
  mine,
  text,
  hasBody,
  kind,
  canEdit = false,
  canPin = false,
  pinned = false,
  canDelete = false,
  createdAt,
  senderName,
  editedAt,
  pinnedAt,
  reactions = [],
  active,
  setActive,
  placeBelow = false,
  onReply,
  onEdit,
  onPin,
  onDelete,
  onReact,
  onNotify,
  onForwarded,
}: MessageQuickActionsProps) {
  const [panelState, setPanelState] = useState<Panel>(null);
  const panel = active ? panelState : null;
  const setPanel = setPanelState;
  const [panelPos, setPanelPos] = useState({ left: 16, top: 16 });
  const [showMore, setShowMore] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<number | null>(null);
  const setActiveRef = useRef(setActive);
  const currentReaction = reactions.find((reaction) => reaction.mine)?.emoji ?? null;

  useEffect(() => {
    setActiveRef.current = setActive;
  }, [setActive]);

  const releaseHistory = () => {
    const current = window.history.state as Record<string, unknown> | null;
    if (current?.__dsMessageActions === messageId) {
      window.history.back();
    }
  };

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  // Dismiss any open contextual panel on outside click, Escape, resize or scroll.
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (
        target?.closest(`[data-quick-actions-root="${messageId}"]`) ||
        target?.closest(`[data-quick-actions-portal="${messageId}"]`)
      ) {
        return;
      }
      setPanel(null);
      setConfirmingDelete(false);
      setActive(false);
      releaseHistory();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setPanel(null);
        setConfirmingDelete(false);
        setActive(false);
        releaseHistory();
      }
    };
    const onViewportChange = () => {
      if (panel) {
        setPanel(null);
        setConfirmingDelete(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [active, messageId, panel, setActive]);

  // Hardware/back-button dismissal on mobile: the open toolbar owns one
  // history entry while it is active and closes on popstate.
  useEffect(() => {
    if (!active) return;
    const state = window.history.state as Record<string, unknown> | null;
    if (state?.__dsMessageActions !== messageId) {
      window.history.pushState(
        { ...(state ?? {}), __dsMessageActions: messageId },
        ""
      );
    }
    const onPop = () => {
      setPanel(null);
      setConfirmingDelete(false);
      setActiveRef.current(false);
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
    };
  }, [active, messageId]);

  const positionPanel = (
    width: number,
    estimatedHeight: number,
    useRightAlign: boolean
  ) => {
    const anchor =
      toolbarRef.current?.querySelector<HTMLElement>("[data-quick-anchor]") ??
      toolbarRef.current;
    const rect = anchor?.getBoundingClientRect();
    if (!rect) {
      setPanelPos({ left: 16, top: 16 });
      return;
    }
    const margin = 8;
    let left = useRightAlign ? rect.right - width : rect.left;
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
    const belowSpace = window.innerHeight - rect.bottom - margin;
    const aboveSpace = rect.top - margin;
    const top =
      belowSpace >= estimatedHeight || belowSpace >= aboveSpace
        ? rect.bottom + 6
        : Math.max(margin, rect.top - estimatedHeight - 6);
    setPanelPos({ left, top });
  };

  const openPanel = (
    next: Exclude<Panel, null>,
    event: ReactMouseEvent<HTMLButtonElement>
  ) => {
    if (panel === next) {
      setPanel(null);
      setConfirmingDelete(false);
      setActive(false);
      releaseHistory();
      return;
    }
    setActive(true);
    setConfirmingDelete(false);
    setShowMore(false);
    const rect = event.currentTarget.getBoundingClientRect();
    const width = next === "picker" ? 244 : next === "menu" ? 212 : 236;
    const height = next === "picker" ? (showMore ? 310 : 126) : next === "menu" ? 250 : 190;
    const margin = 8;
    const left = Math.max(
      margin,
      Math.min(
        mine ? rect.right - width : rect.left,
        window.innerWidth - width - margin
      )
    );
    const belowSpace = window.innerHeight - rect.bottom - margin;
    const aboveSpace = rect.top - margin;
    const top =
      belowSpace >= height || belowSpace >= aboveSpace
        ? rect.bottom + 6
        : Math.max(margin, rect.top - height - 6);
    setPanelPos({ left, top });
    setPanel(next);
  };

  const closeAll = () => {
    setPanel(null);
    setConfirmingDelete(false);
    setShowMore(false);
    setActive(false);
    releaseHistory();
  };

  const copy = async () => {
    if (!hasBody) return;
    const ok = await copyText(text);
    if (!ok) {
      onNotify?.("Could not copy message.");
      return;
    }
    setCopied(true);
    onNotify?.("Message copied");
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1500);
    closeAll();
  };

  const chooseReaction = (emoji: string) => {
    onReact(emoji);
    closeAll();
  };

  const confirmDelete = async () => {
    if (!canDelete || !onDelete || deleting) return;
    setDeleting(true);
    try {
      await onDelete();
      closeAll();
    } catch {
      onNotify?.("Could not delete this message.");
    } finally {
      setDeleting(false);
    }
  };

  useLayoutEffect(() => {
    if (!panel) return;
    positionPanel(
      panel === "picker" ? 244 : panel === "menu" ? 212 : 236,
      panel === "picker" ? (showMore ? 310 : 126) : panel === "menu" ? 250 : 190,
      mine
    );
    // Only reposition when the panel type changes; viewport changes close it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, showMore]);

  const menuItem =
    "flex w-full items-center gap-2.5 px-3 py-2 text-left text-[12.5px] font-medium transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:bg-white/[0.07]";

  return (
    <>
      <div
        data-quick-actions-root={messageId}
        className={cn(
          "pointer-events-none absolute z-30",
          placeBelow ? "top-full" : "bottom-full",
          mine ? "right-0" : "left-0"
        )}
      >
        <div
          ref={toolbarRef}
          role="toolbar"
          aria-label="Message quick actions"
          className="message-quick-toolbar flex items-center gap-0.5 rounded-full border border-white/10 bg-[#18181b]/95 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
        <button
          type="button"
          data-quick-anchor
          onClick={(event) => openPanel("picker", event)}
          aria-label="React to message"
          title="React"
          aria-haspopup="dialog"
          aria-expanded={panel === "picker"}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            panel === "picker" && "bg-white/10 text-white"
          )}
        >
          <SmilePlus size={16} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => {
            setActive(false);
            setPanel(null);
            setConfirmingDelete(false);
            releaseHistory();
            setForwardOpen(true);
          }}
          aria-label="Forward message"
          title="Forward"
          className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <Share2 size={15} aria-hidden />
        </button>
        <button
          type="button"
          data-quick-anchor
          onClick={(event) => openPanel("menu", event)}
          aria-label="More message options"
          title="More"
          aria-haspopup="menu"
          aria-expanded={panel === "menu"}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            panel === "menu" && "bg-white/10 text-white"
          )}
        >
          <MoreVertical size={16} aria-hidden />
        </button>
        </div>
      </div>

      {panel === "picker"
        ? createPortal(
            <div
              ref={panelRef}
              data-quick-actions-portal={messageId}
              role="dialog"
              aria-label="Choose a reaction"
              style={{ position: "fixed", left: panelPos.left, top: panelPos.top, width: 244, zIndex: 130 }}
              className="rounded-2xl border border-white/10 bg-[#18181b] p-2 shadow-2xl"
            >
              <div className="grid grid-cols-6 gap-1">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => chooseReaction(emoji)}
                    aria-label={`React with ${emoji}`}
                    aria-pressed={currentReaction === emoji}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full text-[19px] leading-none transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                      currentReaction === emoji &&
                        "bg-white/15 ring-1 ring-white/40"
                    )}
                  >
                    <span aria-hidden>{emoji}</span>
                  </button>
                ))}
              </div>
              {showMore ? (
                <div className="mt-2 grid grid-cols-6 gap-1 border-t border-white/10 pt-2">
                  {MORE_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => chooseReaction(emoji)}
                      aria-label={`React with ${emoji}`}
                      aria-pressed={currentReaction === emoji}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full text-[19px] leading-none transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                        currentReaction === emoji &&
                          "bg-white/15 ring-1 ring-white/40"
                      )}
                    >
                      <span aria-hidden>{emoji}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => setShowMore((value) => !value)}
                aria-expanded={showMore}
                aria-label={showMore ? "Show fewer emojis" : "Show more emojis"}
                className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-full py-1.5 text-[11px] font-semibold text-zinc-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                {showMore ? "Fewer emojis" : "More emojis"}
                <ChevronDown
                  size={12}
                  className={cn("transition-transform", showMore && "rotate-180")}
                  aria-hidden
                />
              </button>
            </div>,
            document.body
          )
        : null}

      {panel === "menu"
        ? createPortal(
            <div
              ref={panelRef}
              data-quick-actions-portal={messageId}
              role="menu"
              aria-label="Message options"
              style={{ position: "fixed", left: panelPos.left, top: panelPos.top, width: 212, zIndex: 130 }}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#18181b] py-1.5 text-zinc-200 shadow-2xl"
            >
              {confirmingDelete ? (
                <div className="px-3 py-2">
                  <p className="text-[12px] font-semibold text-zinc-100">
                    Delete this message?
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">
                    This removes it for everyone in the chat.
                  </p>
                  <div className="mt-2 flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      disabled={deleting}
                      className="rounded-full px-3 py-1.5 text-[11.5px] font-semibold text-zinc-300 hover:bg-white/10 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void confirmDelete()}
                      disabled={deleting}
                      className="rounded-full bg-red-500/90 px-3 py-1.5 text-[11.5px] font-bold text-white hover:bg-red-500 disabled:opacity-50"
                    >
                      {deleting ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeAll();
                      onReply();
                    }}
                    className={menuItem}
                  >
                    <Reply size={14} aria-hidden />
                    Reply
                  </button>
                  {hasBody ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void copy()}
                      className={menuItem}
                    >
                      {copied ? (
                        <Check size={14} className="text-emerald-300" aria-hidden />
                      ) : (
                        <Copy size={14} aria-hidden />
                      )}
                      {copied ? "Copied" : "Copy message"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeAll();
                      setForwardOpen(true);
                    }}
                    className={menuItem}
                  >
                    <Share2 size={14} aria-hidden />
                    Forward
                  </button>
                  {canEdit && onEdit ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        closeAll();
                        onEdit();
                      }}
                      className={menuItem}
                    >
                      <Pencil size={14} aria-hidden />
                      Edit message
                    </button>
                  ) : null}
                  {canPin && onPin ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        closeAll();
                        onPin();
                      }}
                      className={menuItem}
                    >
                      {pinned ? (
                        <PinOff size={14} aria-hidden />
                      ) : (
                        <Pin size={14} aria-hidden />
                      )}
                      {pinned ? "Unpin message" : "Pin message"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const anchor = toolbarRef.current
                        ?.querySelector<HTMLElement>("[data-quick-anchor]")
                        ?.getBoundingClientRect();
                      if (anchor) {
                        const width = 236;
                        const left = Math.max(
                          8,
                          Math.min(
                            mine ? anchor.right - width : anchor.left,
                            window.innerWidth - width - 8
                          )
                        );
                        const belowSpace = window.innerHeight - anchor.bottom - 8;
                        const aboveSpace = anchor.top - 8;
                        const height = 190;
                        const top =
                          belowSpace >= height || belowSpace >= aboveSpace
                            ? anchor.bottom + 6
                            : Math.max(8, anchor.top - height - 6);
                        setPanelPos({ left, top });
                      }
                      setPanel("info");
                    }}
                    className={menuItem}
                  >
                    <Info size={14} aria-hidden />
                    Message info
                  </button>
                  {canDelete && onDelete ? (
                    <>
                      <div className="my-1 border-t border-white/10" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => setConfirmingDelete(true)}
                        className={cn(
                          menuItem,
                          "text-red-300 hover:bg-red-500/10 hover:text-red-200 focus-visible:bg-red-500/10"
                        )}
                      >
                        <Trash2 size={14} aria-hidden />
                        Delete message
                      </button>
                    </>
                  ) : null}
                </>
              )}
            </div>,
            document.body
          )
        : null}

      {panel === "info"
        ? createPortal(
            <div
              ref={panelRef}
              data-quick-actions-portal={messageId}
              role="dialog"
              aria-label="Message information"
              style={{ position: "fixed", left: panelPos.left, top: panelPos.top, width: 236, zIndex: 130 }}
              className="rounded-2xl border border-white/10 bg-[#18181b] p-3 text-zinc-200 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-bold tracking-tight text-white">
                  Message info
                </p>
                <button
                  type="button"
                  onClick={() => setPanel("menu")}
                  aria-label="Close message info"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:bg-white/10 hover:text-white"
                >
                  <X size={13} aria-hidden />
                </button>
              </div>
              <dl className="mt-2 space-y-1.5 text-[11.5px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-zinc-500">From</dt>
                  <dd className="truncate text-right text-zinc-200">
                    {senderName ?? (mine ? "You" : "Member")}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-zinc-500">Type</dt>
                  <dd className="text-right text-zinc-200">
                    {kindLabel(kind, hasBody)}
                  </dd>
                </div>
                {formatFullTime(createdAt) ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500">Sent</dt>
                    <dd className="text-right text-zinc-200">
                      {formatFullTime(createdAt)}
                    </dd>
                  </div>
                ) : null}
                {editedAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500">Edited</dt>
                    <dd className="text-right text-zinc-200">
                      {formatFullTime(editedAt) ?? "Yes"}
                    </dd>
                  </div>
                ) : null}
                {pinnedAt ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-zinc-500">Pinned</dt>
                    <dd className="text-right text-zinc-200">
                      {formatFullTime(pinnedAt) ?? "Yes"}
                    </dd>
                  </div>
                ) : null}
                {reactions.length > 0 ? (
                  <div className="border-t border-white/10 pt-1.5">
                    <dt className="text-zinc-500">Reactions</dt>
                    <dd className="mt-1 space-y-1">
                      {reactions.map((reaction) => (
                        <p key={reaction.emoji} className="text-zinc-300">
                          <span aria-hidden>{reaction.emoji}</span>{" "}
                          {reaction.users.map((user) => user.name).join(", ")}
                        </p>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>,
            document.body
          )
        : null}

      {forwardOpen ? (
        <ForwardMessageDialog
          open
          messageId={messageId}
          onClose={() => setForwardOpen(false)}
          onForwarded={onForwarded}
          onNotify={onNotify}
        />
      ) : null}
    </>
  );
}

export default MessageQuickActions;
