"use client";

import { useState } from "react";
import {
  Bookmark,
  Check,
  EyeOff,
  Flag,
  MoreHorizontal,
} from "lucide-react";
import { BottomSheet, MenuRow } from "./mobile-ui";
import { hueForName, OctAvatar, OctFrame } from "./octagon";

export type MobileSharePerson = {
  id: string;
  name: string;
  username?: string;
  avatarUrl?: string | null;
};

export type MobileShareGroup = {
  id: string;
  name: string;
  slug?: string;
};

/* Exact brand marks drawn inline as SVG inside rounded icon tiles. */
function AppBrandIcon({ app }: { app: string }) {
  const tile = "flex h-10 w-10 items-center justify-center rounded-[12px]";
  switch (app) {
    case "WhatsApp":
      return (
        <span aria-hidden="true" className={tile} style={{ background: "#25d366" }}>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path
              d="M12 3.4a8.6 8.6 0 0 0-7.4 12.9L3.4 20.6l4.4-1.1A8.6 8.6 0 1 0 12 3.4Z"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path
              transform="translate(7.1 7.1) scale(0.41)"
              fill="#ffffff"
              d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"
            />
          </svg>
        </span>
      );
    case "Facebook":
      return (
        <span aria-hidden="true" className={tile} style={{ background: "#1877f2" }}>
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path
              fill="#ffffff"
              d="M13.6 21v-7.2h2.4l.4-2.9h-2.8V9.1c0-.8.3-1.4 1.6-1.4h1.3V5.1c-.6-.1-1.4-.2-2.2-.2-2.2 0-3.7 1.4-3.7 3.8v2.2H8.1v2.9h2.5V21h3Z"
            />
          </svg>
        </span>
      );
    case "X":
      return (
        <span
          aria-hidden="true"
          className={tile}
          style={{
            background: "#000000",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.28)",
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24">
            <path
              transform="translate(3.6 3.6) scale(0.7)"
              fill="#ffffff"
              d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
            />
          </svg>
        </span>
      );
    case "Instagram":
      return (
        <span
          aria-hidden="true"
          className={tile}
          style={{
            background:
              "linear-gradient(45deg, #feda75 0%, #fa7e1e 30%, #d62976 55%, #962fbf 80%, #4f5bd5 100%)",
          }}
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.9"
          >
            <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.8" />
            <circle cx="12" cy="12" r="3.9" />
            <circle cx="17.1" cy="6.9" r="1.25" fill="#ffffff" stroke="none" />
          </svg>
        </span>
      );
    case "Telegram":
      return (
        <span
          aria-hidden="true"
          className={tile}
          style={{ background: "linear-gradient(180deg, #37aee2 0%, #1e96c8 100%)" }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24">
            <path
              fill="#ffffff"
              d="M21.9 4.5 18.8 19c-.2 1-.8 1.2-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.3-4.7 8.5-7.7c.4-.3-.1-.5-.6-.2L6.8 12.9 2.2 11.5c-1-.3-1-1 .2-1.5l18-6.9c.8-.3 1.6.2 1.5 1.4Z"
            />
          </svg>
        </span>
      );
    case "Gmail":
      return (
        <span aria-hidden="true" className={tile} style={{ background: "#ffffff" }}>
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            strokeWidth="2.7"
            strokeLinecap="square"
          >
            <path d="M4.2 18.4V7" stroke="#4285f4" />
            <path d="M4.2 6.6 12 12.8" stroke="#ea4335" />
            <path d="M12 12.8 19.8 6.6" stroke="#fbbc04" />
            <path d="M19.8 7v11.4" stroke="#34a853" />
          </svg>
        </span>
      );
    default:
      return null;
  }
}

const SHARE_APPS = ["WhatsApp", "Facebook", "X", "Instagram", "Telegram", "Gmail", "More"];

export function MobileShareSheet({
  people,
  groups,
  saved,
  onClose,
  onToggleSave,
  onReport,
  onNotInterested,
  onToast,
}: {
  people: MobileSharePerson[];
  groups: MobileShareGroup[];
  saved: boolean;
  onClose: () => void;
  onToggleSave: () => void;
  onReport: () => void;
  onNotInterested: () => void;
  onToast: (message: string) => void;
}) {
  const [tab, setTab] = useState<"Network" | "Groups">("Network");
  const [sent, setSent] = useState<Set<string>>(() => new Set());

  const toggleSent = (key: string, label: string) => {
    const already = sent.has(key);
    setSent((previous) => {
      const next = new Set(previous);
      if (already) next.delete(key);
      else next.add(key);
      return next;
    });
    onToast(already ? `Removed ${label}` : `Sent to ${label}`);
  };

  return (
    <BottomSheet label="Share post options" onClose={onClose}>
      <div
        role="tablist"
        aria-label="Share to"
        className="flex items-start justify-center gap-9 px-5 pt-3"
      >
        {(["Network", "Groups"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={tab === option}
            onClick={() => setTab(option)}
            className={`relative min-h-[40px] px-1 pb-2 text-[16px] transition-colors duration-200 ${
              tab === option
                ? "font-extrabold text-white"
                : "font-semibold text-[var(--muted,#71767b)]"
            }`}
          >
            {option}
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[3px] origin-center rounded-full bg-white transition-transform duration-200"
              style={{ transform: tab === option ? "scaleX(1)" : "scaleX(0)" }}
            />
          </button>
        ))}
      </div>

      {/* Fixed-height profile row keeps the sheet from jumping between tabs. */}
      <div
        key={tab}
        className={`no-scrollbar flex h-[94px] gap-4 overflow-x-auto px-5 pb-1 pt-2 ${
          tab === "Groups" ? "dsm-share-from-right" : "dsm-share-from-left"
        }`}
      >
        {tab === "Network" ? (
          people.length > 0 ? (
            people.map((person) => {
              const label = person.name.trim().split(/\s+/)[0] || person.name;
              const key = `Network:${person.id}`;
              const isSent = sent.has(key);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSent}
                  aria-label={isSent ? `Sent to ${label}` : `Send to ${label}`}
                  onClick={() => toggleSent(key, label)}
                  className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
                >
                  <span className="relative shrink-0">
                    <OctAvatar
                      src={person.avatarUrl}
                      name={person.name}
                      hue={hueForName(person.name)}
                      size={56}
                    />
                    {isSent ? (
                      <span
                        aria-hidden="true"
                        className="absolute -right-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#e8b33d] text-black ring-2 ring-[#121315]"
                      >
                        <Check size={12} strokeWidth={3.5} />
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={`w-full truncate text-center text-[12px] text-white ${
                      isSent ? "font-extrabold" : "font-semibold"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })
          ) : (
            <p className="flex h-full w-full items-center justify-center text-center text-[13px] font-semibold text-[var(--muted,#71767b)]">
              No one in My Network yet
            </p>
          )
        ) : groups.length > 0 ? (
          groups.map((group) => {
            const key = `Groups:${group.id}`;
            const isSent = sent.has(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isSent}
                aria-label={isSent ? `Sent to ${group.name}` : `Send to ${group.name}`}
                onClick={() => toggleSent(key, group.name)}
                className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
              >
                <span className="relative shrink-0">
                  <OctAvatar name={group.name} hue={hueForName(group.name)} size={56} shape="rounded" />
                  {isSent ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#e8b33d] text-black ring-2 ring-[#121315]"
                    >
                      <Check size={12} strokeWidth={3.5} />
                    </span>
                  ) : null}
                </span>
                <span
                  className={`w-full truncate text-center text-[12px] text-white ${
                    isSent ? "font-extrabold" : "font-semibold"
                  }`}
                >
                  {group.name}
                </span>
              </button>
            );
          })
        ) : (
          <p className="flex h-full w-full items-center justify-center text-center text-[13px] font-semibold text-[var(--muted,#71767b)]">
            No groups yet
          </p>
        )}
      </div>

      <div className="no-scrollbar mt-3 flex gap-4 overflow-x-auto border-t border-[#2f3336] px-5 pb-1 pt-4">
        {SHARE_APPS.map((label) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            onClick={() => {
              onToast(label === "More" ? "More share options" : `Sharing via ${label}`);
              onClose();
            }}
            className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
          >
            <OctFrame size={56} className="text-white">
              {label === "More" ? (
                <MoreHorizontal size={24} strokeWidth={2} aria-hidden="true" />
              ) : (
                <AppBrandIcon app={label} />
              )}
            </OctFrame>
            <span className="w-full truncate text-center text-[12px] font-semibold text-white">
              {label}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-3 border-t border-[#2f3336] pb-1 pt-2">
        <MenuRow
          icon={Bookmark}
          label={saved ? "Remove from bookmarks" : "Save post"}
          onClick={onToggleSave}
        />
        <MenuRow
          icon={Flag}
          label="Report"
          onClick={onReport}
        />
        <MenuRow
          icon={EyeOff}
          label="Not interested"
          onClick={onNotInterested}
        />
      </div>
    </BottomSheet>
  );
}
