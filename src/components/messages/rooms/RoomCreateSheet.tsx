"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Lock,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  CHAT_ROOM_LIMIT,
  CHAT_ROOM_NAME_MAX,
  CHAT_ROOM_PURPOSE_MAX,
  ROOM_EMOJI_SUGGESTIONS,
  isValidRoomEmoji,
  isValidRoomName,
  normalizeEmoji,
  normalizeRoomName,
  normalizeRoomPurpose,
  roomKeyForDuplicate,
  type ChatRoom,
  type ChatRoomRequest,
  type RoomSection,
  type RoomsBundle,
} from "@/lib/chat-rooms";
import { RoomsOct } from "./RoomsOct";

export type RoomSheetMode = "create" | "request" | "edit" | "edit-approve";

export type RoomSheetPayload = {
  section: RoomSection;
  emoji: string;
  name: string;
  purpose: string | null;
  visibility?: "public" | "private";
  allowedMemberIds?: string[];
};

const KEYWORD_EMOJI: [RegExp, string[]][] = [
  [/meme|fun|joke|laugh/, ["😂", "🔥", "🤣", "😎"]],
  [/media|photo|pic|art|design|edit/, ["📸", "🎨", "🖼️", "🎬"]],
  [/business|deal|money|sales|growth|start|launch/, ["💼", "🚀", "📈", "💰"]],
  [/anime|manga|episode|watch|movie|film/, ["🎌", "🎬", "📺", "🍿"]],
  [/music|song|audio|listen/, ["🎵", "🎧", "🎤", "🔊"]],
  [/game|gaming|play|esport/, ["🎮", "🕹️", "🏆", "🎯"]],
  [/code|dev|tech|build|bug/, ["🛠️", "💻", "🧪", "⚙️"]],
  [/book|read|study|learn|shelf/, ["📚", "📖", "🧠", "✏️"]],
  [/voice|talk|lounge|call|standup|meet/, ["🎧", "🎙️", "☕", "🗣️"]],
  [/food|eat|cook|pizza|coffee/, ["🍕", "☕", "🍔", "🍜"]],
  [/launch|announce|news|update/, ["🚀", "📣", "📰", "✨"]],
];

function suggestedEmojis(name: string): string[] {
  const lower = name.toLowerCase();
  const suggested: string[] = [];
  for (const [pattern, emojis] of KEYWORD_EMOJI) {
    if (pattern.test(lower)) suggested.push(...emojis);
  }
  for (const emoji of ROOM_EMOJI_SUGGESTIONS) {
    if (!suggested.includes(emoji)) suggested.push(emoji);
  }
  return suggested.slice(0, 12);
}

export function RoomCreateSheet({
  mode,
  bundle,
  initial,
  room,
  request,
  onClose,
  onSubmit,
}: {
  mode: RoomSheetMode;
  bundle: RoomsBundle;
  initial?: Partial<RoomSheetPayload> & { section?: RoomSection };
  room?: ChatRoom | null;
  request?: ChatRoomRequest | null;
  onClose: () => void;
  onSubmit: (payload: RoomSheetPayload) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const isEdit = mode === "edit" || mode === "edit-approve";
  const source = isEdit && room ? room : request;
  const [section, setSection] = useState<RoomSection>(
    initial?.section ?? source?.section ?? "text",
  );
  const [emoji, setEmoji] = useState(
    initial?.emoji ?? source?.emoji ?? "",
  );
  const [name, setName] = useState(initial?.name ?? source?.name ?? "");
  const [purpose, setPurpose] = useState(initial?.purpose ?? source?.purpose ?? "");
  const [visibility, setVisibility] = useState<"public" | "private">(
    room?.visibility ?? "public",
  );
  const [allowedIds, setAllowedIds] = useState<string[]>(
    room?.allowedMemberIds ?? [],
  );
  const [memberQuery, setMemberQuery] = useState("");
  const [customEmoji, setCustomEmoji] = useState("");
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const firstFieldRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (initial?.name) nameRef.current?.focus();
      else firstFieldRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [initial?.name]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [busy, onClose]);

  const suggestions = useMemo(() => suggestedEmojis(name), [name]);
  const cleanEmoji = normalizeEmoji(emoji);
  const cleanName = normalizeRoomName(name);
  const cleanPurpose = normalizeRoomPurpose(purpose);
  const showPrivate = bundle.isGroup && bundle.canManage && mode !== "request";

  const liveRooms = useMemo(
    () => [...bundle.rooms, ...bundle.hiddenRooms].filter((entry) => entry.id !== room?.id),
    [bundle.rooms, bundle.hiddenRooms, room?.id],
  );
  const duplicate = useMemo(() => {
    if (!cleanEmoji || !cleanName) return null;
    const key = roomKeyForDuplicate(cleanEmoji, cleanName);
    return (
      liveRooms.find((entry) => roomKeyForDuplicate(entry.emoji, entry.name) === key) ?? null
    );
  }, [cleanEmoji, cleanName, liveRooms]);

  const visibleCount = bundle.rooms.length + bundle.hiddenRooms.length;
  const limitReached = !isEdit && visibleCount >= CHAT_ROOM_LIMIT;

  const validation = useMemo(() => {
    if (!cleanEmoji) return "Choose an emoji for this room.";
    if (!isValidRoomEmoji(cleanEmoji)) return "Use an emoji only, not letters or numbers.";
    if (!cleanName) return "Give this room a name.";
    if (!isValidRoomName(cleanName)) {
      return `Room names must be 1 to ${CHAT_ROOM_NAME_MAX} characters.`;
    }
    if (limitReached) {
      return `Room limit reached (${CHAT_ROOM_LIMIT}). Delete a room before creating another.`;
    }
    if (duplicate) {
      return `A room named ${duplicate.emoji} ${duplicate.name} already exists here.`;
    }
    return null;
  }, [cleanEmoji, cleanName, duplicate, limitReached]);

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return bundle.members
      .filter((member) => member.id !== bundle.viewerId)
      .filter((member) => !q || `${member.name} ${member.handle}`.toLowerCase().includes(q));
  }, [bundle.members, bundle.viewerId, memberQuery]);

  const toggleAllowed = (id: string) => {
    setAllowedIds((prev) =>
      prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id],
    );
  };

  const applyEmoji = (value: string) => {
    const next = normalizeEmoji(value);
    setEmoji(next);
    setCustomEmoji("");
    setServerError(null);
  };

  const submit = async () => {
    if (busy || validation) return;
    setBusy(true);
    setServerError(null);
    try {
      const result = await onSubmit({
        section,
        emoji: cleanEmoji,
        name: cleanName,
        purpose: cleanPurpose,
        ...(showPrivate
          ? {
              visibility,
              allowedMemberIds: visibility === "private" ? allowedIds : [],
            }
          : {}),
      });
      if (!result.ok) {
        setServerError(result.error);
        return;
      }
      onClose();
    } catch {
      setServerError("Could not save this room. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const title =
    mode === "request"
      ? "Request room"
      : mode === "edit"
        ? "Edit room"
        : mode === "edit-approve"
          ? "Edit and approve"
          : "Create room";
  const submitLabel =
    mode === "request"
      ? "Send request"
      : mode === "edit"
        ? "Save changes"
        : mode === "edit-approve"
          ? "Approve room"
          : "Create";
  const reason = serverError ?? validation;
  const displayName = cleanName || "room-name";
  const displayEmoji = cleanEmoji || "✨";

  return (
    <div
      role="presentation"
      className="dsr-fade-in fixed inset-0 z-[110] hidden items-center justify-center bg-black/75 p-5 backdrop-blur-[3px] md:flex"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dsr-sheet-in flex max-h-[88dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-[24px] border border-[var(--dsr-line-strong)] bg-[#0b0b0d] text-[#f4f4f5]"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--dsr-line)] px-5 py-4">
          <div>
            <h2 className="text-[17px] font-extrabold tracking-tight">{title}</h2>
            <p className="mt-0.5 text-[12px] text-[#8b8f94]">
              {mode === "request"
                ? `Ask the creator and admins of ${bundle.parentName} to add a room.`
                : isEdit
                  ? "Changes update live for everyone viewing this chat."
                  : `Give ${bundle.parentName} another space for a topic.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close room sheet"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9ca0a6] transition hover:bg-white/[0.07] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="dsr-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {/* Live preview row */}
          <div className="rounded-[16px] border border-[var(--dsr-line)] bg-[#101013] p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#7d8288]">
              Live preview
            </p>
            <div
              data-testid="room-live-preview"
              aria-current="page"
              className="flex min-h-[52px] items-center gap-2.5 rounded-full bg-white px-2.5 py-1.5 text-[#050505]"
            >
              <RoomsOct size={36} fill="#18181b" ring="rgba(0,0,0,0.18)">
                <span className="text-[18px] leading-none" aria-hidden>
                  {displayEmoji}
                </span>
              </RoomsOct>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold lowercase leading-tight">
                  {displayName}
                </span>
                <span className="block truncate text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#5a5d62]">
                  {section === "text" ? "Text room" : "Voice room"}
                  {visibility === "private" && showPrivate ? " · Private" : ""}
                </span>
              </span>
              {section === "voice" ? (
                <span className="mr-1.5 text-[#3f4348]" aria-hidden>
                  🔊
                </span>
              ) : null}
            </div>
          </div>

          {/* Type choice */}
          <div className="mt-4">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8b8f94]">
              Type
            </p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Room type">
              {(["text", "voice"] as RoomSection[]).map((option) => {
                const active = section === option;
                return (
                  <button
                    key={option}
                    ref={option === "text" ? firstFieldRef : undefined}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSection(option)}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-3 text-[13px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
                      active
                        ? "border-white bg-white text-black"
                        : "border-[var(--dsr-line-strong)] text-[#d4d4d8] hover:bg-white/[0.06]"
                    }`}
                  >
                    {option === "text" ? "💬 Text" : "🔊 Voice"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Emoji picker */}
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="dsr-emoji-custom"
                className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8b8f94]"
              >
                Emoji
              </label>
              <span className="text-[11px] text-[#7d8288]">
                {cleanEmoji && isValidRoomEmoji(cleanEmoji) ? "Selected" : "Required"}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <RoomsOct size={46} fill="#17171b" ring="rgba(255,255,255,0.16)">
                <span className="text-[21px] leading-none" aria-hidden>
                  {displayEmoji}
                </span>
              </RoomsOct>
              <div className="grid flex-1 grid-cols-6 gap-1.5">
                {suggestions.slice(0, 6).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => applyEmoji(item)}
                    aria-label={`Use ${item} emoji`}
                    aria-pressed={cleanEmoji === item}
                    className={`flex h-10 items-center justify-center rounded-xl border text-[18px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
                      cleanEmoji === item
                        ? "border-white bg-white/15"
                        : "border-[var(--dsr-line)] hover:bg-white/[0.06]"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-2 grid grid-cols-9 gap-1">
              {ROOM_EMOJI_SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => applyEmoji(item)}
                  aria-label={`Use ${item} emoji`}
                  aria-pressed={cleanEmoji === item}
                  className={`flex h-9 items-center justify-center rounded-lg text-[17px] transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
                    cleanEmoji === item ? "bg-white/15" : ""
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="dsr-emoji-custom"
                value={customEmoji}
                onChange={(event) => {
                  const value = normalizeEmoji(event.target.value);
                  setCustomEmoji(value);
                  if (value) setEmoji(value);
                }}
                placeholder="Or paste another emoji"
                aria-label="Custom room emoji"
                className="h-10 min-w-0 flex-1 rounded-xl border border-[var(--dsr-line-strong)] bg-[#111114] px-3 text-[13px] text-white outline-none placeholder:text-[#6f747a] focus:border-white/40"
              />
              {cleanEmoji ? (
                <button
                  type="button"
                  onClick={() => {
                    setEmoji("");
                    setCustomEmoji("");
                  }}
                  className="h-10 shrink-0 rounded-xl border border-[var(--dsr-line)] px-3 text-[12px] font-semibold text-[#b9bdc2] hover:bg-white/[0.06]"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          {/* Name */}
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="dsr-room-name"
                className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8b8f94]"
              >
                Name
              </label>
              <span className="text-[11px] tabular-nums text-[#7d8288]">
                {Array.from(cleanName).length}/{CHAT_ROOM_NAME_MAX}
              </span>
            </div>
            <input
              id="dsr-room-name"
              ref={nameRef}
              value={name}
              maxLength={CHAT_ROOM_NAME_MAX}
              onChange={(event) => {
                setName(event.target.value.slice(0, CHAT_ROOM_NAME_MAX));
                setServerError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submit();
                }
              }}
              placeholder="e.g. memes"
              aria-label="Room name"
              aria-invalid={Boolean(cleanName && duplicate)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dsr-line-strong)] bg-[#111114] px-3.5 text-[14px] text-white outline-none placeholder:text-[#6f747a] focus:border-white/40"
            />
          </div>

          {/* Purpose */}
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="dsr-room-purpose"
                className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8b8f94]"
              >
                Purpose <span className="font-medium normal-case tracking-normal text-[#6f747a]">(optional)</span>
              </label>
              <span className="text-[11px] tabular-nums text-[#7d8288]">
                {(cleanPurpose ?? "").length}/{CHAT_ROOM_PURPOSE_MAX}
              </span>
            </div>
            <input
              id="dsr-room-purpose"
              value={purpose}
              maxLength={CHAT_ROOM_PURPOSE_MAX}
              onChange={(event) => setPurpose(event.target.value.slice(0, CHAT_ROOM_PURPOSE_MAX))}
              placeholder="One line about what belongs here"
              aria-label="Room purpose"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dsr-line-strong)] bg-[#111114] px-3.5 text-[14px] text-white outline-none placeholder:text-[#6f747a] focus:border-white/40"
            />
          </div>

          {/* Private visibility step (group creator/admins) */}
          {showPrivate ? (
            <div className="mt-4 rounded-[16px] border border-[var(--dsr-line)] bg-[#101013] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[13px] font-bold text-white">
                    <Lock size={14} aria-hidden /> Private room
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[#8b8f94]">
                    Hidden from everyone not selected below, including search and badges.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={visibility === "private"}
                  aria-label="Private room"
                  onClick={() =>
                    setVisibility((prev) => (prev === "private" ? "public" : "private"))
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
                    visibility === "private"
                      ? "border-white bg-white"
                      : "border-[var(--dsr-line-strong)] bg-[#1b1b20]"
                  }`}
                >
                  <span
                    className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full transition ${
                      visibility === "private" ? "left-[22px] bg-black" : "left-[3px] bg-white"
                    }`}
                  />
                </button>
              </div>
              {visibility === "private" ? (
                <div className="mt-3">
                  <label className="flex h-9 items-center gap-2 rounded-full border border-[var(--dsr-line)] bg-[#0b0b0e] px-3">
                    <Search size={14} className="text-[#7d8288]" aria-hidden />
                    <input
                      value={memberQuery}
                      onChange={(event) => setMemberQuery(event.target.value)}
                      placeholder="Search members"
                      aria-label="Search members for private room"
                      className="min-w-0 flex-1 bg-transparent text-[12.5px] text-white outline-none placeholder:text-[#6f747a]"
                    />
                  </label>
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#8b8f94]">
                    <Users size={12} aria-hidden /> You and admins can always see it.
                    {allowedIds.length > 0 ? ` ${allowedIds.length} member${allowedIds.length === 1 ? "" : "s"} added.` : ""}
                  </p>
                  <div className="dsr-scroll mt-2 max-h-[148px] space-y-1 overflow-y-auto pr-1">
                    {filteredMembers.length === 0 ? (
                      <p className="py-3 text-center text-[12px] text-[#7d8288]">
                        No members match that search.
                      </p>
                    ) : (
                      filteredMembers.map((member) => {
                        const checked = allowedIds.includes(member.id);
                        return (
                          <button
                            key={member.id}
                            type="button"
                            aria-pressed={checked}
                            onClick={() => toggleAllowed(member.id)}
                            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                checked
                                  ? "border-white bg-white text-black"
                                  : "border-[var(--dsr-line-strong)] text-transparent"
                              }`}
                              aria-hidden
                            >
                              <Check size={13} strokeWidth={3} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-semibold text-white">
                                {member.name}
                              </span>
                              <span className="block truncate text-[11px] text-[#8b8f94]">
                                {member.handle}
                                {member.role === "leader" || member.role === "admin" ? " · admin" : ""}
                              </span>
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-[var(--dsr-line)] px-5 pb-4 pt-3">
          {reason ? (
            <p
              role="alert"
              aria-live="polite"
              className="mb-2.5 rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-[12px] font-medium leading-snug text-red-200"
            >
              {reason}
            </p>
          ) : (
            <p className="mb-2.5 text-[11.5px] text-[#7d8288]">
              {mode === "request"
                ? "The creator and admins will receive your request with this emoji and name."
                : "Emoji is stored separately and never typed into the room name."}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="h-10 rounded-full border border-[var(--dsr-line-strong)] px-4 text-[13px] font-bold text-[#d4d4d8] transition hover:bg-white/[0.06] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={Boolean(validation) || busy}
              className="h-10 min-w-[116px] rounded-full bg-white px-5 text-[13px] font-extrabold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-35"
            >
              {busy ? "Saving…" : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
