"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCheck,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  MoreHorizontal,
  Phone,
  Plus,
  Send,
  Smile,
  Video,
  X,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { CallHistoryCard } from "@/components/calls/CallHistoryCard";
import { MessageActionWrapper } from "@/components/messages/quick-actions/MessageActionWrapper";
import { MessageReactions } from "@/components/messages/quick-actions/MessageReactions";
import { RoomSystemLine } from "@/components/messages/rooms/RoomSystemLine";
import { formatBytes } from "@/components/messages/chat/chat-ui";
import { chatDayLabel, chatMessageTime, CHAT_MAX_BODY } from "@/lib/chat";
import type { ChatMsg } from "@/lib/messages-reference";

const MOBILE_EMOJIS = [
  "😀", "😂", "❤️", "👍", "🔥", "🎉", "😮", "😢",
  "🙏", "💯", "👀", "🚀", "✨", "😎", "🤝", "💬",
];

/* -------------------------------------------------------------------------- */
/* Viewport + conversation-open signal                                        */
/* -------------------------------------------------------------------------- */

export function useMobileChatViewport(active = true) {
  const [viewport, setViewport] = useState<{ height: number | null; offsetTop: number }>({
    height: null,
    offsetTop: 0,
  });

  useEffect(() => {
    if (!active) return;
    const update = () => {
      const vv = window.visualViewport;
      const height = vv?.height ?? window.innerHeight;
      const offsetTop = vv?.offsetTop ?? 0;
      setViewport({ height: Math.round(height), offsetTop: Math.round(offsetTop) });
    };
    update();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [active]);

  return viewport;
}

let mobileConversationOpen = false;
const mobileConversationListeners = new Set<() => void>();

function setMobileConversationOpen(open: boolean) {
  if (mobileConversationOpen === open) return;
  mobileConversationOpen = open;
  for (const listener of mobileConversationListeners) listener();
}

export function subscribeMobileConversation(listener: () => void) {
  mobileConversationListeners.add(listener);
  return () => {
    mobileConversationListeners.delete(listener);
  };
}

export function getMobileConversationSnapshot() {
  return mobileConversationOpen;
}

/** Tells the global mobile dock to unmount while an inline conversation is open. */
export function useMobileConversationSignal(active: boolean) {
  useEffect(() => {
    if (!active) return;
    setMobileConversationOpen(true);
    return () => setMobileConversationOpen(false);
  }, [active]);
}

/**
 * Keeps an opened mobile thread pinned to its newest message while media and
 * fonts settle, without fighting the user once they scroll up.
 */
export function useMobileStickyBottom(
  scrollRef: RefObject<HTMLDivElement | null>,
  resetKey: string | null,
) {
  useEffect(() => {
    if (!resetKey) return;
    const element = scrollRef.current;
    if (!element) return;
    let stick = true;
    const onScroll = () => {
      const distance =
        element.scrollHeight - element.scrollTop - element.clientHeight;
      stick = distance < 90;
    };
    const toBottom = () => {
      if (stick) element.scrollTop = element.scrollHeight;
    };
    const jump = () => {
      stick = true;
      element.scrollTop = element.scrollHeight;
    };
    const onLoad = () => toBottom();
    element.addEventListener("scroll", onScroll, { passive: true });
    element.addEventListener("load", onLoad, true);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(toBottom);
      observer.observe(element);
      if (element.firstElementChild) observer.observe(element.firstElementChild);
    }
    jump();
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      jump();
      raf2 = window.requestAnimationFrame(jump);
    });
    const timers = [
      window.setTimeout(jump, 120),
      window.setTimeout(jump, 450),
      window.setTimeout(jump, 1000),
    ];
    return () => {
      element.removeEventListener("scroll", onScroll);
      element.removeEventListener("load", onLoad, true);
      observer?.disconnect();
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [resetKey, scrollRef]);
}

/* -------------------------------------------------------------------------- */
/* Octagon + avatar primitives                                                */
/* -------------------------------------------------------------------------- */

export function MobileChatOct({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`mchat-oct ${className}`} aria-hidden="true">
      <span className="mchat-oct-bg" />
      <span className="mchat-oct-inner">{children}</span>
    </span>
  );
}

export function MobileWebGlyph({
  size = 24,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="12,1.7 19.25,5.95 19.25,18.05 12,22.3 4.75,18.05 4.75,5.95" />
      <polygon points="12,6.2 15.75,8.35 15.75,15.65 12,17.8 8.25,15.65 8.25,8.35" />
      <path d="M12 1.7v4.5M19.25 5.95l-3.5 2.4M19.25 18.05l-3.5-2.4M12 22.3v-4.5M4.75 18.05l3.5-2.4M4.75 5.95l3.5 2.4M12 6.2v11.6M8.25 8.35l7.5 7.3M15.75 8.35l-7.5 7.3" />
      <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function MobileChatAvatar({
  src,
  name,
  size = 42,
  group = false,
  online = false,
  className = "",
}: {
  src?: string | null;
  name: string;
  size?: number;
  group?: boolean;
  online?: boolean;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && src !== failedSrc;
  return (
    <span
      className={`mchat-avatar ${className}`}
      style={{ width: size, height: size }}
      aria-label={name}
    >
      <span className="mchat-avatar-frame">
        <span className="mchat-avatar-inner">
          {group ? (
            <MobileWebGlyph size={Math.round(size * 0.64)} />
          ) : showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src ?? undefined}
              alt=""
              draggable={false}
              onError={() => setFailedSrc(src ?? null)}
            />
          ) : (
            <span
              className="mchat-avatar-initials"
              style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}
            >
              {initialsOf(name)}
            </span>
          )}
        </span>
      </span>
      {online && !group ? <span className="mchat-online-dot" aria-hidden="true" /> : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Honeycomb background                                                       */
/* -------------------------------------------------------------------------- */

let mobileComposerTyping = false;
const mobileComposerTypingListeners = new Set<() => void>();

function setMobileComposerTyping(active: boolean) {
  if (mobileComposerTyping === active) return;
  mobileComposerTyping = active;
  for (const listener of mobileComposerTypingListeners) listener();
}

function subscribeMobileComposerTyping(listener: () => void) {
  mobileComposerTypingListeners.add(listener);
  return () => {
    mobileComposerTypingListeners.delete(listener);
  };
}

function getMobileComposerTyping() {
  return mobileComposerTyping;
}

export function MobileHoneycombBackground({ className = "" }: { className?: string }) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const [dim, setDim] = useState(false);
  const composerTyping = useSyncExternalStore(
    subscribeMobileComposerTyping,
    getMobileComposerTyping,
    () => false,
  );

  useEffect(() => {
    const update = () => {
      const vv = window.visualViewport;
      const keyboardOpen = Boolean(vv && window.innerHeight - vv.height > 130);
      const active = document.activeElement;
      const typing =
        (active instanceof HTMLTextAreaElement ||
          active instanceof HTMLInputElement) &&
        Boolean(active.closest(".mchat-screen, .gc-root--mobile"));
      setDim(keyboardOpen || typing);
    };
    update();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      vv?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);

  const geometry = useMemo(() => {
    const radius = 26;
    const width = Math.sqrt(3) * radius;
    const stepY = 1.5 * radius;
    const centers: { cx: number; cy: number }[] = [];
    for (let row = -2; row < 23; row += 1) {
      for (let col = -2; col < 12; col += 1) {
        const cx = col * width + (row % 2 !== 0 ? width / 2 : 0);
        const cy = row * stepY + 18;
        if (cx >= -34 && cx <= 424 && cy >= -34 && cy <= 794) {
          centers.push({ cx, cy });
        }
      }
    }
    const poly = (cx: number, cy: number) =>
      [
        [cx, cy - radius],
        [cx + width / 2, cy - radius / 2],
        [cx + width / 2, cy + radius / 2],
        [cx, cy + radius],
        [cx - width / 2, cy + radius / 2],
        [cx - width / 2, cy - radius / 2],
      ]
        .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
        .join(" ");
    const all = centers.map((c) => poly(c.cx, c.cy));
    const waveLeft = centers
      .filter((c) => c.cx < 150 && c.cy > 452 && c.cx + (c.cy - 452) * 0.42 < 176)
      .slice(-15)
      .map((c) => poly(c.cx, c.cy));
    const waveRight = centers
      .filter((c) => c.cx > 242 && c.cy > 418 && 390 - c.cx + (c.cy - 418) * 0.42 < 174)
      .slice(-15)
      .map((c) => poly(c.cx, c.cy));
    const fills = centers
      .filter(
        (c) =>
          (c.cx < 112 && c.cy > 596 && c.cx > 12) ||
          (c.cx > 286 && c.cx < 376 && c.cy > 548),
      )
      .slice(-10)
      .map((c) => poly(c.cx, c.cy));
    return { all, waveLeft, waveRight, fills };
  }, []);

  const cellStyle = (index: number, offset = 0): CSSProperties => ({
    animationDelay: `${((index * 0.47 + offset) % 2.9).toFixed(2)}s`,
    animationDuration: `${(6.4 + (index % 4) * 0.45).toFixed(2)}s`,
  });

  return (
    <div
      className={`mchat-honey ${className}`}
      data-dim={dim || composerTyping ? "true" : "false"}
      aria-hidden="true"
    >
      <svg viewBox="0 0 390 760" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`${id}L`} cx="0" cy="1" r="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="30%" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="56%" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}R`} cx="1" cy="1" r="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="30%" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="56%" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={`${id}m`}>
            <rect width="390" height="760" fill={`url(#${id}L)`} />
            <rect width="390" height="760" fill={`url(#${id}R)`} />
          </mask>
        </defs>
        <g className="mchat-hex-base">
          {geometry.all.map((points, index) => (
            <polygon key={`b${index}`} points={points} />
          ))}
        </g>
        <g className="mchat-hex-corners" mask={`url(#${id}m)`}>
          {geometry.all.map((points, index) => (
            <polygon key={`c${index}`} points={points} />
          ))}
        </g>
        <g className="mchat-hex-wave">
          {geometry.fills.map((points, index) => (
            <polygon
              key={`f${index}`}
              points={points}
              className="mchat-hex-fill"
              style={cellStyle(index + 3, 0.5)}
            />
          ))}
          {geometry.waveLeft.map((points, index) => (
            <polygon
              key={`l${index}`}
              points={points}
              className="mchat-hex-cell"
              style={cellStyle(index, 0)}
            />
          ))}
          {geometry.waveRight.map((points, index) => (
            <polygon
              key={`r${index}`}
              points={points}
              className="mchat-hex-cell"
              style={cellStyle(index + 7, 0.9)}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Mobile screen, header and menu item                                        */
/* -------------------------------------------------------------------------- */

export function MobileChatScreen({
  children,
  className = "",
  signalConversation = true,
  background = true,
}: {
  children: ReactNode;
  className?: string;
  signalConversation?: boolean;
  background?: boolean;
}) {
  const viewport = useMobileChatViewport();
  useMobileConversationSignal(signalConversation);
  return (
    <div
      className={`mchat-screen ${className}`}
      data-mchat-screen="true"
      style={{
        height: viewport.height ? `${viewport.height}px` : undefined,
        transform: viewport.offsetTop
          ? `translate3d(0, ${viewport.offsetTop}px, 0)`
          : undefined,
      }}
    >
      {background ? <MobileHoneycombBackground /> : null}
      <div className="mchat-content">{children}</div>
    </div>
  );
}

export function MobileMenuItem({
  label,
  icon,
  onClick,
  disabled = false,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onClick}
      className="mchat-menu-item"
    >
      <span className="mchat-menu-icon">{icon}</span>
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

export function MobileChatHeader({
  title,
  subtitle,
  avatarName,
  avatarUrl,
  group = false,
  online = false,
  backHref,
  onBack,
  backLabel,
  onCall,
  callLabel,
  onVideo,
  videoLabel,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  menuLabel,
  menu,
  search,
}: {
  title: string;
  subtitle?: string | null;
  avatarName: string;
  avatarUrl?: string | null;
  group?: boolean;
  online?: boolean;
  backHref?: string;
  onBack?: () => void;
  backLabel: string;
  onCall: () => void;
  callLabel: string;
  onVideo: () => void;
  videoLabel: string;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  menuLabel: string;
  menu: ReactNode;
  search?: ReactNode;
}) {
  const backContent = <ArrowLeft size={27} strokeWidth={2.15} aria-hidden="true" />;
  return (
    <header className="mchat-header">
      <div className="mchat-head-row">
        {backHref ? (
          <Link href={backHref} className="mchat-back" aria-label={backLabel}>
            {backContent}
          </Link>
        ) : (
          <button type="button" className="mchat-back" aria-label={backLabel} onClick={onBack}>
            {backContent}
          </button>
        )}

        <MobileChatAvatar
          src={avatarUrl}
          name={avatarName}
          group={group}
          online={online}
          size={42}
          className="mchat-head-avatar"
        />

        <div className="mchat-head-text">
          <h1 className="mchat-head-title">{title}</h1>
          {subtitle ? <p className="mchat-head-sub">{subtitle}</p> : null}
        </div>

        <div className="mchat-head-actions">
          <button type="button" className="mchat-oct-btn" aria-label={callLabel} onClick={onCall}>
            <MobileChatOct>
              <Phone size={19} strokeWidth={1.9} aria-hidden="true" />
            </MobileChatOct>
          </button>
          <button type="button" className="mchat-oct-btn" aria-label={videoLabel} onClick={onVideo}>
            <MobileChatOct>
              <Video size={20} strokeWidth={1.9} aria-hidden="true" />
            </MobileChatOct>
          </button>
          <div className="mchat-more-wrap">
            <button
              type="button"
              className="mchat-oct-btn"
              aria-label={menuLabel}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={onToggleMenu}
            >
              <MobileChatOct>
                <MoreHorizontal size={22} strokeWidth={2.1} aria-hidden="true" />
              </MobileChatOct>
            </button>
            {menuOpen ? (
              <AnchoredMenu
                label={menuLabel}
                className="right-0 top-[calc(100%+8px)] w-60"
                innerClassName="mchat-menu-panel"
                onClose={onCloseMenu}
              >
                {menu}
              </AnchoredMenu>
            ) : null}
          </div>
        </div>
      </div>
      {search ? <div className="mchat-search-slot">{search}</div> : null}
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* DM message list                                                            */
/* -------------------------------------------------------------------------- */

function forwardedName(meta: Record<string, unknown> | undefined): string | null {
  const forwarded = meta?.forwarded;
  if (!forwarded || typeof forwarded !== "object" || Array.isArray(forwarded)) return null;
  const name = (forwarded as { senderName?: unknown }).senderName;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

function DaySeparator({ label }: { label: string }) {
  return (
    <div className="mchat-date">
      <span className="mchat-date-line" aria-hidden="true" />
      <span className="mchat-date-pill">{label}</span>
      <span className="mchat-date-line" aria-hidden="true" />
    </div>
  );
}

export function MobileDmMessageList({
  messages,
  viewerId,
  peerId,
  activeActionsId,
  onActiveActionsChange,
  onReply,
  onDelete,
  onReact,
  onPin,
  onEdit,
  onForwarded,
  onNotify,
  onOpenImage,
  onOpenRoom,
  onJumpTo,
  ownSeen,
  isLeader = false,
}: {
  messages: ChatMsg[];
  viewerId?: string;
  peerId?: string | null;
  activeActionsId?: string | null;
  onActiveActionsChange?: (id: string | null) => void;
  onReply?: (msg: ChatMsg) => void;
  onDelete?: (msg: ChatMsg) => void | Promise<void>;
  onReact?: (msg: ChatMsg, emoji: string) => void;
  onPin?: (msg: ChatMsg) => void;
  onEdit?: (msg: ChatMsg) => void;
  onForwarded?: () => void;
  onNotify?: (message: string) => void;
  onOpenImage?: (msg: ChatMsg) => void;
  onOpenRoom?: (roomId: string) => void;
  onJumpTo?: (messageId: string) => void;
  ownSeen?: (msg: ChatMsg) => boolean;
  isLeader?: boolean;
}) {
  const nodes: ReactNode[] = [];
  let previousDay = "";

  for (const msg of messages) {
    const createdIso = msg.createdAt ?? null;
    if (createdIso) {
      const day = chatDayLabel(createdIso);
      if (day !== previousDay) {
        previousDay = day;
        nodes.push(<DaySeparator key={`day-${day}-${msg.id}`} label={day} />);
      }
    }

    if (msg.kind === "system") {
      nodes.push(
        <RoomSystemLine
          key={msg.id}
          mobile
          body={msg.text}
          meta={msg.meta}
          viewerId={viewerId ?? ""}
          onOpenRoom={onOpenRoom}
        />,
      );
      continue;
    }

    if (msg.kind === "call" && viewerId) {
      nodes.push(
        <div key={msg.id} className="mchat-call-line">
          <CallHistoryCard
            meta={msg.meta ?? {}}
            viewerId={viewerId}
            conversationId={msg.conversationId ?? null}
            peerId={peerId ?? msg.peerId ?? null}
            participantCount={1}
          />
        </div>,
      );
      continue;
    }

    const deleted = Boolean(msg.deletedAt) || msg.text === "Message deleted";
    const hasBody = !deleted && msg.text.trim().length > 0;
    const hasMedia =
      !deleted && (msg.kind === "image" || msg.kind === "gif") && Boolean(msg.attachmentUrl);
    const hasPdf = !deleted && msg.kind === "pdf";
    const isMediaOnly = hasMedia && !hasBody && !msg.replyTo;
    const forwarded = forwardedName(msg.meta);
    const actionsDisabled =
      deleted || Boolean(msg.pending) || !onReact || !onDelete;
    const timeLabel = createdIso ? chatMessageTime(createdIso) : msg.time;
    const seen = Boolean(ownSeen?.(msg));
    const senderName = msg.own ? "You" : msg.name;

    const media = hasMedia ? (
      <div className="mchat-media">
        {msg.attachmentUrl && onOpenImage ? (
          <button
            type="button"
            className="mchat-media-btn"
            onClick={() => onOpenImage(msg)}
            aria-label={msg.kind === "gif" ? "View GIF" : "View image"}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={msg.attachmentUrl}
              alt={msg.kind === "gif" ? "GIF" : "Shared image"}
              loading="lazy"
              draggable={false}
            />
          </button>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={msg.attachmentUrl ?? undefined}
            alt={msg.kind === "gif" ? "GIF" : "Shared image"}
            loading="lazy"
            draggable={false}
          />
        )}
        {msg.kind === "gif" ? <span className="mchat-gif-label">GIF</span> : null}
      </div>
    ) : null;

    const pdf = hasPdf ? (
      msg.attachmentUrl ? (
        <a
          href={msg.attachmentUrl}
          target="_blank"
          rel="noreferrer"
          className="mchat-pdf"
        >
          <FileText size={18} aria-hidden="true" />
          <span className="min-w-0 truncate">{msg.filename ?? "Document.pdf"}</span>
        </a>
      ) : (
        <span className="mchat-pdf">
          <FileText size={18} aria-hidden="true" />
          <span className="min-w-0 truncate">{msg.filename ?? "Document.pdf"}</span>
        </span>
      )
    ) : null;

    const quote = msg.replyTo ? (
      msg.replyToId && onJumpTo ? (
        <button
          type="button"
          className="mchat-quote"
          onClick={() => onJumpTo(msg.replyToId as string)}
        >
          <span className="mchat-quote-label">Replying to</span>
          <span className="mchat-quote-text">{msg.replyTo}</span>
        </button>
      ) : (
        <div className="mchat-quote">
          <span className="mchat-quote-label">Replying to</span>
          <span className="mchat-quote-text">{msg.replyTo}</span>
        </div>
      )
    ) : null;

    const bubbleContent = deleted ? (
      <div className={`mchat-bubble ${msg.own ? "mchat-bubble--own" : "mchat-bubble--other"}`}>
        <span className="mchat-deleted">Message removed</span>
      </div>
    ) : isMediaOnly ? (
      media
    ) : (
      <div className={`mchat-bubble ${msg.own ? "mchat-bubble--own" : "mchat-bubble--other"}`}>
        {forwarded ? <p className="mchat-forwarded">Forwarded from {forwarded}</p> : null}
        {quote}
        {hasMedia && !isMediaOnly ? media : null}
        {pdf}
        {hasBody ? <p className="mchat-text">{msg.text}</p> : null}
        {!hasBody && !hasMedia && !hasPdf ? (
          <p className="mchat-deleted">Message</p>
        ) : null}
      </div>
    );

    nodes.push(
      <div
        key={msg.id}
        id={`message-${msg.id}`}
        data-message-id={msg.id}
        className={`mchat-dm-item ${msg.own ? "mchat-dm-item--own" : "mchat-dm-item--other"} ${
          msg.pending ? "opacity-70" : ""
        }`}
      >
        <div className="mchat-dm-content">
          <MessageActionWrapper
            messageId={msg.id}
            mine={msg.own}
            text={deleted ? "" : msg.text}
            hasBody={hasBody}
            kind={msg.kind}
            canEdit={Boolean(msg.canEdit && onEdit)}
            canPin={isLeader && Boolean(onPin)}
            pinned={Boolean(msg.pinnedAt)}
            canDelete={(msg.canDelete ?? msg.own) && msg.own}
            createdAt={createdIso ?? undefined}
            senderName={senderName}
            editedAt={msg.editedAt}
            pinnedAt={msg.pinnedAt}
            reactions={msg.reactions ?? []}
            active={activeActionsId === msg.id}
            setActive={(open) => onActiveActionsChange?.(open ? msg.id : null)}
            onReply={() => onReply?.(msg)}
            onEdit={() => onEdit?.(msg)}
            onPin={() => onPin?.(msg)}
            onDelete={() => onDelete?.(msg)}
            onReact={(emoji) => onReact?.(msg, emoji)}
            onNotify={onNotify}
            onForwarded={onForwarded}
            disabled={actionsDisabled}
            className="mchat-action-wrap"
          >
            {bubbleContent}
          </MessageActionWrapper>

          {!deleted && (msg.reactions?.length ?? 0) > 0 ? (
            <MessageReactions
              reactions={msg.reactions ?? []}
              align={msg.own ? "end" : "start"}
              onToggle={(emoji) => onReact?.(msg, emoji)}
            />
          ) : null}

          {msg.own ? (
            <div className={`mchat-meta mchat-meta--own ${seen ? "mchat-meta--read" : ""}`}>
              <span>{timeLabel}</span>
              {msg.pending ? (
                <span className="mchat-sending">Sending…</span>
              ) : (
                <CheckCheck size={16} strokeWidth={2.2} aria-label="Read receipt" />
              )}
            </div>
          ) : (
            <div className="mchat-meta mchat-meta--other">
              <span>{timeLabel}</span>
              {msg.editedAt ? <span>· edited</span> : null}
            </div>
          )}
        </div>
      </div>,
    );
  }

  return <div className="mchat-dm-list">{nodes}</div>;
}

/* -------------------------------------------------------------------------- */
/* Staged attachment preview + composer                                       */
/* -------------------------------------------------------------------------- */

export function MobileAttachmentPreview({
  kind,
  filename,
  bytes,
  previewUrl,
  onClear,
}: {
  kind: "pdf" | "image" | "gif";
  filename: string;
  bytes: number;
  previewUrl: string | null;
  onClear: () => void;
}) {
  return (
    <div className="mchat-staged">
      {kind === "pdf" || !previewUrl ? (
        <span className="mchat-staged-icon">
          <FileText size={18} aria-hidden="true" />
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="Selected attachment preview" className="mchat-staged-thumb" />
      )}
      <span className="min-w-0 flex-1">
        <span className="mchat-staged-name">{filename}</span>
        <span className="mchat-staged-meta">
          {kind === "pdf" ? "PDF" : kind === "gif" ? "GIF" : "Image"} · {formatBytes(bytes)}
        </span>
      </span>
      <button
        type="button"
        className="mchat-staged-remove"
        onClick={onClear}
        aria-label="Remove attachment"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function MobileChatComposer({
  text,
  onTextChange,
  onTextBlur,
  textareaRef,
  placeholder,
  canSend,
  sending,
  onSend,
  onPickFile,
  onOpenGif,
  onInsertEmoji,
  onSignal,
  editing = false,
  onCancelEdit,
  replyingTo = null,
  onCancelReply,
  typingNames = [],
  error = null,
  topContent = null,
}: {
  text: string;
  onTextChange: (value: string) => void;
  onTextBlur?: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  placeholder: string;
  canSend: boolean;
  sending: boolean;
  onSend: () => void;
  onPickFile?: (kind: "pdf" | "image", file: File) => void;
  onOpenGif?: () => void;
  onInsertEmoji: (emoji: string) => void;
  onSignal?: () => void;
  editing?: boolean;
  onCancelEdit?: () => void;
  replyingTo?: { author: string; text: string } | null;
  onCancelReply?: () => void;
  typingNames?: string[];
  error?: string | null;
  topContent?: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const visibleTypists = typingNames.filter(Boolean).slice(0, 3);
  const typingLabel =
    visibleTypists.length === 0
      ? null
      : visibleTypists.length === 1
        ? `${visibleTypists[0]} is typing`
        : visibleTypists.length === 2
          ? `${visibleTypists[0]} and ${visibleTypists[1]} are typing`
          : "Several people are typing";

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    const next = Math.min(Math.max(el.scrollHeight, 22), 104);
    el.style.height = `${next}px`;
  }, [text, textareaRef]);

  useEffect(() => {
    return () => setMobileComposerTyping(false);
  }, []);

  useEffect(() => {
    if (!menuOpen && !emojiOpen) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest(".mchat-plus-wrap") || target?.closest(".mchat-emoji-pop")) return;
      setMenuOpen(false);
      setEmojiOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setEmojiOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, emojiOpen]);

  const pickFile = (kind: "pdf" | "image", file: File | null) => {
    if (!file) return;
    onPickFile?.(kind, file);
  };

  const hasTopContent = Boolean(topContent || typingLabel || editing || replyingTo || error);

  return (
    <footer className="mchat-composer">
      {hasTopContent ? (
        <div className="mchat-composer-top">
          {topContent}
          {typingLabel ? (
            <p className="mchat-typing" aria-live="polite">
              {typingLabel}
            </p>
          ) : null}
          {editing ? (
            <div className="mchat-composer-banner">
              <span className="min-w-0 flex-1">
                <span className="mchat-banner-title">Editing message</span>
                <span className="mchat-banner-body">{text.trim() || "Message"}</span>
              </span>
              <button
                type="button"
                className="mchat-banner-close"
                aria-label="Cancel edit"
                onClick={onCancelEdit}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ) : replyingTo ? (
            <div className="mchat-composer-banner">
              <span className="min-w-0 flex-1">
                <span className="mchat-banner-title">Replying to {replyingTo.author}</span>
                <span className="mchat-banner-body">{replyingTo.text}</span>
              </span>
              <button
                type="button"
                className="mchat-banner-close"
                aria-label="Cancel reply"
                onClick={onCancelReply}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {error ? (
            <p role="alert" className="mchat-composer-error">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mchat-composer-row" ref={rowRef}>
        <div className="mchat-plus-wrap">
          {menuOpen ? (
            <div className="mchat-attach-pop" role="menu" aria-label="Attach">
              <button
                type="button"
                role="menuitem"
                className="mchat-attach-item"
                onClick={() => {
                  setMenuOpen(false);
                  pdfInputRef.current?.click();
                }}
              >
                <MobileChatOct>
                  <FileText size={17} aria-hidden="true" />
                </MobileChatOct>
                PDF
              </button>
              <button
                type="button"
                role="menuitem"
                className="mchat-attach-item"
                onClick={() => {
                  setMenuOpen(false);
                  imageInputRef.current?.click();
                }}
              >
                <MobileChatOct>
                  <ImageIcon size={17} aria-hidden="true" />
                </MobileChatOct>
                Images
              </button>
              <button
                type="button"
                role="menuitem"
                className="mchat-attach-item"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenGif?.();
                }}
              >
                <MobileChatOct>
                  <Film size={17} aria-hidden="true" />
                </MobileChatOct>
                GIF
              </button>
              <button
                type="button"
                role="menuitem"
                className="mchat-attach-item"
                onClick={() => {
                  setMenuOpen(false);
                  setEmojiOpen(true);
                  window.requestAnimationFrame(() => textareaRef.current?.focus());
                }}
              >
                <MobileChatOct>
                  <Smile size={17} aria-hidden="true" />
                </MobileChatOct>
                Emoji
              </button>
            </div>
          ) : null}
          {emojiOpen ? (
            <div className="mchat-emoji-pop" role="group" aria-label="Emoji">
              {MOBILE_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="mchat-emoji-item"
                  aria-label={`Insert emoji ${emoji}`}
                  onClick={() => {
                    onInsertEmoji(emoji);
                    setEmojiOpen(false);
                    window.requestAnimationFrame(() => textareaRef.current?.focus());
                  }}
                >
                  <span aria-hidden="true">{emoji}</span>
                </button>
              ))}
            </div>
          ) : null}

          <button
            type="button"
            className="mchat-oct-btn mchat-plus-btn"
            aria-label="Attach"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            disabled={editing || sending}
            onClick={() => {
              setEmojiOpen(false);
              setMenuOpen((open) => !open);
            }}
          >
            <MobileChatOct>
              <Plus
                size={25}
                strokeWidth={2.1}
                className="mchat-plus-icon"
                data-open={menuOpen ? "true" : "false"}
                aria-hidden="true"
              />
            </MobileChatOct>
          </button>

          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="mchat-file-input"
            tabIndex={-1}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              event.target.value = "";
              pickFile("pdf", file);
            }}
          />
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="mchat-file-input"
            tabIndex={-1}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              event.target.value = "";
              pickFile("image", file);
            }}
          />
        </div>

        <div className="mchat-input-shell">
          <textarea
            ref={textareaRef}
            value={text}
            rows={1}
            maxLength={CHAT_MAX_BODY}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(event) => onTextChange(event.target.value)}
            onFocus={() => setMobileComposerTyping(true)}
            onBlur={() => {
              setMobileComposerTyping(false);
              onTextBlur?.();
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                if (canSend && !sending) onSend();
              }
            }}
            className="mchat-input"
          />
          {onSignal ? (
            <button
              type="button"
              className="mchat-globe"
              aria-label="Create Signal"
              title="Create Signal"
              disabled={sending}
              onClick={onSignal}
            >
              <MobileWebGlyph size={22} />
            </button>
          ) : (
            <span className="mchat-globe" aria-hidden="true">
              <MobileWebGlyph size={22} />
            </span>
          )}
        </div>

        <button
          type="button"
          className="mchat-oct-btn mchat-send-btn"
          data-ready={canSend && !sending ? "true" : "false"}
          disabled={!canSend || sending}
          aria-label={editing ? "Save edit" : "Send message"}
          onClick={onSend}
        >
          <MobileChatOct>
            {sending ? (
              <Loader2 size={18} className="mchat-spin" aria-hidden="true" />
            ) : (
              <Send
                size={19}
                fill="currentColor"
                strokeWidth={1.6}
                className="mchat-send-plane"
                aria-hidden="true"
              />
            )}
          </MobileChatOct>
        </button>
      </div>
    </footer>
  );
}

export function MobileChatEmpty({ text }: { text: string }) {
  return <div className="mchat-empty">{text}</div>;
}
