"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, Video, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSidebar } from "@/components/shell/sidebar-context";
import { markSidebarSectionSeen } from "@/components/shell/sidebar-seen";
import { GiphyPicker } from "@/components/messages/giphy/GiphyPicker";
import {
  directUploadErrorMessage,
} from "@/components/messages/direct/direct-attachments";
import {
  imageSize,
  newId,
} from "@/components/messages/chat/chat-ui";
import { OctAvatar } from "@/components/messages/messages-ui";
import { SuggestSheet } from "@/components/suggy/suggest-sheet";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  startDirectConversation,
  sendDirectMessage,
  markDirectConversationRead,
  openDirectThreadAction,
  type DirectAttachmentInput,
} from "@/lib/actions/direct-messages";
import type {
  DirectMessage,
  DirectPeer,
} from "@/lib/data/direct-messages";
import type { GiphyMedia } from "@/lib/giphy-types";
import {
  clockTime,
  isChatMsg,
  isReferenceActiveNow,
  lastThreadMessage,
  MESSAGES_OWN_AVATAR,
  messagePreview,
  REFERENCE_CONVERSATIONS,
  REFERENCE_THREADS,
  referencePersonByUsername,
  type ChatMsg,
  type MessagePerson,
  type SentOverlay,
} from "@/lib/messages-reference";
import { profilePath } from "@/lib/urls";
import { ConversationList } from "./ConversationList";
import { ChatPanel, EmptyChatPanel } from "./ChatPanel";
import { ProfileDetailsPanel } from "./ProfileDetailsPanel";
import type {
  ComposerPayload,
  ComposerResult,
  ComposerAttachment,
} from "./MessageComposer";
import type { ConversationView, RealThreadPayload } from "./types";

export type MessagesClientProps = {
  me: { id: string; name: string };
  initialRealThread: RealThreadPayload | null;
  initialReferenceId?: string | null;
  candidates: DirectPeer[];
  referencePeerIds: Record<string, string>;
  groups: { id: string; name: string; slug: string }[];
};

type OutgoingPayload = ComposerPayload & { giphy?: GiphyMedia | null };
type CallState = { mode: "voice" | "video"; name: string; avatar: string | null; activeNow: boolean };
type SuggyContext = { title: string; body: string };

function cloneReferenceThreads(): Record<string, ChatMsg[]> {
  const copy: Record<string, ChatMsg[]> = {};
  for (const [id, list] of Object.entries(REFERENCE_THREADS)) {
    copy[id] = list.map((message) => ({ ...message }));
  }
  return copy;
}

function mergeOverlay(
  base: Record<string, ChatMsg[]>,
  overlay: SentOverlay
): Record<string, ChatMsg[]> {
  const next: Record<string, ChatMsg[]> = { ...base };
  for (const [contactId, extra] of Object.entries(overlay)) {
    const existing = next[contactId] ?? [];
    const seen = new Set(existing.map((message) => message.id));
    const fresh = extra
      .filter((message) => !seen.has(message.id))
      .map((message) => ({ ...message, own: true, avatar: MESSAGES_OWN_AVATAR }));
    if (fresh.length > 0) next[contactId] = [...existing, ...fresh];
  }
  return next;
}

function realKeyOf(peer: { id: string; username: string | null }): string {
  return `real:${peer.username ?? peer.id}`;
}

function directToChatMsg(
  message: DirectMessage,
  peer: DirectPeer,
  meId: string
): ChatMsg {
  const mine = message.senderId === meId;
  const kind: ChatMsg["kind"] = message.deletedAt
    ? "text"
    : message.kind === "image" || message.kind === "gif" || message.kind === "pdf"
      ? message.kind
      : "text";
  const filename =
    message.meta && typeof message.meta.filename === "string"
      ? message.meta.filename
      : null;
  return {
    id: message.id,
    own: mine,
    name: mine ? "You" : message.senderName || peer.name,
    avatar: mine ? MESSAGES_OWN_AVATAR : message.senderAvatarUrl ?? peer.avatarUrl ?? "",
    text: message.deletedAt ? "Message deleted" : message.body,
    time: clockTime(message.createdAt),
    kind,
    attachmentUrl: message.deletedAt ? null : message.attachmentUrl,
    attachmentMime: message.deletedAt ? null : message.attachmentMime,
    filename,
    createdAt: message.createdAt,
    pending: message.id.startsWith("pending-"),
  };
}

function sortMessages(messages: DirectMessage[]): DirectMessage[] {
  return [...messages].sort(
    (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt)
  );
}

async function uploadChatAttachment(
  conversationId: string,
  userId: string,
  attachment: ComposerAttachment
): Promise<{ input: DirectAttachmentInput; path: string }> {
  const ext =
    attachment.mime === "image/jpeg"
      ? "jpg"
      : attachment.mime === "application/pdf"
        ? "pdf"
        : attachment.mime.split("/")[1];
  const path = `${conversationId}/${userId}/${newId()}.${ext}`;
  const sb = supabaseBrowser();
  const { error } = await sb.storage.from("chat").upload(path, attachment.file, {
    contentType: attachment.mime,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) {
    throw new Error(directUploadErrorMessage(error.message, attachment.kind));
  }
  let width: number | null = null;
  let height: number | null = null;
  if (attachment.kind !== "pdf") {
    const size = await imageSize(attachment.file);
    width = size.width;
    height = size.height;
  }
  return {
    path,
    input: {
      kind: attachment.kind,
      path,
      mime: attachment.mime,
      bytes: attachment.bytes,
      width,
      height,
      filename: attachment.filename,
    },
  };
}

export function MessagesClient({
  me,
  initialRealThread,
  initialReferenceId = null,
  candidates,
  referencePeerIds,
  groups,
}: MessagesClientProps) {
  const router = useRouter();
  const { collapsed } = useSidebar();
  const [threads, setThreads] = useState<Record<string, ChatMsg[]>>(() =>
    cloneReferenceThreads()
  );
  const overlayRef = useRef<SentOverlay>({});
  const [realThreads, setRealThreads] = useState<Record<string, RealThreadPayload>>(
    () =>
      initialRealThread
        ? { [initialRealThread.key]: initialRealThread }
        : {}
  );
  const [realPending, setRealPending] = useState<Record<string, ChatMsg[]>>({});
  const initialKey = initialRealThread
    ? initialRealThread.key
    : initialReferenceId
      ? `ref:${initialReferenceId}`
      : null;
  const [activeKey, setActiveKey] = useState<string | null>(initialKey);
  const [mobileThread, setMobileThread] = useState(Boolean(initialKey));
  const [query, setQuery] = useState("");
  const [readKeys, setReadKeys] = useState<Set<string>>(
    () =>
      new Set([
        ...REFERENCE_CONVERSATIONS.map((person) => `ref:${person.id}`),
        ...(initialKey?.startsWith("ref:") ? [initialKey] : []),
      ])
  );
  const [mutedKeys, setMutedKeys] = useState<Set<string>>(() => new Set());
  const [blockedKeys, setBlockedKeys] = useState<Set<string>>(() => new Set());
  const [archivedKeys, setArchivedKeys] = useState<Set<string>>(() => new Set());
  const [rightOpen, setRightOpen] = useState(false);
  const [startingPeerId, setStartingPeerId] = useState<string | null>(null);
  const [dbConversationIds, setDbConversationIds] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [call, setCall] = useState<CallState | null>(null);
  const [gifOpen, setGifOpen] = useState(false);
  const [gifBusy, setGifBusy] = useState(false);
  const [gifError, setGifError] = useState<string | null>(null);
  const [suggyContext, setSuggyContext] = useState<SuggyContext | null>(null);
  const [suggyKey, setSuggyKey] = useState(0);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  // Viewing Messages clears the sidebar badge for both sidebars.
  useEffect(() => {
    markSidebarSectionSeen("messages", me.id);
  }, [me.id]);

  // Load locally persisted messages sent to reference contacts.
  useEffect(() => {
    const load = () => {
      try {
        const raw = window.localStorage.getItem(`ds.messages.sent.v1:${me.id}`);
        if (!raw) return;
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return;
        const overlay: SentOverlay = {};
        for (const [contactId, list] of Object.entries(
          parsed as Record<string, unknown>
        )) {
          if (!Array.isArray(list)) continue;
          const messages = list
            .filter(isChatMsg)
            .filter(
              (message) =>
                !(
                  message.attachmentUrl &&
                  message.attachmentUrl.startsWith("blob:")
                )
            )
            .map((message) => ({
              ...message,
              own: true,
              avatar: MESSAGES_OWN_AVATAR,
            }));
          if (messages.length > 0) overlay[contactId] = messages;
        }
        overlayRef.current = overlay;
        if (Object.keys(overlay).length > 0) {
          setThreads((previous) => mergeOverlay(previous, overlay));
        }
      } catch {
        // Ignore malformed or unavailable local storage.
      }
    };
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [me.id]);

  // Keep the Messages view locked to the viewport and above the mobile keyboard.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const update = () => {
      if (!window.visualViewport || window.innerWidth >= 768) {
        setViewportHeight(null);
        return;
      }
      setViewportHeight(Math.round(window.visualViewport.height));
    };
    const timer = window.setTimeout(update, 0);
    window.visualViewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      window.visualViewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (!call) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCall(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [call]);

  useEffect(() => {
    if (!gifOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !gifBusy) setGifOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gifOpen, gifBusy]);

  const referenceViews: ConversationView[] = REFERENCE_CONVERSATIONS.filter(
    (person) => !archivedKeys.has(`ref:${person.id}`)
  ).map((person) => {
    const key = `ref:${person.id}`;
    const list = threads[person.id] ?? [];
    const last = lastThreadMessage(list);
    const peerId = referencePeerIds[person.username] ?? null;
    const unread = activeKey === key || readKeys.has(key) ? 0 : person.unread;
    return {
      key,
      kind: "reference",
      id: person.id,
      name: person.name,
      handle: person.handle,
      username: person.username,
      avatar: person.avatar,
      note: person.note,
      presence: person.presence,
      activeNow: isReferenceActiveNow(person),
      unread,
      preview: messagePreview(last),
      time: last?.time ?? "",
      muted: mutedKeys.has(key),
      blocked: blockedKeys.has(key),
      realProfileHref: peerId ? `/@${person.username}` : null,
      realPeerId: peerId,
      conversationId: peerId ? dbConversationIds[peerId] ?? null : null,
      messages: list,
    };
  });

  const realViews: ConversationView[] = Object.entries(realThreads)
    .filter(([key]) => !archivedKeys.has(key))
    .map(([key, real]) => {
      const persisted = real.messages.map((message) =>
        directToChatMsg(message, real.peer, real.me.id)
      );
      const messages = [...persisted, ...(realPending[key] ?? [])];
      const last = lastThreadMessage(messages);
      const username = real.peer.username ?? real.peer.id;
      return {
        key,
        kind: "real",
        id: real.peer.id,
        name: real.peer.name,
        handle: `@${username}`,
        username,
        avatar: real.peer.avatarUrl,
        note: "Direct message",
        presence: "hidden" as const,
        activeNow: false,
        unread: 0,
        preview: last ? messagePreview(last) : "Start the conversation",
        time: last?.time ?? "",
        muted: mutedKeys.has(key),
        blocked: blockedKeys.has(key),
        realProfileHref: real.peer.username
          ? profilePath(real.peer.username)
          : null,
        realPeerId: real.peer.id,
        conversationId: real.conversationId,
        messages,
      } satisfies ConversationView;
    });

  const allViews = [...referenceViews, ...realViews];
  const activeView = allViews.find((view) => view.key === activeKey) ?? null;
  const trimmedQuery = query.trim().toLowerCase();
  const visibleViews = allViews.filter((view) => {
    if (!trimmedQuery) return true;
    return [view.name, view.handle, view.preview].some((field) =>
      field.toLowerCase().includes(trimmedQuery)
    );
  });

  const activeRealConversationId =
    activeView?.kind === "real" ? activeView.conversationId : null;
  useEffect(() => {
    if (!activeRealConversationId) return;
    void markDirectConversationRead(activeRealConversationId).catch(() => {});
  }, [activeRealConversationId]);

  const selectKey = (key: string) => {
    setActiveKey(key);
    setMobileThread(true);
    setReadKeys((previous) => new Set(previous).add(key));
    setRightOpen(false);
    setCall(null);
  };

  const markRead = (key: string) => {
    setReadKeys((previous) => new Set(previous).add(key));
    showToast("Marked as read");
  };

  const toggleMute = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    const willMute = !mutedKeys.has(key);
    setMutedKeys((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    if (view) {
      showToast(
        willMute
          ? `Notifications muted for ${view.name}`
          : `Notifications unmuted for ${view.name}`
      );
    }
  };

  const toggleBlock = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    const willBlock = !blockedKeys.has(key);
    setBlockedKeys((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    if (view) showToast(willBlock ? `${view.name} blocked` : `${view.name} unblocked`);
  };

  const archiveConversation = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    setArchivedKeys((previous) => new Set(previous).add(key));
    if (activeKey === key) {
      setActiveKey(null);
      setMobileThread(false);
      setRightOpen(false);
    }
    if (view) showToast(`${view.name} archived`);
  };

  const openProfile = (view: ConversationView) => {
    if (view.realProfileHref) {
      router.push(view.realProfileHref);
      return;
    }
    setRightOpen(true);
    showToast(`Showing ${view.name}'s profile details`);
  };

  const persistOverlayMessage = (contactId: string, message: ChatMsg) => {
    const next: SentOverlay = {
      ...overlayRef.current,
      [contactId]: [...(overlayRef.current[contactId] ?? []), message],
    };
    overlayRef.current = next;
    try {
      window.localStorage.setItem(
        `ds.messages.sent.v1:${me.id}`,
        JSON.stringify(next)
      );
    } catch {
      // Local overlay is best-effort; the message is still visible now.
    }
  };

  const persistReferencePayload = async (
    person: MessagePerson,
    payload: OutgoingPayload
  ) => {
    const peerId = referencePeerIds[person.username];
    if (!peerId) return;
    if (!payload.text.trim() && !payload.attachment && !payload.giphy) return;
    try {
      let conversationId = dbConversationIds[peerId];
      if (!conversationId) {
        const started = await startDirectConversation(peerId);
        if (!started.ok) return;
        conversationId = started.conversationId;
        setDbConversationIds((previous) => ({
          ...previous,
          [peerId]: conversationId as string,
        }));
      }
      let uploadedPath: string | null = null;
      try {
        let attachmentInput: DirectAttachmentInput | null = null;
        if (payload.attachment) {
          const uploaded = await uploadChatAttachment(
            conversationId,
            me.id,
            payload.attachment
          );
          uploadedPath = uploaded.path;
          attachmentInput = uploaded.input;
        }
        const result = await sendDirectMessage({
          conversationId,
          body: payload.text.trim(),
          giphy: payload.giphy
            ? {
                id: payload.giphy.id,
                url: payload.giphy.url,
                surface: payload.giphy.surface,
                width: payload.giphy.width,
                height: payload.giphy.height,
              }
            : null,
          attachment: payload.giphy ? null : attachmentInput,
        });
        if (!result.ok) throw new Error(result.error);
      } catch (cause) {
        if (uploadedPath) {
          void supabaseBrowser()
            .storage.from("chat")
            .remove([uploadedPath])
            .catch(() => {});
        }
        console.warn("Reference message persisted locally only", cause);
      }
    } catch (cause) {
      console.warn("Reference conversation could not be opened", cause);
    }
  };

  const sendReference = (view: ConversationView, payload: OutgoingPayload) => {
    const person =
      REFERENCE_CONVERSATIONS.find((entry) => entry.id === view.id) ?? null;
    if (!person) return { ok: false as const, error: "Conversation not found." };
    const attachmentUrl = payload.giphy
      ? payload.giphy.url
      : payload.attachment
        ? URL.createObjectURL(payload.attachment.file)
        : null;
    const kind: ChatMsg["kind"] = payload.giphy
      ? "gif"
      : payload.attachment
        ? payload.attachment.kind
        : "text";
    const message: ChatMsg = {
      id: `local-${newId()}`,
      own: true,
      name: me.name || "Captain Levi",
      avatar: MESSAGES_OWN_AVATAR,
      text: payload.text.trim(),
      time: clockTime(),
      kind,
      attachmentUrl,
      attachmentMime: payload.giphy
        ? "image/gif"
        : payload.attachment?.mime ?? null,
      filename: payload.attachment?.filename ?? null,
      createdAt: new Date().toISOString(),
    };
    setThreads((previous) => ({
      ...previous,
      [view.id]: [...(previous[view.id] ?? []), message],
    }));
    if (!message.attachmentUrl || !message.attachmentUrl.startsWith("blob:")) {
      persistOverlayMessage(view.id, message);
    }
    void persistReferencePayload(person, payload);
    return { ok: true as const };
  };

  const sendReal = async (
    key: string,
    payload: OutgoingPayload
  ): Promise<ComposerResult> => {
    const data = realThreads[key];
    if (!data) return { ok: false, error: "Conversation not found." };
    let conversationId = data.conversationId;
    if (!conversationId) {
      try {
        const started = await startDirectConversation(data.peer.id);
        if (!started.ok) return { ok: false, error: started.error };
        conversationId = started.conversationId;
        setRealThreads((previous) =>
          previous[key]
            ? {
                ...previous,
                [key]: { ...previous[key], conversationId: conversationId as string },
              }
            : previous
        );
      } catch {
        return { ok: false, error: "Could not start this conversation. Try again." };
      }
    }
    const activeConversationId = conversationId;
    const pendingId = `pending-${newId()}`;
    const pendingMessage: ChatMsg = {
      id: pendingId,
      own: true,
      name: data.me.name || me.name,
      avatar: MESSAGES_OWN_AVATAR,
      text: payload.text.trim(),
      time: clockTime(),
      kind: payload.giphy ? "gif" : payload.attachment?.kind ?? "text",
      attachmentUrl: payload.giphy?.url ?? payload.attachment?.previewUrl ?? null,
      attachmentMime: payload.giphy
        ? "image/gif"
        : payload.attachment?.mime ?? null,
      filename: payload.attachment?.filename ?? null,
      pending: true,
    };
    setRealPending((previous) => ({
      ...previous,
      [key]: [...(previous[key] ?? []), pendingMessage],
    }));
    let uploadedPath: string | null = null;
    try {
      let attachmentInput: DirectAttachmentInput | null = null;
      if (payload.attachment) {
        const uploaded = await uploadChatAttachment(
          activeConversationId,
          data.me.id,
          payload.attachment
        );
        uploadedPath = uploaded.path;
        attachmentInput = uploaded.input;
      }
      const result = await sendDirectMessage({
        conversationId: activeConversationId,
        body: payload.text.trim(),
        giphy: payload.giphy
          ? {
              id: payload.giphy.id,
              url: payload.giphy.url,
              surface: payload.giphy.surface,
              width: payload.giphy.width,
              height: payload.giphy.height,
            }
          : null,
        attachment: payload.giphy ? null : attachmentInput,
      });
      if (!result.ok) throw new Error(result.error);
      setRealPending((previous) => ({
        ...previous,
        [key]: (previous[key] ?? []).filter((item) => item.id !== pendingId),
      }));
      setRealThreads((previous) => {
        const existing = previous[key];
        if (!existing) return previous;
        const merged = sortMessages([
          ...existing.messages.filter((item) => item.id !== result.message.id),
          result.message,
        ]);
        return {
          ...previous,
          [key]: {
            ...existing,
            conversationId: activeConversationId,
            messages: merged,
          },
        };
      });
      return { ok: true };
    } catch (cause) {
      if (uploadedPath) {
        void supabaseBrowser()
          .storage.from("chat")
          .remove([uploadedPath])
          .catch(() => {});
      }
      setRealPending((previous) => ({
        ...previous,
        [key]: (previous[key] ?? []).filter((item) => item.id !== pendingId),
      }));
      return {
        ok: false,
        error:
          cause instanceof Error && cause.message
            ? cause.message
            : "Could not send your message. Try again.",
      };
    }
  };

  const handleSend = async (payload: ComposerPayload): Promise<ComposerResult> => {
    if (!activeView) return { ok: false, error: "Select a profile to chat." };
    if (activeView.kind === "reference") {
      return sendReference(activeView, payload);
    }
    return sendReal(activeView.key, payload);
  };

  const handleNewConversationPick = async (peer: DirectPeer) => {
    const reference = referencePersonByUsername(peer.username);
    if (reference) {
      selectKey(`ref:${reference.id}`);
      return;
    }
    if (startingPeerId) return;
    setStartingPeerId(peer.id);
    showToast(`Opening conversation with ${peer.name}…`);
    try {
      const result = await openDirectThreadAction(peer.id);
      if (!result.ok) {
        showToast(result.error || "Could not open this conversation.");
        return;
      }
      const thread = result.thread;
      const key = realKeyOf(thread.peer);
      setRealThreads((previous) => ({
        ...previous,
        [key]: {
          key,
          conversationId: thread.conversationId,
          peer: thread.peer,
          me: thread.me,
          messages: thread.messages,
        },
      }));
      selectKey(key);
      if (thread.conversationId) {
        void markDirectConversationRead(thread.conversationId).catch(() => {});
      }
    } catch {
      showToast("Could not open this conversation. Try again.");
    } finally {
      setStartingPeerId(null);
    }
  };

  const openGifPicker = () => {
    setGifError(null);
    setGifOpen(true);
  };

  const handleGifPick = async (media: GiphyMedia) => {
    if (!activeView || gifBusy) return;
    setGifBusy(true);
    setGifError(null);
    if (activeView.kind === "reference") {
      sendReference(activeView, { text: "", attachment: null, giphy: media });
      setGifBusy(false);
      setGifOpen(false);
      return;
    }
    const result = await sendReal(activeView.key, {
      text: "",
      attachment: null,
      giphy: media,
    });
    setGifBusy(false);
    if (!result.ok) {
      setGifError(result.error ?? "Could not send that GIF.");
      return;
    }
    setGifOpen(false);
  };

  const openSuggySheet = (draft: string) => {
    if (!activeView) return;
    const last = lastThreadMessage(activeView.messages);
    const source = draft.trim() || last?.text.trim() || "";
    const cleaned = source.replace(/^You:\s*/i, "");
    const title = cleaned.slice(0, 80);
    const body = draft.trim()
      ? draft.trim()
      : cleaned
        ? `${cleaned}\n\nShared from my conversation with ${activeView.name} (${activeView.handle}).`
        : "";
    setSuggyContext({ title, body });
    setSuggyKey((key) => key + 1);
  };

  const openCall = (mode: "voice" | "video") => {
    if (!activeView) return;
    setCall({
      mode,
      name: activeView.name,
      avatar: activeView.avatar,
      activeNow: activeView.activeNow,
    });
  };

  return (
    <main
      className="messages-page relative flex h-dvh max-h-dvh w-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)]"
      style={viewportHeight ? { height: `${viewportHeight}px` } : undefined}
    >
      <div
        className={cn(
          "mx-auto flex min-h-0 min-w-0 w-full flex-1 gap-0 md:gap-6 md:p-5",
          collapsed ? "max-w-[1580px]" : "max-w-[1460px]"
        )}
      >
        <ConversationList
          entries={visibleViews}
          activeKey={activeView?.key ?? null}
          query={query}
          onQueryChange={setQuery}
          hiddenOnMobile={Boolean(activeView && mobileThread)}
          onSelect={selectKey}
          onMarkRead={markRead}
          onToggleMute={toggleMute}
          onArchive={archiveConversation}
          candidates={candidates}
          startingPeerId={startingPeerId}
          onNewConversationPick={(peer) => void handleNewConversationPick(peer)}
        />

        {activeView ? (
          <ChatPanel
            key={activeView.key}
            view={activeView}
            mobileActive={mobileThread}
            rightOpen={rightOpen}
            onBack={() => {
              setMobileThread(false);
              setActiveKey(null);
              setRightOpen(false);
            }}
            onToggleDetails={() => setRightOpen((open) => !open)}
            onOpenProfile={() => openProfile(activeView)}
            onMute={() => toggleMute(activeView.key)}
            onBlock={() => toggleBlock(activeView.key)}
            onCall={openCall}
            onSend={handleSend}
            onCreateSuggy={openSuggySheet}
            onOpenGif={openGifPicker}
            onToast={showToast}
          />
        ) : (
          <EmptyChatPanel />
        )}

        {activeView && rightOpen ? (
          <ProfileDetailsPanel
            view={activeView}
            now={null}
            onClose={() => setRightOpen(false)}
            onMute={() => toggleMute(activeView.key)}
            onBlock={() => toggleBlock(activeView.key)}
          />
        ) : null}
      </div>

      {gifOpen ? (
        <div
          role="presentation"
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          onClick={() => {
            if (!gifBusy) setGifOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose a GIF"
            onClick={(event) => event.stopPropagation()}
            className="sheet-in flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] border border-[var(--line-strong)] bg-[#111113] sm:rounded-[24px]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <h2 className="text-[15px] font-bold tracking-tight">GIF</h2>
              <button
                type="button"
                onClick={() => setGifOpen(false)}
                disabled={gifBusy}
                aria-label="Close GIF picker"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            <div className="chat-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              <GiphyPicker
                onPick={(media) => void handleGifPick(media)}
                busy={gifBusy}
                error={gifError}
              />
            </div>
          </div>
        </div>
      ) : null}

      {call ? (
        <div
          role="presentation"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
          onClick={() => setCall(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${call.mode === "video" ? "Video" : "Voice"} call with ${call.name}`}
            onClick={(event) => event.stopPropagation()}
            className="sheet-in w-full max-w-[340px] rounded-[24px] border border-[var(--line-strong)] bg-[#111113] p-6 text-center shadow-2xl"
          >
            <div className="flex justify-center">
              <CallAvatar call={call} />
            </div>
            <h2 className="mt-4 text-[18px] font-bold tracking-tight">{call.name}</h2>
            <p className="mt-1 flex items-center justify-center gap-2 text-[13px] text-[var(--silver)]">
              {call.mode === "video" ? (
                <Video size={15} aria-hidden="true" />
              ) : (
                <Phone size={15} aria-hidden="true" />
              )}
              Starting {call.mode === "video" ? "video" : "voice"} call…
            </p>
            <p className="mt-1 text-[12px] text-[var(--muted)]">
              {call.activeNow ? "Active now" : call.name}
            </p>
            <button
              type="button"
              onClick={() => setCall(null)}
              className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 text-[14px] font-semibold text-zinc-100 transition hover:bg-[#2a2a30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {suggyContext ? (
        <SuggestSheet
          key={suggyKey}
          groups={groups}
          viewerId={me.id}
          initialTitle={suggyContext.title}
          initialBody={suggyContext.body}
          onClose={() => setSuggyContext(null)}
          onSent={(groupName) => {
            setSuggyContext(null);
            showToast(`Suggested to ${groupName} for voting`);
          }}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[95] max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full border border-[var(--line-strong)] bg-[#1a1a1e] px-4 py-2 text-[13px] font-medium text-white shadow-2xl"
        >
          {toast}
        </div>
      ) : null}
    </main>
  );
}

function CallAvatar({ call }: { call: CallState }) {
  return (
    <span className="relative inline-flex h-[72px] w-[72px] items-center justify-center">
      <span className="absolute inset-0 animate-ping rounded-full border border-white/20" />
      <span className="relative inline-flex">
        <OctAvatar
          src={call.avatar}
          name={call.name}
          size={72}
          badge={call.activeNow}
        />
      </span>
    </span>
  );
}
