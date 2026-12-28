"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useCall } from "@/components/calls/CallProvider";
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
import { SuggestSheet } from "@/components/suggy/suggest-sheet";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  startDirectConversation,
  sendDirectMessage,
  markDirectConversationRead,
  openDirectThreadAction,
  type DirectAttachmentInput,
} from "@/lib/actions/direct-messages";
import { deleteChatMessage, toggleChatReaction } from "@/lib/actions/messages";
import {
  applyDirectReaction,
  directAsDeleted,
} from "@/components/messages/direct/direct-chat-model";
import type {
  DirectMessage,
  DirectPeer,
} from "@/lib/data/direct-messages";
import type { GiphyMedia } from "@/lib/giphy-types";
import {
  clockTime,
  lastThreadMessage,
  messagePreview,
  type ChatMsg,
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
  me: { id: string; name: string; avatarUrl?: string | null };
  initialRealThreads: RealThreadPayload[];
  initialKey?: string | null;
  candidates: DirectPeer[];
  groups: { id: string; name: string; slug: string }[];
};

type OutgoingPayload = ComposerPayload & { giphy?: GiphyMedia | null };
type SuggyContext = { title: string; body: string };

function realKeyOf(peer: { id: string; username: string | null }): string {
  return `real:${peer.username ?? peer.id}`;
}

function replyPreviewText(message: DirectMessage): string {
  if (message.deletedAt) return "Message removed";
  if (message.body.trim()) return message.body.trim();
  if (message.kind === "pdf") return "PDF";
  if (message.kind === "image" || message.kind === "gif") {
    return message.kind === "gif" ? "GIF" : "Photo";
  }
  return "Message";
}

function directToChatMsg(
  message: DirectMessage,
  peer: DirectPeer,
  meId: string,
  meAvatar?: string | null,
): ChatMsg {
  const mine = message.senderId === meId;
  const deleted = !!message.deletedAt;
  const kind: ChatMsg["kind"] = deleted
    ? "text"
    : message.kind === "image" ||
        message.kind === "gif" ||
        message.kind === "pdf" ||
        message.kind === "call"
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
    avatar: mine ? meAvatar ?? "" : message.senderAvatarUrl ?? peer.avatarUrl ?? "",
    text: deleted ? "Message deleted" : message.body,
    time: clockTime(message.createdAt),
    kind,
    attachmentUrl: deleted ? null : message.attachmentUrl,
    attachmentMime: deleted ? null : message.attachmentMime,
    filename,
    createdAt: message.createdAt,
    pending: message.id.startsWith("pending-"),
    meta: message.meta,
    conversationId: message.conversationId,
    peerId: peer.id,
    senderId: message.senderId,
    reactions: deleted ? [] : message.reactions,
    canDelete: !deleted && message.canDelete,
    canEdit: false,
    deletedAt: message.deletedAt,
    editedAt: message.editedAt,
    pinnedAt: message.pinnedAt,
    replyToId: message.replyToId,
    replyTo: message.replyTo
      ? `${message.replyTo.senderName}: ${replyPreviewText(
          {
            ...message,
            body: message.replyTo.body,
            deletedAt: message.replyTo.deleted ? "deleted" : null,
            kind:
              message.replyTo.mediaMime === "application/pdf"
                ? "pdf"
                : message.replyTo.hasImage
                  ? message.replyTo.mediaMime === "image/gif"
                    ? "gif"
                    : "image"
                  : "text",
          } as DirectMessage
        )}`
      : undefined,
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
  initialRealThreads,
  initialKey = null,
  candidates,
  groups,
}: MessagesClientProps) {
  const router = useRouter();
  const { collapsed } = useSidebar();
  const { startCall } = useCall();
  const [realThreads, setRealThreads] = useState<Record<string, RealThreadPayload>>(
    () => Object.fromEntries(initialRealThreads.map((thread) => [thread.key, thread])),
  );
  const [realPending, setRealPending] = useState<Record<string, ChatMsg[]>>({});
  const [activeKey, setActiveKey] = useState<string | null>(initialKey);
  const [mobileThread, setMobileThread] = useState(Boolean(initialKey));
  const [query, setQuery] = useState("");
  const [mutedKeys, setMutedKeys] = useState<Set<string>>(() => new Set());
  const [blockedKeys, setBlockedKeys] = useState<Set<string>>(() => new Set());
  const [archivedKeys, setArchivedKeys] = useState<Set<string>>(() => new Set());
  const [rightOpen, setRightOpen] = useState(false);
  const [startingPeerId, setStartingPeerId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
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

  const realThreadsRef = useRef(realThreads);
  useEffect(() => {
    realThreadsRef.current = realThreads;
  }, [realThreads]);

  const setThreadMessage = useCallback(
    (key: string, messageId: string, updater: (current: DirectMessage) => DirectMessage, fallback?: DirectMessage) => {
      setRealThreads((previous) => {
        const thread = previous[key];
        if (!thread) return previous;
        let changed = false;
        const messages = thread.messages.map((message) => {
          if (message.id !== messageId) return message;
          const next = fallback && !thread.messages.some((item) => item.id === messageId)
            ? fallback
            : updater(message);
          if (next !== message) changed = true;
          return next;
        });
        return changed ? { ...previous, [key]: { ...thread, messages } } : previous;
      });
    },
    []
  );

  const handleInboxReact = useCallback(
    async (key: string, messageId: string, emoji: string) => {
      const thread = realThreadsRef.current[key];
      const current = thread?.messages.find((message) => message.id === messageId);
      if (!thread || !current || current.deletedAt) return;
      const mine = current.reactions.some(
        (group) =>
          group.emoji === emoji &&
          group.users.some((user) => user.id === me.id)
      );
      const add = !mine;
      setThreadMessage(key, messageId, (item) =>
        applyDirectReaction(item, me.id, me.name, emoji, add, me.id)
      );
      try {
        const result = await toggleChatReaction(messageId, emoji);
        if (!result.ok) {
          setThreadMessage(key, messageId, () => current);
          showToast(result.error);
          return;
        }
        if (result.added !== add) {
          setThreadMessage(key, messageId, (item) =>
            applyDirectReaction(item, me.id, me.name, emoji, result.added, me.id)
          );
        }
      } catch {
        setThreadMessage(key, messageId, () => current);
        showToast("Could not update that reaction. Try again.");
      }
    },
    [me.id, me.name, setThreadMessage, showToast]
  );

  const handleInboxDelete = useCallback(
    async (key: string, messageId: string) => {
      const thread = realThreadsRef.current[key];
      const current = thread?.messages.find((message) => message.id === messageId);
      if (!thread || !current || !current.canDelete || current.deletedAt) return;
      setThreadMessage(key, messageId, () => directAsDeleted(current));
      try {
        const result = await deleteChatMessage(messageId);
        if (!result.ok) {
          setThreadMessage(key, messageId, () => current);
          showToast(result.error);
          throw new Error(result.error);
        }
        showToast("Message deleted");
      } catch (cause) {
        if (cause instanceof Error && cause.message) {
          throw cause;
        }
        setThreadMessage(key, messageId, () => current);
        showToast("Could not delete that message. Try again.");
        throw new Error("delete failed");
      }
    },
    [setThreadMessage, showToast]
  );

  const refreshInboxThread = useCallback(
    async (key: string) => {
      const thread = realThreadsRef.current[key];
      if (!thread) return;
      try {
        const result = await openDirectThreadAction(thread.peer.id);
        if (!result.ok) return;
        const updated = result.thread;
        setRealThreads((previous) => ({
          ...previous,
          [key]: {
            key,
            conversationId: updated.conversationId,
            peer: updated.peer,
            me: { ...updated.me, avatarUrl: me.avatarUrl ?? null },
            messages: updated.messages,
          },
        }));
      } catch {
        // The next thread open or refresh will reconcile.
      }
    },
    [me.avatarUrl]
  );

  useEffect(() => {
    const sb = supabaseBrowser();
    const applyReactionEvent = (
      row: {
        message_id?: string;
        conversation_id?: string;
        user_id?: string;
        emoji?: string;
      },
      add: boolean
    ) => {
      if (!row.message_id || !row.conversation_id || !row.user_id || !row.emoji) {
        return;
      }
      const entry = Object.entries(realThreadsRef.current).find(
        ([, thread]) => thread.conversationId === row.conversation_id
      );
      if (!entry) return;
      const [key, thread] = entry;
      const name = row.user_id === me.id ? me.name : thread.peer.name;
      setThreadMessage(key, row.message_id, (item) =>
        applyDirectReaction(item, row.user_id!, name, row.emoji!, add, me.id)
      );
    };
    const channel = sb
      .channel(`inbox:reactions:${me.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "message_reactions" },
        (payload) => applyReactionEvent(payload.new as Record<string, string>, true)
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "message_reactions" },
        (payload) => applyReactionEvent(payload.old as Record<string, string>, false)
      )
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  }, [me.id, me.name, setThreadMessage]);

  // Viewing Messages clears the sidebar badge for both sidebars.
  useEffect(() => {
    markSidebarSectionSeen("messages", me.id);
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
    if (!gifOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !gifBusy) setGifOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gifOpen, gifBusy]);

  const realViews: ConversationView[] = Object.entries(realThreads)
    .filter(([key]) => !archivedKeys.has(key))
    .map(([key, real]) => {
      const persisted = real.messages.map((message) =>
        directToChatMsg(message, real.peer, real.me.id, me.avatarUrl)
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

  const allViews = realViews;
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
    setRightOpen(false);
  };

  const markRead = async (key: string) => {
    const conversationId = realThreads[key]?.conversationId ?? null;
    if (conversationId) {
      try {
        await markDirectConversationRead(conversationId);
      } catch {
        showToast("Could not mark this as read.");
        return;
      }
    }
    setRealThreads((previous) =>
      previous[key]
        ? { ...previous, [key]: { ...previous[key] } }
        : previous
    );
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
    const replyTarget = payload.replyToId
      ? data.messages.find((message) => message.id === payload.replyToId)
      : null;
    const pendingMessage: ChatMsg = {
      id: pendingId,
      own: true,
      name: data.me.name || me.name,
      avatar: me.avatarUrl ?? "",
      text: payload.text.trim(),
      time: clockTime(),
      kind: payload.giphy ? "gif" : payload.attachment?.kind ?? "text",
      attachmentUrl: payload.giphy?.url ?? payload.attachment?.previewUrl ?? null,
      attachmentMime: payload.giphy
        ? "image/gif"
        : payload.attachment?.mime ?? null,
      filename: payload.attachment?.filename ?? null,
      pending: true,
      replyTo: replyTarget ? replyPreviewText(replyTarget) : undefined,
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
        replyToId: payload.replyToId ?? null,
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
    if (activeView.kind !== "real") {
      return { ok: false, error: "This conversation is not available." };
    }
    return sendReal(activeView.key, payload);
  };

  const handleNewConversationPick = async (peer: DirectPeer) => {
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
          me: { ...thread.me, avatarUrl: me.avatarUrl ?? null },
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
    if (activeView.kind !== "real") {
      setGifBusy(false);
      setGifError("GIFs are available in direct messages.");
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

  const openCall = async (mode: "voice" | "video") => {
    if (!activeView?.realPeerId) {
      showToast("This conversation cannot be called.");
      return;
    }
    const result = await startCall({
      conversationId: activeView.conversationId,
      peerId: activeView.realPeerId,
      callType: mode,
    });
    if (!result.ok && result.error) showToast(result.error);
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
          onMarkRead={(key) => void markRead(key)}
          onToggleMute={toggleMute}
          onArchive={archiveConversation}
          onOpenProfile={(key) => {
            const view = allViews.find((entry) => entry.key === key);
            if (view) openProfile(view);
          }}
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
            onCall={(mode) => void openCall(mode)}
            viewerId={me.id}
            onSend={handleSend}
            onCreateSuggy={openSuggySheet}
            onOpenGif={openGifPicker}
            onToast={showToast}
            onDeleteMessage={(messageId) =>
              activeView ? handleInboxDelete(activeView.key, messageId) : undefined
            }
            onReactMessage={(messageId, emoji) => {
              if (activeView) void handleInboxReact(activeView.key, messageId, emoji);
            }}
            onForwarded={() => {
              if (activeView?.kind === "real") void refreshInboxThread(activeView.key);
            }}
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


