"use client";

import { type RefObject } from "react";
import { Plus, Send, X } from "lucide-react";
import { CHAT_MAX_BODY } from "@/lib/chat";
import { Honeycomb, OctFrame, SpiderWeb } from "./group-ui";

export function GroupComposer({
  groupName,
  text,
  onTextChange,
  textareaRef,
  onSend,
  sending,
  canSend,
  editing,
  onCancelEdit,
  replyingTo,
  onCancelReply,
  typingNames,
  error,
  onOpenAttach,
  onOpenCreate,
  onEscape,
  onStopTyping,
}: {
  groupName: string;
  text: string;
  onTextChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onSend: () => void;
  sending: boolean;
  canSend: boolean;
  editing: boolean;
  onCancelEdit: () => void;
  replyingTo: { author: string; text: string } | null;
  onCancelReply: () => void;
  typingNames: string[];
  error: string | null;
  onOpenAttach: () => void;
  onOpenCreate: () => void;
  onEscape: () => void;
  onStopTyping: () => void;
}) {
  const visibleTypists = typingNames.filter(Boolean).slice(0, 3);
  const typingLabel =
    visibleTypists.length === 0
      ? null
      : visibleTypists.length === 1
        ? `${visibleTypists[0]} is typing`
        : visibleTypists.length === 2
          ? `${visibleTypists[0]} and ${visibleTypists[1]} are typing`
          : "Several people are typing";

  const placeholder = editing
    ? "Edit message"
    : replyingTo
      ? `Reply to ${replyingTo.author}`
      : `Message ${groupName}`;

  return (
    <footer className="relative z-10 shrink-0 overflow-hidden border-t border-[rgba(235,235,235,0.14)] px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
      <Honeycomb
        from="left"
        className="pointer-events-none absolute -bottom-3 -left-4 h-24 w-52 opacity-25"
      />
      {typingLabel ? (
        <p
          aria-live="polite"
          className="relative mb-1 truncate px-1 text-[11.5px] text-[#a3a3a3]"
        >
          {typingLabel}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="relative mb-1.5 rounded-[10px] border border-[rgba(248,113,113,0.35)] bg-[rgba(127,29,29,0.22)] px-3 py-1.5 text-[12px] text-[#fecaca] [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      ) : null}

      {editing ? (
        <div className="gc-fade-in relative mb-2.5 flex items-center gap-2 rounded-[12px] border-l-2 border-white bg-[#171717] px-3.5 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] font-bold text-white">Editing message</p>
            <p className="truncate text-[12.5px] text-[#a3a3a3]">
              {text.trim() || "Message"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Cancel edit"
            onClick={onCancelEdit}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#a3a3a3] active:bg-[#2a2a2a] active:text-white"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      ) : replyingTo ? (
        <div className="gc-fade-in relative mb-2.5 flex items-center gap-2 rounded-[12px] border-l-2 border-white bg-[#171717] px-3.5 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] font-bold text-white">
              Replying to {replyingTo.author}
            </p>
            <p className="truncate text-[12.5px] text-[#a3a3a3]">
              {replyingTo.text}
            </p>
          </div>
          <button
            type="button"
            aria-label="Cancel reply"
            onClick={onCancelReply}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#a3a3a3] active:bg-[#2a2a2a] active:text-white"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      ) : null}

      <div className="relative flex items-center gap-2.5">
        <button
          type="button"
          aria-label="Attach"
          disabled={editing || sending}
          onClick={onOpenAttach}
          className="gc-spin-hover shrink-0 active:scale-95 disabled:opacity-50"
        >
          <OctFrame size={46} fill="#141414">
            <Plus size={22} className="gc-spin-glyph text-white" aria-hidden />
          </OctFrame>
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-[14px] border border-[rgba(235,235,235,0.38)] bg-[#101010] py-0.5 pl-4 pr-1.5">
          <textarea
            ref={textareaRef}
            value={text}
            rows={1}
            maxLength={CHAT_MAX_BODY}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(event) => onTextChange(event.target.value)}
            onBlur={onStopTyping}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                onEscape();
                return;
              }
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                if (canSend) onSend();
              }
            }}
            className="max-h-28 min-h-[34px] min-w-0 flex-1 resize-none bg-transparent py-2 text-[14.5px] leading-[18px] text-white [overflow-wrap:anywhere]"
          />
          <button
            type="button"
            aria-label="Create Signal"
            title="Create Signal"
            disabled={sending}
            onClick={onOpenCreate}
            className="gc-spin-hover flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white active:bg-[#2a2a2a] disabled:opacity-50"
          >
            <SpiderWeb size={21} className="gc-spin-glyph" />
          </button>
        </div>

        <button
          type="button"
          aria-label={editing ? "Save edit" : "Send message"}
          title={editing ? "Save edit" : "Send"}
          disabled={!canSend || sending}
          onClick={onSend}
          className="gc-send-hover shrink-0 active:scale-95 disabled:opacity-50"
        >
          <span className="gc-send-compress">
            <OctFrame size={46} fill="#ffffff" ring="#ffffff">
              <span className="relative flex h-[30px] w-[30px] items-center justify-center">
                <span
                  aria-hidden
                  className="gc-send-trail"
                  style={{ left: 0, bottom: 9, width: 8 }}
                />
                <span
                  aria-hidden
                  className="gc-send-trail"
                  style={{ left: 1, bottom: 4, width: 11, transitionDelay: "70ms" }}
                />
                <span
                  aria-hidden
                  className="gc-send-trail"
                  style={{ left: 6, bottom: 0, width: 7, transitionDelay: "130ms" }}
                />
                <span className="gc-send-plane">
                  <span className="gc-send-shake">
                    <Send
                      size={19}
                      fill="currentColor"
                      className="-ml-0.5 text-black"
                      aria-hidden
                    />
                  </span>
                </span>
              </span>
            </OctFrame>
          </span>
        </button>
      </div>
    </footer>
  );
}
