"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUp, ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  CHAT_MAX_BODY,
  CHAT_MAX_IMAGE_BYTES,
  chatDayLabel,
  chatFullTime,
  chatImageExtension,
  chatMessageTime,
  isChatImageMime,
  type ChatImageMime,
} from "@/lib/chat";
import { profilePath } from "@/lib/urls";
import type { DirectMessage, DirectPeer } from "@/lib/data/direct-messages";
import {
  markDirectConversationRead,
  sendDirectMessage,
  startDirectConversation,
  syncDirectMessages,
} from "@/lib/actions/direct-messages";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Avatar } from "@/components/ui/avatar";

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  attachment_mime: string | null;
  attachment_width: number | null;
  attachment_height: number | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
};

type Pending = {
  id: string;
  body: string;
  previewUrl: string | null;
  createdAt: string;
};

type DirectChatProps = {
  conversationId: string | null;
  peer: DirectPeer;
  me: { id: string; name: string };
  initialMessages: DirectMessage[];
  peerLastReadAt: string | null;
};

function fromRow(row: MessageRow, attachmentUrl: string | null): DirectMessage {
  const deleted = !!row.deleted_at;
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    body: deleted ? "" : row.body,
    attachmentPath: deleted ? null : row.attachment_path,
    attachmentUrl,
    attachmentMime: deleted ? null : row.attachment_mime,
    attachmentWidth: deleted ? null : row.attachment_width,
    attachmentHeight: deleted ? null : row.attachment_height,
    createdAt: row.created_at,
    editedAt: deleted ? null : row.edited_at,
    deletedAt: row.deleted_at,
  };
}

function mergeMessages(prev: DirectMessage[], incoming: DirectMessage[]): DirectMessage[] {
  const ids = new Set(prev.map((item) => item.id));
  const additions = incoming.filter((item) => !ids.has(item.id));
  if (additions.length === 0) return prev;
  return [...prev, ...additions].sort((a, b) => {
    const left = Date.parse(a.createdAt);
    const right = Date.parse(b.createdAt);
    if (left !== right) return left - right;
    return a.id.localeCompare(b.id);
  });
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function imageSize(file: File): Promise<{ width: number | null; height: number | null }> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return { width: null, height: null };
  }
}

export function DirectChat({
  conversationId: initialConversationId,
  peer,
  me,
  initialMessages,
  peerLastReadAt,
}: DirectChatProps) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState<DirectMessage[]>(initialMessages);
  const [pending, setPending] = useState<Pending[]>([]);
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [peerReadAt, setPeerReadAt] = useState(peerLastReadAt);
  const [connected, setConnected] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<string | null>(null);
  const latestIsoRef = useRef(initialMessages.at(-1)?.createdAt ?? null);
  const syncingRef = useRef(false);
  const readTimerRef = useRef<number | null>(null);

  const conversationRef = useRef(conversationId);
  useEffect(() => {
    conversationRef.current = conversationId;
  }, [conversationId]);

  const scrollToBottom = useCallback((smooth = false) => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const scheduleRead = useCallback(() => {
    const id = conversationRef.current;
    if (!id) return;
    if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
    readTimerRef.current = window.setTimeout(() => {
      readTimerRef.current = null;
      if (document.visibilityState !== "visible") return;
      void markDirectConversationRead(id)
        .then(() => {
          window.dispatchEvent(new Event("ds:messages-read"));
        })
        .catch(() => {});
    }, 400);
  }, []);

  const receive = useCallback(async (row: MessageRow) => {
    let attachmentUrl: string | null = null;
    if (!row.deleted_at && row.attachment_path) {
      const { data } = await supabaseBrowser()
        .storage.from("chat")
        .createSignedUrl(row.attachment_path, 3600);
      attachmentUrl = data?.signedUrl ?? null;
    }
    const message = fromRow(row, attachmentUrl);
    setMessages((prev) => mergeMessages(prev, [message]));
    if (row.sender_id !== me.id && !row.deleted_at) scheduleRead();
  }, [me.id, scheduleRead]);

  const syncNow = useCallback(async () => {
    const id = conversationRef.current;
    if (!id || syncingRef.current) return;
    syncingRef.current = true;
    try {
      const incoming = await syncDirectMessages(id, latestIsoRef.current);
      if (incoming.length > 0) {
        setMessages((prev) => mergeMessages(prev, incoming));
        if (incoming.some((item) => item.senderId !== me.id && !item.deletedAt)) scheduleRead();
      }
    } catch {
      // Reconnect, focus, or the poll retries later.
    } finally {
      syncingRef.current = false;
    }
  }, [me.id, scheduleRead]);

  useEffect(() => {
    if (!conversationId) return;
    const sb = supabaseBrowser();
    const channel = sb
      .channel(`dm:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => void receive(payload.new as MessageRow)
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => void receive(payload.new as MessageRow)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversation_reads",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as { user_id?: string; last_read_at?: string };
          if (!row?.user_id || !row.last_read_at) return;
          if (row.user_id !== me.id) setPeerReadAt(row.last_read_at);
        }
      )
      .subscribe((status) => {
        const live = status === "SUBSCRIBED";
        setConnected(live);
        if (live) void syncNow();
      });

    return () => {
      void sb.removeChannel(channel);
    };
  }, [conversationId, me.id, receive, syncNow]);

  useEffect(() => {
    if (!conversationId) return;
    scheduleRead();
    return () => {
      if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
      readTimerRef.current = null;
    };
  }, [conversationId, scheduleRead]);

  useEffect(() => {
    if (connected) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void syncNow();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [connected, syncNow]);

  useEffect(() => {
    const last = messages.at(-1);
    if (last) latestIsoRef.current = last.createdAt;
    scrollToBottom(true);
  }, [messages, scrollToBottom]);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const clearImage = useCallback(() => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setImageFile(null);
    setImagePreview(null);
  }, []);

  const pickImage = useCallback((file: File) => {
    setError(null);
    if (!isChatImageMime(file.type)) {
      setError("Choose a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > CHAT_MAX_IMAGE_BYTES) {
      setError("Images must be 5 MB or smaller.");
      return;
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setImageFile(file);
    setImagePreview(url);
  }, []);

  const handleSend = useCallback(async () => {
    if (sending) return;
    const body = text.trim();
    if (!body && !imageFile) return;
    if (body.length > CHAT_MAX_BODY) return;

    setSending(true);
    setError(null);

    let activeId = conversationRef.current;
    if (!activeId) {
      const started = await startDirectConversation(peer.id);
      if (!started.ok) {
        setSending(false);
        setError(started.error);
        return;
      }
      activeId = started.conversationId;
      conversationRef.current = activeId;
      setConversationId(activeId);
    }

    const file = imageFile;
    const preview = imagePreview;
    const tempId = `pending-${newId()}`;

    setPending((prev) => [
      ...prev,
      { id: tempId, body, previewUrl: preview, createdAt: new Date().toISOString() },
    ]);
    setText("");
    setImageFile(null);
    setImagePreview(null);
    previewRef.current = null;

    let uploadedPath: string | null = null;
    try {
      let attachment:
        | { path: string; mime: string; bytes: number; width: number | null; height: number | null }
        | null = null;

      if (file) {
        const size = await imageSize(file);
        const path = `${activeId}/${me.id}/${newId()}.${chatImageExtension(
          file.type as ChatImageMime
        )}`;
        const { error: uploadError } = await supabaseBrowser()
          .storage.from("chat")
          .upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
        if (uploadError) throw new Error("Could not upload that image. Try again.");
        uploadedPath = path;
        attachment = {
          path,
          mime: file.type,
          bytes: file.size,
          width: size.width,
          height: size.height,
        };
      }

      const result = await sendDirectMessage({ conversationId: activeId, body, attachment });
      if (!result.ok) throw new Error(result.error);

      if (preview) URL.revokeObjectURL(preview);
      setPending((prev) => prev.filter((item) => item.id !== tempId));
      setMessages((prev) => mergeMessages(prev, [result.message]));
      router.refresh();
    } catch (cause) {
      if (uploadedPath) {
        void supabaseBrowser().storage.from("chat").remove([uploadedPath]);
      }
      setPending((prev) => prev.filter((item) => item.id !== tempId));
      setText((current) => current || body);
      if (file && preview) {
        setImageFile(file);
        setImagePreview(preview);
        previewRef.current = preview;
      }
      setError(cause instanceof Error ? cause.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  }, [imageFile, imagePreview, me.id, peer.id, router, sending, text]);

  const lastOwnId = useMemo(
    () =>
      [...messages].reverse().find((item) => item.senderId === me.id && !item.deletedAt)?.id ?? null,
    [me.id, messages]
  );

  const seen = useMemo(() => {
    if (!lastOwnId || !peerReadAt) return false;
    const own = messages.find((item) => item.id === lastOwnId);
    return own ? Date.parse(peerReadAt) >= Date.parse(own.createdAt) : false;
  }, [lastOwnId, messages, peerReadAt]);

  const canSend = (text.trim().length > 0 || !!imageFile) && !sending && text.length <= CHAT_MAX_BODY;
  const profileHref = profilePath(peer.username);

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col bg-[#0F0F0F] text-[#f4f4f5] md:h-dvh">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#1E1E1E] bg-[#0F0F0F]/90 px-2 backdrop-blur sm:px-4">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-white/[0.06] hover:text-white"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <Avatar name={peer.name} src={peer.avatarUrl} size={32} />
        <div className="min-w-0 flex-1">
          {profileHref ? (
            <Link href={profileHref} className="block truncate text-sm font-semibold hover:underline">
              {peer.name}
            </Link>
          ) : (
            <p className="truncate text-sm font-semibold">{peer.name}</p>
          )}
          <p className="truncate text-[11px] text-zinc-500">
            {peer.username ? `@${peer.username}` : "Direct message"}
          </p>
        </div>
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-5 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-1.5">
          {messages.length === 0 && pending.length === 0 && (
            <div className="flex min-h-[45dvh] flex-col items-center justify-center px-6 text-center">
              <Avatar name={peer.name} src={peer.avatarUrl} size={56} />
              <p className="mt-4 text-sm font-medium text-zinc-200">{peer.name}</p>
              <p className="mt-1 max-w-xs text-xs text-zinc-500">
                This is the start of your private conversation. Only the two of you can read it.
              </p>
            </div>
          )}

          {messages.map((message, index) => {
            const mine = message.senderId === me.id;
            const day = chatDayLabel(message.createdAt);
            const previous = messages[index - 1];
            const showDay = !previous || chatDayLabel(previous.createdAt) !== day;

            return (
              <div key={message.id}>
                {showDay && (
                  <p className="my-3 text-center text-[11px] font-medium text-zinc-500">{day}</p>
                )}
                <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-3.5 py-2 text-sm sm:max-w-[70%]",
                      mine
                        ? "rounded-br-md bg-[#f4f4f5] text-black"
                        : "rounded-bl-md border border-white/[0.08] bg-[#171717] text-zinc-100"
                    )}
                  >
                    {message.deletedAt ? (
                      <p className="italic text-zinc-500">This message was removed.</p>
                    ) : (
                      <>
                        {message.attachmentUrl && (
                          <a
                            href={message.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mb-1.5 block overflow-hidden rounded-xl"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={message.attachmentUrl}
                              alt="Shared image"
                              width={message.attachmentWidth ?? undefined}
                              height={message.attachmentHeight ?? undefined}
                              className="max-h-80 w-auto max-w-full object-contain"
                            />
                          </a>
                        )}
                        {message.body && <p className="whitespace-pre-wrap break-words">{message.body}</p>}
                      </>
                    )}
                    <p
                      title={chatFullTime(message.createdAt)}
                      className={cn(
                        "mt-0.5 text-right text-[10px] tabular-nums",
                        mine ? "text-black/50" : "text-zinc-500"
                      )}
                    >
                      {chatMessageTime(message.createdAt)}
                      {message.editedAt ? " · edited" : ""}
                    </p>
                  </div>
                </div>
                {mine && message.id === lastOwnId && seen && (
                  <p className="mt-0.5 pr-1 text-right text-[10px] text-zinc-500">Seen</p>
                )}
              </div>
            );
          })}

          {pending.map((item) => (
            <div key={item.id} className="flex justify-end">
              <div className="max-w-[82%] rounded-2xl rounded-br-md bg-[#f4f4f5]/70 px-3.5 py-2 text-sm text-black sm:max-w-[70%]">
                {item.previewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.previewUrl} alt="" className="mb-1.5 max-h-80 rounded-xl object-contain" />
                )}
                {item.body && <p className="whitespace-pre-wrap break-words">{item.body}</p>}
                <p className="mt-0.5 text-right text-[10px] text-black/40">Sending…</p>
              </div>
            </div>
          ))}

        </div>
      </div>

      <div className="shrink-0 border-t border-[#1E1E1E] bg-[#0F0F0F] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
        <div className="mx-auto w-full max-w-2xl">
          {error && (
            <p role="alert" className="mb-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          {imagePreview && (
            <div className="relative mb-2 inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imagePreview} alt="Selected image" className="h-20 rounded-lg object-cover" />
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove image"
                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-[#333] bg-[#1c1c1c] text-zinc-300"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2 rounded-2xl border border-[#262626] bg-[#141414] px-2 py-1.5">
            <label className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.06] hover:text-white">
              <ImagePlus className="h-5 w-5" aria-hidden />
              <span className="sr-only">Attach an image</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) pickImage(file);
                  event.target.value = "";
                }}
              />
            </label>
            <textarea
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (canSend) void handleSend();
                }
              }}
              rows={1}
              placeholder={`Message ${peer.name}`}
              aria-label={`Message ${peer.name}`}
              className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
            />
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={!canSend}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-opacity disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <p className="mt-1 text-right text-[10px] text-zinc-600">Enter sends · Shift+Enter new line</p>
        </div>
      </div>
    </div>
  );
}
