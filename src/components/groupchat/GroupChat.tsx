"use client";

/* De'System — Group Chat only.
   Extracted verbatim from De'System Home (src/App.tsx GroupChat + only the
   helpers, seed data and types it uses, plus the group types/avatar/seed from
   src/GroupsThemes.tsx). Nothing else from the app is included.
   Requires: react, lucide-react, Tailwind CSS (see groupchat.css).
   Usage: GroupChat is controlled by the shell. Minimal standalone wiring:
     const [groupFulls, setGroupFulls] = useState(seedGroupsFull);
     const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
     const [readGroups, setReadGroups] = useState<Set<string>>(new Set());
     const [groupMessages, setGroupMessages] = useState(seedGroupChat);
     const [extraThreads, setExtraThreads] = useState(seedGroupThreads);
     const [openMenu, setOpenMenu] = useState<string | null>(null);
     const [panel, setPanel] = useState<"members" | "shelf" | null>(null);
     const [networked, setNetworked] = useState<Set<string>>(new Set());
     const [pinnedMinimized, setPinnedMinimized] = useState(false);
     const membersScrollRef = useRef(0);
     const groupsList = buildJoinedGroups(groupFulls, readGroups, groupMessages);
     const activeGroup = groupsList.find((g) => g.id === activeGroupId) ?? null;
     const messages = activeGroupId && activeGroupId !== "g1"
       ? extraThreads[activeGroupId] ?? [] : groupMessages;
     <GroupChat mobileLogo={null} groupsList={groupsList} activeGroup={activeGroup}
       onEnterGroup={(id) => { setReadGroups((s) => new Set(s).add(id)); setActiveGroupId(id); }}
       onBackToList={() => setActiveGroupId(null)}
       onCreateGroupRequest={() => {}}
       onUpdateGroup={(g) => setGroupFulls((l) => l.map((x) => x.id === g.id ? g : x))}
       onViewGroup={() => {}}
       onDeleteGroup={(g) => { setGroupFulls((l) => l.filter((x) => x.id !== g.id)); setActiveGroupId(null); }}
       pinned={seedPinnedSignal} pinnedMinimized={pinnedMinimized}
       setPinnedMinimized={setPinnedMinimized}
       messages={messages}
       onSend={(text) => { const m = { id: String(Date.now()), own: true, name: "You",
           avatar: ownAvatar, text, time: "now" };
         if (activeGroupId && activeGroupId !== "g1")
           setExtraThreads((t) => ({ ...t, [activeGroupId]: [...(t[activeGroupId] ?? []), m] }));
         else setGroupMessages((l) => [...l, m]); }}
       openMenu={openMenu} setOpenMenu={setOpenMenu} showToast={() => {}}
       onOpenSuggy={() => {}} onCreateSuggy={() => {}} onMessagePerson={() => {}}
       panel={panel} setPanel={setPanel} membersScrollRef={membersScrollRef}
       onOpenMemberProfile={() => {}} networked={networked}
       onToggleNetwork={(p) => setNetworked((s) => { const n = new Set(s);
         n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })}
       bookCover={bookCoverDefault} onSelectBook={() => {}} />
   Profile clicks also dispatch a window "desystem:open-profile" CustomEvent
   (see openProfileEvent) — listen for it in the shell, or ignore it.
 */
import { useEffect, useRef, useState } from "react";
import type * as React from "react";
import {
  BookOpen, Briefcase, ChevronDown, ChevronLeft, ChevronUp, Code, Compass, FileText,
  Flag, GraduationCap, Hash, Image as ImageIcon, Landmark, Lock, LogOut, MessageCircle,
  MessagesSquare, MoreHorizontal, Music, Palette, Pencil, Pin, Plus, Route, Search,
  Send, Settings as GearIcon, Smile, Sprout, Star, Store, Timer, Trash2, TrendingUp,
  Trophy, UserRound, Users, VolumeX, X,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { Honeycomb } from "@/components/ui/honeycomb";
import {
  aminaAvatar,
  brianAvatar,
  devonAvatar,
  kianAvatar,
  logoUrl,
  mayaAvatar,
  ownAvatar,
  zaraAvatar,
} from "./assets";


/* ---- Book type (App.tsx lines 37-40) ---- */
export type Book = {
  id: string; title: string; author: string; rating: number; price: string;
  cover: string; summary: string; reviews: { name: string; text: string; rating?: number; date?: string }[];
};

/* ---- Group type (App.tsx lines 42-42) ---- */
export type Group = { id: string; name: string; members: string; online: number; blurb: string };

/* ---- Person + ChatMsg types (App.tsx lines 48-52) ---- */
export type Person = { id: string; name: string; handle: string; avatar: string; note: string };
export type ChatAttachment = {
  kind: "pdf" | "image" | "gif";
  name: string;
  url: string;
};
export type ChatMsg = {
  id: string; rid?: string; own: boolean; name: string; avatar: string;
  text: string; time: string; online?: boolean; reaction?: string; replyTo?: string;
  attachment?: ChatAttachment;
};

/* ---- GroupFull + join-request types (GroupsThemes.tsx lines 8-42) ---- */

/* =============================== shared bits =============================== */
export type PersonLike = { id: string; name: string; handle: string; avatar: string; note: string };
export type SuggyLike = { id: string; title: string; desc: string; rate: number; group: string };
export type Role = "Owner" | "Admin" | "Member";
export type AvatarSpec = { icon: string; color: string; pattern: string } | null;
export type GroupMember = { id: string; role: Role };
export type JoinRequestStatus = "pending" | "approved" | "declined" | "cancelled";
export type JoinRequest = {
  id: string; requesterId: string; note: string; time: string; status: JoinRequestStatus;
};
export type GroupFull = {
  id: string; rid?: string; name: string; desc: string; category: string;
  memberCount: number; online: number; privacy: "Public" | "Private"; approval: boolean;
  created: string; createdAt: number; lastActivity: string; avatar: AvatarSpec;
  ownerId: string; members: GroupMember[]; pending: string[]; rules: string;
  whoSend: string; whoEdit: string; whoAdd: string; muted?: boolean; pinnedGroup?: boolean; tags: string;
  joinRequests?: JoinRequest[];
  whoApprove?: "All admins" | "Owner only";
  requestNote?: "Optional" | "Required";
};
/* Join requests are the source of truth; `pending` stays as the synced
   list of pending requester ids for older saved groups. */
export const joinRequestsOf = (g: GroupFull): JoinRequest[] =>
  g.joinRequests ?? g.pending.map((id) => ({
    id: `legacy-${g.id}-${id}`, requesterId: id, note: "", time: "Recently", status: "pending" as const,
  }));
export const pendingJoinRequests = (g: GroupFull): JoinRequest[] =>
  joinRequestsOf(g).filter((r) => r.status === "pending");
export const withJoinRequests = (g: GroupFull, joinRequests: JoinRequest[]): GroupFull => ({
  ...g, joinRequests,
  pending: joinRequests.filter((r) => r.status === "pending").map((r) => r.requesterId),
});
export type FindemNav = { screen: "categories" | "category" | "profile" | "settings"; category: string; groupId: string | null; focus?: string };

/* ---- books seed (group shelf) (App.tsx lines 78-82) ---- */
export const books: Book[] = [
  { id: "b1", title: "The Networked Mind", author: "Captain Levi", rating: 4.9, price: "KSh 850", cover: "linear-gradient(160deg,#2a2a30,#0c0c0e 70%)", summary: "Why the sharpest thinking rarely happens alone. Captain Levi maps how signals move through a trusted network, how weak ties surface strong ideas, and how to build a web of people that makes your own judgement better every week.", reviews: [{ name: "Maya", text: "Read it in two sittings. The chapter on signal hygiene changed how I run our circle." }, { name: "Devon", text: "Practical, no fluff. Every idea comes with a move you can make the same day." }] },
  { id: "b2", title: "Signal and System", author: "Ackerman Tzu", rating: 4.8, price: "KSh 1,100", cover: "linear-gradient(160deg,#3a3a42,#101013 70%)", summary: "A field manual for turning scattered effort into a system. Ackerman Tzu breaks down feedback loops, pass thresholds, and the quiet discipline of shipping small signals on a schedule the network can trust.", reviews: [{ name: "Zara", text: "The pass-threshold framework alone is worth the price. We use it for every Suggy now." }, { name: "Brian", text: "Dense in the best way. I keep returning to the systems diagrams." }] },
  { id: "b3", title: "Build in Public KE", author: "Captain Levi", rating: 4.7, price: "KSh 650", cover: "linear-gradient(160deg,#232329,#0a0a0c 70%)", summary: "Stories and playbooks from Kenyan builders who grew audiences, products, and companies by showing their work. Includes the posting cadence, review rituals, and launch checklists behind three breakout local products.", reviews: [{ name: "Amina", text: "Finally a build-in-public book that sounds like home. The launch checklist is gold." }, { name: "Kian", text: "Honest about the slow months. That honesty is exactly why it works." }] },
];

/* ---- groups seed (App.tsx lines 101-105) ---- */
export const groups: Group[] = [
  { id: "g1", name: "Coding Circle KE", members: "12.4k members", online: 318, blurb: "Daily code reviews and weekend builds." },
  { id: "g2", name: "Design Arena", members: "8.1k members", online: 204, blurb: "Teardowns, type clinics, portfolio nights." },
  { id: "g3", name: "Founders Web", members: "5.6k members", online: 129, blurb: "Office hours and honest numbers." },
];

/* ---- people seed (App.tsx lines 144-155) ---- */
export const people: Record<string, Person> = {
  scorptec: { id: "scorptec", name: "Scorptec Comps", handle: "@scorptec_comps", avatar: logoUrl, note: "Business and Startups" },
  maya: { id: "maya", name: "Maya", handle: "@maya_builds", avatar: mayaAvatar, note: "Coding Circle KE" },
  zara: { id: "zara", name: "Zara", handle: "@zara_codes", avatar: zaraAvatar, note: "Coding Circle KE" },
  brian: { id: "brian", name: "Brian", handle: "@brianbuilds", avatar: brianAvatar, note: "Founders Web" },
  amina: { id: "amina", name: "Amina", handle: "@amina_designs", avatar: aminaAvatar, note: "Design Arena" },
  kian: { id: "kian", name: "Kian", handle: "@kian_ships", avatar: kianAvatar, note: "Founders Web" },
  devon: { id: "devon", name: "Devon", handle: "@devon_ops", avatar: devonAvatar, note: "Mobile Makers" },
  nia: { id: "nia", name: "Nia", handle: "@nia_builds", avatar: "", note: "Coding Circle KE" },
  omar: { id: "omar", name: "Omar", handle: "@omar_ships", avatar: "", note: "Coding Circle KE" },
  ackerman: { id: "ackerman", name: "Ackerman Tzu", handle: "@ackermantzu", avatar: "", note: "Ebooku Authors" },
};

/* ---- groupMeta seed (App.tsx lines 227-237) ---- */
export const groupMeta: Record<string, { topic: string; memberNames: string; preview: string; time: string; unread: number }> = {
  g1: { topic: "Open source, code reviews, weekend builds", memberNames: "Captain Levi, Maya, Zara, Devon", preview: "Devon: Demo night stream is set", time: "09:24", unread: 3 },
  g2: { topic: "Typography, UI teardowns, portfolio nights", memberNames: "Captain Levi, Amina, Zara", preview: "Amina: Type clinic teardown is up", time: "08:10", unread: 2 },
  g3: { topic: "Startups, office hours, honest numbers", memberNames: "Captain Levi, Brian, Kian", preview: "Kian: First ten users notes are in", time: "Yesterday", unread: 0 },
  g4: { topic: "Writing, chapter swaps, Ebooku launches", memberNames: "Captain Levi, Maya, Amina", preview: "Maya: Chapter swap pairs are posted", time: "Yesterday", unread: 1 },
  g5: { topic: "Market signals checked in the open", memberNames: "Captain Levi, Brian, Devon", preview: "Brian: Morning signal board is live", time: "Mon", unread: 0 },
  g6: { topic: "Android, iOS, mobile builds", memberNames: "Captain Levi, Devon, Zara", preview: "Devon: New build is on the test track", time: "Mon", unread: 4 },
  g7: { topic: "Music production, stems, studio time", memberNames: "Captain Levi, Kian", preview: "Kian: Stem swap thread is open", time: "Sun", unread: 0 },
  g8: { topic: "Farming, rain windows, soil notes", memberNames: "Captain Levi, Devon", preview: "Devon: Rain window opens Thursday", time: "Sun", unread: 0 },
  g9: { topic: "Beat battles and sample flips", memberNames: "Captain Levi, Brian", preview: "Brian: This week's sample is posted", time: "Sat", unread: 0 },
};

/* ---- seedGroupThreads (App.tsx lines 238-255) ---- */
export const seedGroupThreads: Record<string, ChatMsg[]> = {
  g2: [
    { id: "g2-1", own: false, name: "Amina", avatar: aminaAvatar, text: "Type clinic teardown is up. Bring a screen that feels off on Thursday.", time: "08:10", online: true },
    { id: "g2-2", own: true, name: "Captain Levi", avatar: ownAvatar, text: "Pinned it to the shelf. Strong signal, arena.", time: "08:14" },
  ],
  g3: [
    { id: "g3-1", own: false, name: "Kian", avatar: kianAvatar, text: "First ten users session notes are in. Network problem, confirmed.", time: "Yesterday", online: true },
  ],
  g4: [
    { id: "g4-1", own: false, name: "Maya", avatar: mayaAvatar, text: "Chapter swap pairs are posted. Trade one chapter this week.", time: "Yesterday", online: true },
  ],
  g5: [
    { id: "g5-1", own: false, name: "Brian", avatar: brianAvatar, text: "Morning signal board is live. Check before you move.", time: "Mon" },
  ],
  g6: [
    { id: "g6-1", own: false, name: "Devon", avatar: devonAvatar, text: "New build is on the test track. Crash reports in the thread, please.", time: "Mon", online: true },
  ],
};

/* ---- seedGroupChat (g1 thread) (App.tsx lines 256-262) ---- */
export const seedGroupChat: ChatMsg[] = [
  { id: "gc1", own: false, name: "Maya", avatar: mayaAvatar, text: "Morning circle — the open-source sprint repo list is pinned above. Pick one before Saturday.", time: "09:12", online: true },
  { id: "gc2", own: false, name: "Zara", avatar: zaraAvatar, text: "Claiming the CLI tool repo. Newcomers, pair with me on the first issue.", time: "09:15", online: true },
  { id: "gc3", own: true, name: "Captain Levi", avatar: ownAvatar, text: "Good signal. I will review the first round of pull requests tonight.", time: "09:18" },
  { id: "gc4", own: false, name: "Devon", avatar: devonAvatar, text: "Demo night stream is set. Bring what you ship, even if it is small.", time: "09:24", online: true },
];


/* ---- BulbIcon (App.tsx lines 301-310) ---- */
function BulbIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <path d="M9.5 18.5h5M10.5 21h3" />
      <path d="M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.3-1.3 2.2H9.7c-.2-.9-.6-1.6-1.3-2.2A6 6 0 0 1 12 3Z" />
      <path d="M12 6.2v5.6M9.2 7.6l5.6 3.2M14.8 7.6l-5.6 3.2" strokeWidth="0.9" opacity="0.85" />
      <path d="M10.2 7.4h3.6M9.6 9.2h4.8M10.4 11h3.2" strokeWidth="0.9" opacity="0.85" />
    </svg>
  );
}

/* ---- WebGraphic + OnlineWeb (App.tsx lines 320-353) ---- */
function WebGraphic({ size = 120, className = "" }: { size?: number; className?: string }) {
  const rings = [46, 34, 22, 11];
  const spokes = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  const pt = (r: number, a: number) => `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      {rings.map((r) => (
        <polygon key={r} points={spokes.map((a) => pt(r, a)).join(" ")} fill="none" stroke="rgba(232,232,238,.9)" strokeWidth="1.15" />
      ))}
      {spokes.map((a, i) => (
        <line key={i} x1="50" y1="50" x2={50 + 46 * Math.cos(a)} y2={50 + 46 * Math.sin(a)} stroke="rgba(232,232,238,.8)" strokeWidth="1" />
      ))}
      {spokes.map((a, i) => (
        <circle key={`n${i}`} cx={50 + 34 * Math.cos(a)} cy={50 + 34 * Math.sin(a)} r="2" fill="#f4f4f6" opacity={i % 2 ? 0.95 : 0.5} />
      ))}
      <circle cx="50" cy="50" r="2.8" fill="#f4f4f6" />
    </svg>
  );
}
function OnlineWeb({ size = 16 }: { size?: number }) {
  const spokes = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  const pt = (r: number, a: number) => `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="online-web shrink-0" aria-hidden="true">
      {[44, 28, 14].map((r) => (
        <polygon key={r} points={spokes.map((a) => pt(r, a)).join(" ")} fill="none" stroke="var(--green)" strokeWidth="7" />
      ))}
      {spokes.map((a, i) => (
        <line key={i} x1="50" y1="50" x2={50 + 44 * Math.cos(a)} y2={50 + 44 * Math.sin(a)} stroke="var(--green)" strokeWidth="6" />
      ))}
      <circle cx="50" cy="50" r="9" fill="var(--green)" />
    </svg>
  );
}

/* ---- presence helpers (App.tsx lines 354-410) ---- */
/* ------------------------------- presence --------------------------------
   One indicator per person: the small green web at the avatar corner,
   only while active. The status line is plain silver text. Seed times
   are relative to load so every state is visible: active now, minutes
   ago, earlier today, yesterday within 25 hours, and older than 25
   hours (which reads nothing at all). */
const PRESENCE_SEED_AT = Date.now();
const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const earlierTodaySeed = (() => {
  const c = PRESENCE_SEED_AT - 3 * 3600_000;
  return c >= startOfDay(PRESENCE_SEED_AT) ? c : startOfDay(PRESENCE_SEED_AT) + 5 * 60_000;
})();
const yesterdaySeed = (() => {
  const c = startOfDay(PRESENCE_SEED_AT) - 30 * 60_000; /* yesterday 11:30 PM, always within 25h */
  return PRESENCE_SEED_AT - c < 60 * 60_000 ? PRESENCE_SEED_AT - 23 * 3600_000 : c;
})();
/* null = active now; a number = last-online timestamp; absent = no presence shown. */
const PRESENCE: Record<string, number | null> = {
  scorptec: null,
  maya: null,
  zara: null,
  amina: PRESENCE_SEED_AT - 12 * 60_000,
  brian: earlierTodaySeed,
  nia: earlierTodaySeed,
  kian: yesterdaySeed,
  ackerman: yesterdaySeed,
  devon: PRESENCE_SEED_AT - 30 * 3600_000,
  omar: PRESENCE_SEED_AT - 49 * 3600_000,
};
const isActiveNow = (id: string) => PRESENCE[id] === null;
function presenceText(id: string, now: number, typing = false): string | null {
  if (id === "captain" || id === "owner") return null; /* never on your own profile */
  if (typing) return "typing…";
  if (!(id in PRESENCE)) return null;
  const last = PRESENCE[id];
  if (last === null) return "Active now";
  const diff = now - last;
  if (diff > 25 * 3600_000) return null; /* beyond 25 hours: reads nothing */
  if (diff < 60 * 60_000) return `Active ${Math.max(1, Math.floor(diff / 60_000))}m ago`;
  const time = new Date(last).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return last >= startOfDay(now)
    ? `Last online today at ${time}`
    : `Last online yesterday at ${time}`;
}
/* Live clock for presence wording: rechecks well within every minute,
   so "Active Xm ago" counts up and crossing 25 hours clears the line
   without a refresh. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, []);
  return now;
}

/* ---- open-profile event (App.tsx lines 411-419) ---- */
/* Every profile picture opens that profile. Avatars dispatch this event
   (App listens and navigates, remembering where to return to); the click
   never bubbles into the parent card, row, vote, or notification. */
export type OpenProfileDetail = { name: string; handle?: string; avatar?: string; note?: string };
export const openProfileEvent = (detail: OpenProfileDetail) => {
  window.dispatchEvent(new CustomEvent<OpenProfileDetail>("desystem:open-profile", { detail }));
};
const isKnownProfileName = (name: string) =>
  name === "Captain Levi" || Object.values(people).some((p) => p.name === name);

/* ---- Avatar (App.tsx lines 420-452) ---- */
export function Avatar({ src, name, size = 44, badge = false, handle, note, profile = true, onActivate }: {
  src: string; name: string; size?: number; badge?: boolean;
  handle?: string; note?: string; profile?: boolean; onActivate?: () => void;
}) {
  const inner = (
    <>
      <span className="oct absolute inset-0 bg-gradient-to-br from-zinc-200 via-zinc-500 to-zinc-700" />
      {src
        // Signed and local reference assets are not a fit for next/image.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt={name} draggable={false} className="oct absolute object-cover" style={{ inset: 1.5, width: size - 3, height: size - 3 }} />
        : <span className="oct absolute flex items-center justify-center bg-[#1e1e22] font-extrabold text-white" style={{ inset: 1.5, fontSize: Math.max(11, size * 0.34) }} aria-label={name}>{name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")}</span>}
      {badge && (
        <span className="absolute -bottom-1 -right-1 rounded-full bg-black p-[2px]">
          <OnlineWeb size={13} />
        </span>
      )}
    </>
  );
  if (profile && (handle || isKnownProfileName(name))) {
    return (
      <button type="button" aria-label={`View ${name}'s profile`} title={`View ${name}'s profile`}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); openProfileEvent({ name, handle, avatar: src, note }); onActivate?.(); }}
        className="card-avatar relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full"
        style={{ width: size, height: size }}>
        {inner}
      </button>
    );
  }
  return (
    <span className="card-avatar relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      {inner}
    </span>
  );
}

/* ---- OctIcon (App.tsx lines 500-510) ---- */
function OctIcon({ size = 40, children, light = false, glow = false, accent = false }: { size?: number; children: React.ReactNode; light?: boolean; glow?: boolean; accent?: boolean }) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center transition-[width,height] duration-300" style={{ width: size, height: size, filter: glow ? "drop-shadow(0 0 10px rgba(255,255,255,.55))" : undefined }}>
      <span className={`oct oct-frame absolute inset-0 ${light ? "bg-gradient-to-br from-white via-zinc-300 to-zinc-500" : "bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800"}`}
        style={accent ? { background: "linear-gradient(150deg, var(--accent), var(--surface-3) 145%)" } : undefined} />
      <span className={`oct absolute ${light ? "bg-zinc-100 text-zinc-900" : accent ? "text-[var(--accent)]" : "bg-[#17171a] text-zinc-100"}`}
        style={{ inset: 1.5, ...(accent ? { background: "color-mix(in srgb, var(--accent) 20%, var(--surface-2))" } : {}) }} />
      <span className="relative z-10 inline-flex">{children}</span>
    </span>
  );
}

/* ---- Sheet (App.tsx lines 551-569) ---- */
function Sheet({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fade-in fixed inset-0 z-[70] overflow-y-auto bg-black/60 px-3 pb-8 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-xl"
      onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex min-h-full items-center justify-center py-4">
        <div className={`sheet-in w-full ${wide ? "max-w-[640px]" : "max-w-[540px]"} overflow-hidden rounded-[24px] border border-[var(--line-strong)] bg-[#141416]/95 shadow-2xl`}
          onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-3 border-b border-[var(--line)] px-5 py-4">
            <h2 className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-tight">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white">
              <X size={16} />
            </button>
          </div>
          <div className="px-5 py-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* ---- MenuShell + MenuItem (App.tsx lines 570-584) ---- */
/* Every three-dot / overflow menu renders through AnchoredMenu: a fixed
   portal, viewport-clamped and flipping, never clipped by its card or
   scroll container. className only carries width + alignment hints. */
function MenuShell({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return <AnchoredMenu label={label} className={className}>{children}</AnchoredMenu>;
}
function MenuItem({ label, icon, onClick, danger = false }: { label: string; icon: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick}
      className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium transition hover:bg-[var(--surface-3)] lg:min-h-[40px] ${danger ? "text-red-400" : "text-zinc-100"}`}>
      <span className={`shrink-0 ${danger ? "text-red-400" : "text-[var(--silver)]"}`}>{icon}</span>
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </button>
  );
}

/* ---- GROUP_CATEGORIES, ICONS, GroupAvatar (GroupsThemes.tsx lines 44-112) ---- */
export const GROUP_CATEGORIES: { name: string; line: string; icon: string; color: string }[] = [
  { name: "Business & Startups", line: "Founders, build slots and honest numbers", icon: "briefcase", color: "#b07a3f" },
  { name: "Trading & Investing", line: "Market signals checked in the open", icon: "trending", color: "#5b8a6a" },
  { name: "Tech & Coding", line: "Code reviews, sprints and weekend builds", icon: "code", color: "#5c8a8f" },
  { name: "Personal Growth", line: "Habits, focus and levelling up together", icon: "star", color: "#a89a5c" },
  { name: "Design & Creative", line: "Teardowns, type clinics, portfolio nights", icon: "palette", color: "#a65b7f" },
  { name: "Music & Sound", line: "Producers, stems, beats and studio time", icon: "music", color: "#7c6aa8" },
  { name: "Farming & Shamba", line: "Rain windows, soil notes, harvest crews", icon: "sprout", color: "#6a7f4d" },
  { name: "Books & Writing", line: "Chapter swaps and Ebooku launch crews", icon: "book", color: "#8a6a4d" },
  { name: "Transport & Mobility", line: "Matatu stages, boda fares, route alerts", icon: "route", color: "#b07a3f" },
  { name: "Finance & Chama", line: "Ledgers, savings circles, soko prices", icon: "landmark", color: "#5b7fa6" },
  { name: "Education & Study", line: "Study sprints and past paper vaults", icon: "study", color: "#6a8aa8" },
  { name: "Sports & Fitness", line: "Training crews and match-day talk", icon: "trophy", color: "#a85f4d" },
];

const ICONS: Record<string, (s: number) => React.ReactNode> = {
  users: (s) => <Users size={s} />, code: (s) => <Code size={s} />, palette: (s) => <Palette size={s} />,
  briefcase: (s) => <Briefcase size={s} />, music: (s) => <Music size={s} />, sprout: (s) => <Sprout size={s} />,
  book: (s) => <BookOpen size={s} />, route: (s) => <Route size={s} />, landmark: (s) => <Landmark size={s} />,
  study: (s) => <GraduationCap size={s} />, trending: (s) => <TrendingUp size={s} />, trophy: (s) => <Trophy size={s} />,
  star: (s) => <Star size={s} />, store: (s) => <Store size={s} />, timer: (s) => <Timer size={s} />,
  compass: (s) => <Compass size={s} />, hash: (s) => <Hash size={s} />,
};
export const AVATAR_COLORS = ["#5c8a8f", "#7c6aa8", "#b07a3f", "#a65b7f", "#6a7f4d", "#5b7fa6", "#a85f4d", "#8a8f5c", "#4d6a8a", "#6a6a78"];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "G";

export function HoneycombMini({ className = "" }: { className?: string }) {
  return <Honeycomb className={className} />;
}
export function OnlineWebMini({ size = 14 }: { size?: number }) {
  const spokes = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  const pt = (r: number, a: number) => `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="online-web shrink-0" aria-hidden="true">
      {[44, 28, 14].map((r) => <polygon key={r} points={spokes.map((a) => pt(r, a)).join(" ")} fill="none" stroke="var(--green)" strokeWidth="7" />)}
      {spokes.map((a, i) => <line key={i} x1="50" y1="50" x2={50 + 44 * Math.cos(a)} y2={50 + 44 * Math.sin(a)} stroke="var(--green)" strokeWidth="6" />)}
      <circle cx="50" cy="50" r="9" fill="var(--green)" />
    </svg>
  );
}
export function GroupAvatar({ group, size = 52 }: { group: { name: string; avatar: AvatarSpec; category?: string }; size?: number }) {
  const spec = group.avatar;
  const cat = GROUP_CATEGORIES.find((c) => c.name === group.category);
  const color = spec?.color ?? cat?.color ?? "#3a3a42";
  const iconKey = spec?.icon ?? cat?.icon ?? "users";
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center overflow-hidden" style={{ width: size, height: size }} aria-hidden="true">
      <span className="oct oct-frame absolute inset-0" style={{ background: `linear-gradient(150deg, ${color}, #101013 135%)` }} />
      <span className="oct absolute bg-black/25" style={{ inset: 1.5 }} />
      {spec?.pattern === "honeycomb" && (
        <span className="absolute inset-0 opacity-60">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="oct absolute border border-white/25" style={{ width: size * 0.42, height: size * 0.42, left: (i % 2) * size * 0.4, top: Math.floor(i / 2) * size * 0.4 }} />
          ))}
        </span>
      )}
      <span className="relative z-10 inline-flex font-extrabold text-white" style={{ fontSize: Math.max(12, size * 0.32) }}>
        {spec?.pattern === "initials" ? initials(group.name) : (ICONS[iconKey] ?? ICONS.users)(Math.round(size * 0.44))}
      </span>
    </span>
  );
}

/* ---- roleOf + fmtMembers (GroupsThemes.tsx lines 176-177) ---- */
export const roleOf = (g: GroupFull): Role | null => g.members.find((m) => m.id === "captain")?.role ?? null;
export const fmtMembers = (n: number) => `${n.toLocaleString()} ${n === 1 ? "member" : "members"}`;

/* ---- seedGroupsFull (GroupsThemes.tsx lines 187-234) ---- */
const M = (id: string, role: Role): GroupMember => ({ id, role });
const base = {
  privacy: "Public" as const, approval: true, whoSend: "All members", whoEdit: "Admins only", whoAdd: "Admins only",
  whoApprove: "All admins" as const, requestNote: "Optional" as const, joinRequests: [] as JoinRequest[],
  rules: "Signals in the open. No spam, no insults, credit the builder. Admins pin what passes.",
};
const JR = (requesterId: string, note: string, time: string, status: JoinRequestStatus = "pending"): JoinRequest =>
  ({ id: `jr-${requesterId}-${time.replace(/\W+/g, "-")}-${status}`, requesterId, note, time, status });
export const seedGroupsFull: GroupFull[] = [
  { ...base, id: "g1", name: "Coding Circle KE", desc: "Daily code reviews and weekend builds for Kenyan devs shipping in the open.", category: "Tech & Coding", memberCount: 12400, online: 318, created: "Jan 2024", createdAt: 1704067200000, lastActivity: "9:24 AM", avatar: { icon: "code", color: "#5c8a8f", pattern: "honeycomb" }, ownerId: "captain", members: [M("captain", "Owner"), M("maya", "Admin"), M("zara", "Member"), M("devon", "Member"), M("amina", "Member"), M("kian", "Member")], pending: ["brian", "scorptec", "nia", "omar"], joinRequests: [
    JR("brian", "I build transport tools and want to join the Saturday open-source sprints. Happy to pair on first issues.", "2h ago"),
    JR("nia", "Frontend dev in Nairobi. I review PRs weekly and would love to join the code review rotation.", "5h ago"),
    JR("omar", "Backend dev shipping APIs. Looking for honest reviews before I launch my first public tool.", "Yesterday"),
    JR("scorptec", "Our founders circle wants a seat in the circle to scout build slots and review with the network.", "Yesterday"),
    JR("zara", "Study tools builder — here for the sprint crew.", "12 Jun 2026", "approved"),
    JR("omar", "First request, sent before my profile was ready.", "2 Jun 2026", "declined"),
  ], tags: "#Coding #OpenSource #Nairobi" },
  { ...base, id: "g6", name: "Mobile Makers", desc: "Android, iOS, and everything between. Demo nights every month.", category: "Tech & Coding", memberCount: 6900, online: 167, created: "Mar 2024", createdAt: 1709251200000, lastActivity: "Mon", avatar: { icon: "timer", color: "#4d6a8a", pattern: "gradient" }, ownerId: "devon", members: [M("devon", "Owner"), M("zara", "Admin"), M("captain", "Member"), M("maya", "Member")], pending: [], tags: "#Mobile #Android #iOS" },
  { ...base, id: "gx-ai", name: "AI Builders KE", desc: "Small models, sharp prompts, real products. Bring what you shipped.", category: "Tech & Coding", memberCount: 3210, online: 143, created: "Feb 2026", createdAt: 1770000000000, lastActivity: "11:02 AM", avatar: { icon: "compass", color: "#7c6aa8", pattern: "honeycomb" }, ownerId: "zara", members: [M("zara", "Owner"), M("maya", "Admin"), M("kian", "Member")], pending: [], privacy: "Private", approval: true, tags: "#AI #BuildInPublic" },
  { ...base, id: "g2", name: "Design Arena", desc: "Teardowns, type clinics, portfolio nights with working art directors.", category: "Design & Creative", memberCount: 8100, online: 204, created: "Nov 2023", createdAt: 1698796800000, lastActivity: "8:10 AM", avatar: { icon: "palette", color: "#a65b7f", pattern: "honeycomb" }, ownerId: "amina", members: [M("amina", "Owner"), M("captain", "Admin"), M("zara", "Member"), M("maya", "Member")], pending: ["devon", "nia"], joinRequests: [
    JR("devon", "I ship mobile builds and want the arena to tear down my onboarding screens before demo night.", "3h ago"),
    JR("nia", "I design in the open and want a seat at the type clinic. Portfolio ready to share.", "Yesterday"),
    JR("maya", "Here for portfolio nights and honest teardowns.", "28 May 2026", "approved"),
  ], tags: "#Design #Typography #UI" },
  { ...base, id: "gx-brand", name: "Brand Forge", desc: "Identities, naming and launch visuals, critiqued kindly and honestly.", category: "Design & Creative", memberCount: 1980, online: 61, created: "Jun 2025", createdAt: 1748736000000, lastActivity: "Yesterday", avatar: { icon: "star", color: "#a85f4d", pattern: "initials" }, ownerId: "amina", members: [M("amina", "Owner"), M("brian", "Member")], pending: [], tags: "#Branding #Identity" },
  { ...base, id: "g3", name: "Founders Web", desc: "Office hours and honest numbers from founders who have survived it.", category: "Business & Startups", memberCount: 5600, online: 129, created: "Aug 2023", createdAt: 1690848000000, lastActivity: "Yesterday", avatar: { icon: "briefcase", color: "#b07a3f", pattern: "gradient" }, ownerId: "scorptec", members: [M("scorptec", "Owner"), M("brian", "Admin"), M("kian", "Admin"), M("captain", "Member"), M("maya", "Member")], pending: [], whoEdit: "All members", tags: "#Founders #Startups #OfficeHours" },
  { ...base, id: "gx-startup", name: "Startup Nairobi", desc: "First ten users, pricing with nerve, and launch checklists that work.", category: "Business & Startups", memberCount: 2740, online: 88, created: "Apr 2025", createdAt: 1743465600000, lastActivity: "7:45 AM", avatar: { icon: "compass", color: "#8a8f5c", pattern: "initials" }, ownerId: "brian", members: [M("brian", "Owner"), M("kian", "Member")], pending: [], tags: "#Startups #Nairobi" },
  { ...base, id: "g5", name: "Signal Traders", desc: "Market signals, checked in the open before anyone moves money.", category: "Trading & Investing", memberCount: 4700, online: 112, created: "May 2024", createdAt: 1714521600000, lastActivity: "Mon", avatar: { icon: "trending", color: "#5b8a6a", pattern: "honeycomb" }, ownerId: "brian", members: [M("brian", "Owner"), M("captain", "Member"), M("devon", "Member")], pending: [], tags: "#Markets #Signals #Finance" },
  { ...base, id: "gx-invest", name: "Long Game Investors", desc: "SACCOs, index funds and patient money. No hype, show your workings.", category: "Trading & Investing", memberCount: 1530, online: 44, created: "Sep 2025", createdAt: 1756684800000, lastActivity: "Sun", avatar: { icon: "landmark", color: "#5b7fa6", pattern: "gradient" }, ownerId: "kian", members: [M("kian", "Owner"), M("amina", "Member")], pending: [], privacy: "Private", approval: true, tags: "#Investing #SACCO" },
  { ...base, id: "gx-focus", name: "Deep Work Circle", desc: "Focus blocks, accountability partners and quiet streaks that compound.", category: "Personal Growth", memberCount: 2210, online: 73, created: "Jan 2025", createdAt: 1735689600000, lastActivity: "6:30 AM", avatar: { icon: "timer", color: "#a89a5c", pattern: "honeycomb" }, ownerId: "kian", members: [M("kian", "Owner"), M("captain", "Member"), M("zara", "Member")], pending: [], tags: "#DeepWork #Habits" },
  { ...base, id: "gx-growth", name: "Morning Signals", desc: "One useful idea before 7 AM, every day, from someone in the web.", category: "Personal Growth", memberCount: 980, online: 39, created: "Nov 2025", createdAt: 1761955200000, lastActivity: "6:58 AM", avatar: { icon: "star", color: "#b07a3f", pattern: "initials" }, ownerId: "maya", members: [M("maya", "Owner"), M("amina", "Admin")], pending: [], tags: "#Growth #Morning" },
  { ...base, id: "g7", name: "Nairobi Sound Lab", desc: "Producers swapping stems, mixes, and studio time across the city.", category: "Music & Sound", memberCount: 4100, online: 142, created: "Feb 2024", createdAt: 1706745600000, lastActivity: "Sun", avatar: { icon: "music", color: "#7c6aa8", pattern: "honeycomb" }, ownerId: "kian", members: [M("kian", "Owner"), M("captain", "Member"), M("brian", "Member")], pending: [], tags: "#Music #Production #Afrobeats" },
  { ...base, id: "g9", name: "Beat Makers KE", desc: "Weekly beat battles and sample flips, judged live by the circle.", category: "Music & Sound", memberCount: 2900, online: 74, created: "Jul 2024", createdAt: 1719792000000, lastActivity: "Sat", avatar: { icon: "music", color: "#a65b7f", pattern: "gradient" }, ownerId: "brian", members: [M("brian", "Owner"), M("kian", "Admin")], pending: [], tags: "#Beats #HipHop #Production" },
  { ...base, id: "g8", name: "Shamba Growers", desc: "Rain windows, soil notes, and harvest crews for small farms.", category: "Farming & Shamba", memberCount: 3800, online: 97, created: "Oct 2023", createdAt: 1696118400000, lastActivity: "Sun", avatar: { icon: "sprout", color: "#6a7f4d", pattern: "honeycomb" }, ownerId: "devon", members: [M("devon", "Owner"), M("captain", "Member"), M("amina", "Member")], pending: [], tags: "#Farming #Shamba #AgriTech" },
  { ...base, id: "gx-agri", name: "AgriTech Builders", desc: "Sensors, rain alerts and tools a shamba can actually trust.", category: "Farming & Shamba", memberCount: 1260, online: 41, created: "Aug 2025", createdAt: 1754006400000, lastActivity: "Yesterday", avatar: { icon: "compass", color: "#5b8a6a", pattern: "initials" }, ownerId: "devon", members: [M("devon", "Owner"), M("zara", "Member")], pending: [], tags: "#AgriTech #Sensors" },
  { ...base, id: "g4", name: "Ebooku Authors", desc: "Chapter swaps and launch crews for first-time authors.", category: "Books & Writing", memberCount: 3200, online: 86, created: "Dec 2023", createdAt: 1701388800000, lastActivity: "Yesterday", avatar: { icon: "book", color: "#8a6a4d", pattern: "gradient" }, ownerId: "maya", members: [M("maya", "Owner"), M("amina", "Admin"), M("captain", "Member")], pending: [], tags: "#Writing #Ebooku #Authors" },
  { ...base, id: "gx-readers", name: "Signal Readers", desc: "One book a month, argued about properly over coffee and threads.", category: "Books & Writing", memberCount: 1740, online: 52, created: "May 2025", createdAt: 1746057600000, lastActivity: "Fri", avatar: { icon: "book", color: "#5b7fa6", pattern: "initials" }, ownerId: "zara", members: [M("zara", "Owner"), M("maya", "Member")], pending: [], tags: "#Books #Reading" },
  { ...base, id: "gx-matatu", name: "Matatu Routes KE", desc: "Stage queues, fare changes and route alerts reported by riders.", category: "Transport & Mobility", memberCount: 5300, online: 186, created: "Mar 2023", createdAt: 1677628800000, lastActivity: "10:15 AM", avatar: { icon: "route", color: "#b07a3f", pattern: "honeycomb" }, ownerId: "brian", members: [M("brian", "Owner"), M("captain", "Member"), M("devon", "Admin")], pending: [], tags: "#Matatu #Nairobi" },
  { ...base, id: "gx-boda", name: "Boda Stage Captains", desc: "Trusted riders, usual routes and fares agreed before the trip.", category: "Transport & Mobility", memberCount: 860, online: 28, created: "Oct 2025", createdAt: 1759276800000, lastActivity: "Yesterday", avatar: { icon: "route", color: "#a85f4d", pattern: "gradient" }, ownerId: "devon", members: [M("devon", "Owner"), M("brian", "Member")], pending: [], privacy: "Private", approval: true, tags: "#Boda #Riders" },
  { ...base, id: "gx-chama", name: "Chama Builders", desc: "Ledgers a whole chama can read, with minutes beside the money.", category: "Finance & Chama", memberCount: 2430, online: 67, created: "Jun 2024", createdAt: 1717200000000, lastActivity: "8:40 AM", avatar: { icon: "landmark", color: "#5b7fa6", pattern: "honeycomb" }, ownerId: "amina", members: [M("amina", "Owner"), M("captain", "Admin"), M("maya", "Member")], pending: ["zara"], joinRequests: [
    JR("zara", "Our study chama wants a ledger every member can read. Keen to learn from builders here.", "4h ago"),
  ], tags: "#Chama #Fintech" },
  { ...base, id: "gx-soko", name: "Soko Price Watchers", desc: "The day's market prices, posted each morning before first customers.", category: "Finance & Chama", memberCount: 1975, online: 59, created: "Sep 2024", createdAt: 1725148800000, lastActivity: "7:12 AM", avatar: { icon: "store", color: "#a65b7f", pattern: "initials" }, ownerId: "maya", members: [M("maya", "Owner"), M("amina", "Member")], pending: [], tags: "#Soko #Prices" },
  { ...base, id: "gx-study", name: "Study Sprint KE", desc: "Revision sprints with your circle and focus streaks that stick.", category: "Education & Study", memberCount: 4600, online: 154, created: "Jan 2024", createdAt: 1705276800000, lastActivity: "9:05 AM", avatar: { icon: "study", color: "#7c6aa8", pattern: "honeycomb" }, ownerId: "zara", members: [M("zara", "Owner"), M("captain", "Member"), M("maya", "Admin")], pending: [], tags: "#Study #Revision" },
  { ...base, id: "gx-papers", name: "Past Paper Vault", desc: "Past papers by subject and year, marking schemes checked by teachers.", category: "Education & Study", memberCount: 2890, online: 71, created: "Apr 2024", createdAt: 1711929600000, lastActivity: "Yesterday", avatar: { icon: "book", color: "#5c8a8f", pattern: "gradient" }, ownerId: "zara", members: [M("zara", "Owner"), M("devon", "Member")], pending: [], tags: "#Exams #Papers" },
];

/* ============================ avatar picker ================================ */

/* ---- ChatBubble + ChatComposer (App.tsx lines 4252-4373) ---- */
function ChatBubble({ msg, showName = false, onProfile }: { msg: ChatMsg; showName?: boolean; onProfile?: () => void }) {
  const handleProfile = () => {
    onProfile?.();
  };
  return (
    <div className={`flex min-w-0 max-w-full items-end gap-2.5 ${msg.own ? "flex-row-reverse" : ""}`}>
      {onProfile ? (
        <button type="button" aria-label={`View ${msg.name}'s profile`} title={`View ${msg.name}'s profile`}
          onClick={(e) => {
            e.stopPropagation();
            openProfileEvent({
              name: msg.name,
              avatar: msg.avatar,
              handle: msg.own ? "@captainlevi" : Object.values(people).find((p) => p.name === msg.name)?.handle,
            });
            handleProfile();
          }} className="shrink-0 cursor-pointer rounded-full">
          <Avatar src={msg.avatar} name={msg.name} size={36} profile={false} />
        </button>
      ) : (
        <Avatar src={msg.avatar} name={msg.name} size={36}
          handle={msg.own ? "@captainlevi" : Object.values(people).find((p) => p.name === msg.name)?.handle} />
      )}
      <div className={`min-w-0 max-w-[78%] sm:max-w-[68%] ${msg.own ? "text-right" : ""}`}>
        {showName && !msg.own && (
          <p className="mb-1 flex items-center gap-1.5 px-1 text-[12px] font-bold text-[var(--silver)]">
            {onProfile ? (
              <button type="button" aria-label={`View ${msg.name}'s profile`}
                onClick={() => {
                  openProfileEvent({
                    name: msg.name,
                    avatar: msg.avatar,
                    handle: Object.values(people).find((p) => p.name === msg.name)?.handle,
                  });
                  onProfile();
                }}
                className="cursor-pointer truncate">{msg.name}</button>
            ) : msg.name}
          </p>
        )}
        {msg.replyTo && (
          <p className="mb-1 truncate rounded-xl border border-[var(--line)] bg-black/40 px-3 py-1.5 text-left text-[12px] text-[var(--muted)]">
            Replying to: {msg.replyTo}
          </p>
        )}
        <div className={`relative inline-block max-w-full break-words rounded-[20px] px-4 py-2.5 text-left text-[15px] leading-relaxed [overflow-wrap:anywhere] ${
          msg.own ? "bubble-own rounded-br-md border border-zinc-300/70 text-white" : "bubble-other rounded-bl-md border border-[var(--line)] text-zinc-100"}`}>
          {msg.attachment && (
            msg.attachment.kind === "pdf" ? (
              <a href={msg.attachment.url} target="_blank" rel="noreferrer"
                className="mb-1 flex items-center gap-2 rounded-[12px] border border-[var(--line)] bg-black/25 px-3 py-2 text-[13px] font-semibold text-zinc-100">
                <FileText size={15} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">{msg.attachment.name}</span>
              </a>
            ) : (
              // Local attachment previews use short-lived blob URLs.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={msg.attachment.url} alt={msg.attachment.name} draggable={false}
                className="mb-1 block max-h-[280px] max-w-full rounded-[14px] object-cover" />
            )
          )}
          {msg.text}
          {msg.reaction && (
            <span className="absolute -bottom-3 right-2 rounded-full border border-[var(--line-strong)] bg-[#1c1c20] px-1.5 py-0.5 text-[12px] leading-none">{msg.reaction}</span>
          )}
        </div>
        <p className="mt-1 px-1 text-[11px] text-[var(--muted)]">{msg.time}</p>
      </div>
    </div>
  );
}

function ChatComposer({
  placeholder, onSend, onAttach, showToast, openMenu, setOpenMenu, menuId, replyTo, clearReply, showEmojiButton = false, onCreateSuggy,
}: {
  placeholder: string;
  onSend: (text: string, replyTo?: string) => void;
  onAttach?: (kind: "pdf" | "image" | "gif", file: File) => void;
  showToast: (m: string) => void;
  openMenu: string | null;
  setOpenMenu: (v: string | null) => void;
  menuId: string;
  replyTo?: string | null;
  clearReply?: () => void;
  showEmojiButton?: boolean;
  onCreateSuggy?: () => void;
}) {
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const gifInputRef = useRef<HTMLInputElement>(null);
  const plusOpen = openMenu === menuId;
  const submit = () => {
    if (!text.trim()) { showToast("Write a message first"); return; }
    onSend(text.trim(), replyTo ?? undefined);
    setText("");
    setEmojiOpen(false);
    clearReply?.();
  };
  const attach = (kind: "PDF" | "Images" | "GIF" | "Emoji") => {
    setOpenMenu(null);
    if (kind === "Emoji") { setEmojiOpen((v) => !v); return; }
    if (kind === "PDF") pdfInputRef.current?.click();
    else if (kind === "Images") imageInputRef.current?.click();
    else gifInputRef.current?.click();
  };
  const handleFile = (kind: "pdf" | "image" | "gif", file: File | null) => {
    if (!file) return;
    const ok =
      kind === "pdf"
        ? file.type === "application/pdf" || /\.pdf$/i.test(file.name)
        : kind === "gif"
          ? file.type === "image/gif"
          : ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    if (!ok) {
      showToast(kind === "pdf" ? "Choose a PDF file." : kind === "gif" ? "Choose a GIF file." : "Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > (kind === "pdf" ? 10 : 5) * 1024 * 1024) {
      showToast(kind === "pdf" ? "PDFs must be 10 MB or smaller." : "Images must be 5 MB or smaller.");
      return;
    }
    onAttach?.(kind, file);
    setEmojiOpen(false);
    clearReply?.();
  };
  return (
    <div className="chat-scroll relative min-w-0 max-w-full shrink-0">
      <input ref={pdfInputRef} type="file" accept="application/pdf,.pdf" className="hidden"
        onChange={(e) => { const file = e.target.files?.[0] ?? null; e.target.value = ""; handleFile("pdf", file); }} />
      <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        onChange={(e) => { const file = e.target.files?.[0] ?? null; e.target.value = ""; handleFile("image", file); }} />
      <input ref={gifInputRef} type="file" accept="image/gif" className="hidden"
        onChange={(e) => { const file = e.target.files?.[0] ?? null; e.target.value = ""; handleFile("gif", file); }} />
      {replyTo && (
        <div className="mb-2 flex items-center gap-2 rounded-2xl border border-[var(--line)] bg-black/40 px-3.5 py-2 text-[13px] text-[var(--silver)]">
          <span className="min-w-0 flex-1 truncate">Replying to: {replyTo}</span>
          <button type="button" aria-label="Cancel reply" onClick={clearReply} className="shrink-0 text-[var(--muted)] hover:text-white"><X size={15} /></button>
        </div>
      )}
      {emojiOpen && (
        <div className="menu-in mb-2 flex flex-wrap gap-1 rounded-[18px] border border-[var(--line-strong)] bg-[#1a1a1e] p-2" role="group" aria-label="Emoji">
          {["🔥", "💡", "🕸️", "👏", "🚀", "❤️", "😂", "🙏", "⚡", "🎯"].map((e) => (
            <button key={e} type="button" aria-label={`Add emoji ${e}`} onClick={() => setText((t) => `${t}${e}`)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[19px] transition hover:bg-[var(--surface-3)]">
              {e}
            </button>
          ))}
        </div>
      )}
      <div className="relative flex min-w-0 max-w-full items-center gap-2">
        <button type="button" aria-label="Attach" aria-expanded={plusOpen} aria-haspopup="menu"
          onClick={() => setOpenMenu(plusOpen ? null : menuId)}
          className="spin-hover inline-flex shrink-0 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)]">
          <OctIcon size={38}><Plus size={18} className={`transition-transform duration-200 ${plusOpen ? "rotate-45" : ""}`} /></OctIcon>
        </button>
        {plusOpen && (
          <MenuShell label="Attach" className="bottom-[calc(100%+8px)] left-0 w-48">
            <MenuItem label="PDF" icon={<FileText size={16} />} onClick={() => attach("PDF")} />
            <MenuItem label="Images" icon={<ImageIcon size={16} />} onClick={() => attach("Images")} />
            <MenuItem label="GIF" icon={<Smile size={16} />} onClick={() => attach("GIF")} />
            <MenuItem label="Emoji" icon={<Smile size={16} />} onClick={() => attach("Emoji")} />
          </MenuShell>
        )}
        {onCreateSuggy && (
          <button type="button" aria-label="Create Suggy" onClick={onCreateSuggy}
            className="spin-hover inline-flex shrink-0 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)]">
            <OctIcon size={38}><BulbIcon size={18} /></OctIcon>
          </button>
        )}
        <input value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
          placeholder={placeholder} aria-label={placeholder}
          className="min-w-0 flex-1 rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-4 py-3 text-[15px] outline-none transition focus:border-zinc-400" />
        {showEmojiButton && (
          <button type="button" aria-label="Emoji" aria-expanded={emojiOpen} onClick={() => setEmojiOpen((v) => !v)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-zinc-200 transition hover:bg-[var(--surface-3)]">
            <Smile size={19} />
          </button>
        )}
        <button type="button" onClick={submit} aria-label="Send message"
          className="post-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-zinc-950 transition hover:bg-zinc-200">
          <Send size={18} className="plane" />
        </button>
      </div>
    </div>
  );
}

/* ---- JoinedGroup + GroupChat (App.tsx lines 4375-4920) ---- */
/* ------------------------------- group chat ------------------------------- */
export type JoinedGroup = Group & { topic: string; memberNames: string; preview: string; time: string; unread: number; full: GroupFull };
export function GroupChat({
  mobileLogo, groupsList, activeGroup, onEnterGroup, onBackToList, onCreateGroupRequest,
  onUpdateGroup, onViewGroup, onDeleteGroup,
  pinned, pinnedMinimized, setPinnedMinimized, messages, onSend,
  openMenu, setOpenMenu, showToast, onOpenSuggy, onCreateSuggy, onMessagePerson, bookCover, onSelectBook,
  panel, setPanel, membersScrollRef, onOpenMemberProfile, networked, onToggleNetwork,
}: {
  mobileLogo: React.ReactNode;
  groupsList: JoinedGroup[];
  activeGroup: JoinedGroup | null;
  onEnterGroup: (id: string) => void;
  onBackToList: () => void;
  onCreateGroupRequest: () => void;
  onUpdateGroup: (g: GroupFull, message?: string) => void;
  onViewGroup: (g: GroupFull, mode: "profile" | "settings", focus?: string) => void;
  onDeleteGroup: (g: GroupFull) => void;
  pinned: { title: string; desc: string; group: string; rate: number };
  pinnedMinimized: boolean;
  setPinnedMinimized: (v: boolean) => void;
  messages: ChatMsg[];
  onSend: (text: string, replyTo?: string, attachment?: ChatAttachment) => void;
  openMenu: string | null;
  setOpenMenu: (v: string | null) => void;
  showToast: (m: string) => void;
  onOpenSuggy: () => void;
  onCreateSuggy: () => void;
  onMessagePerson: (id: string) => void;
  bookCover: (b: Book, h?: number) => React.ReactNode;
  onSelectBook: (b: Book) => void;
  panel: "members" | "shelf" | null;
  setPanel: (v: "members" | "shelf" | null) => void;
  membersScrollRef: React.MutableRefObject<number>;
  onOpenMemberProfile: (personId: string | null) => void;
  networked: Set<string>;
  onToggleNetwork: (person: Person) => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [groupQuery, setGroupQuery] = useState("");
  const [reactions, setReactions] = useState<Record<string, string>>({});
  const [listQuery, setListQuery] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const now = useNow();
  const scrollRef = useRef<HTMLDivElement>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);
  const savedListScroll = useRef(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, activeGroup?.id]);
  useEffect(() => {
    if (!activeGroup && listScrollRef.current) listScrollRef.current.scrollTop = savedListScroll.current;
  }, [activeGroup]);
  const [confirmAction, setConfirmAction] = useState<{ kind: "leave" | "delete"; group: GroupFull } | null>(null);
  const [reportGroup, setReportGroup] = useState<GroupFull | null>(null);
  const viewMemberProfile = (person: Person, isOwner: boolean) => {
    openProfileEvent({ name: person.name, handle: person.handle, avatar: person.avatar, note: person.note });
    onOpenMemberProfile(isOwner ? null : person.id);
  };
  const copyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Message copied");
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); showToast("Message copied"); }
      catch { showToast("Copy is unavailable here"); }
      document.body.removeChild(area);
    }
  };
  const requestLeave = (full: GroupFull) => {
    if (roleOf(full) === "Owner") { showToast("Assign a new owner before leaving"); onViewGroup(full, "settings", "gs-ownership"); }
    else setConfirmAction({ kind: "leave", group: full });
  };
  const groupActionsMenu = (full: GroupFull, context: string) => {
    const role = roleOf(full);
    const menuId = `gc-grp-${context}-${full.id}`;
    const open = openMenu === menuId;
    const close = () => setOpenMenu(null);
    return (
      <div className="relative shrink-0">
        <button type="button" aria-label={`More actions for ${full.name}`} aria-expanded={open}
          onClick={(e) => { e.stopPropagation(); setOpenMenu(open ? null : menuId); }}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white">
          <MoreHorizontal size={19} />
        </button>
        {open && (
          <MenuShell label={`${full.name} actions`} className="right-0 top-[calc(100%+6px)] w-60">
            <MenuItem label="Open chat" icon={<MessagesSquare size={16} />} onClick={() => { close(); onEnterGroup(full.id); }} />
            <MenuItem label="View group" icon={<Users size={16} />} onClick={() => { close(); onViewGroup(full, "profile"); }} />
            {role === "Member" ? (
              <MenuItem label="Group info" icon={<GearIcon size={16} />} onClick={() => { close(); onViewGroup(full, "settings"); }} />
            ) : (
              <>
                <MenuItem label="Group settings" icon={<GearIcon size={16} />} onClick={() => { close(); onViewGroup(full, "settings"); }} />
                <MenuItem label="Edit group profile" icon={<Pencil size={16} />} onClick={() => { close(); onViewGroup(full, "settings", "gs-edit"); }} />
                <MenuItem label="Manage members" icon={<Users size={16} />} onClick={() => { close(); onViewGroup(full, "settings", "gs-members"); }} />
                <MenuItem label={`Join requests${pendingJoinRequests(full).length ? ` (${pendingJoinRequests(full).length})` : ""}`} icon={<UserRound size={16} />} onClick={() => { close(); onViewGroup(full, "settings", "gs-join-requests"); }} />
              </>
            )}
            {role === "Owner" && (
              <MenuItem label="Assign new owner" icon={<UserRound size={16} />} onClick={() => { close(); onViewGroup(full, "settings", "gs-ownership"); }} />
            )}
            <MenuItem label={full.pinnedGroup ? "Unpin group" : "Pin group"} icon={<Pin size={16} />}
              onClick={() => { close(); onUpdateGroup({ ...full, pinnedGroup: !full.pinnedGroup }, full.pinnedGroup ? `${full.name} unpinned` : `${full.name} pinned in Group Chat`); }} />
            <MenuItem label={full.muted ? "Unmute notifications" : "Mute notifications"} icon={<VolumeX size={16} />}
              onClick={() => { close(); onUpdateGroup({ ...full, muted: !full.muted }, full.muted ? `${full.name} unmuted` : `${full.name} muted`); }} />
            <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
            <MenuItem label="Report group" icon={<Flag size={16} />} danger onClick={() => { close(); setReportGroup(full); }} />
            <MenuItem label="Leave group" icon={<LogOut size={16} />} danger onClick={() => { close(); requestLeave(full); }} />
            {role === "Owner" && (
              <MenuItem label="Delete group" icon={<Trash2 size={16} />} danger onClick={() => { close(); setConfirmAction({ kind: "delete", group: full }); }} />
            )}
          </MenuShell>
        )}
      </div>
    );
  };
  const groupDialogs = (
    <>
    {reportGroup && (
      <Sheet title={`Report ${reportGroup.name}`} onClose={() => setReportGroup(null)}>
        <p className="text-[14px] text-[var(--silver)]">Why are you reporting this group?</p>
        <div className="mt-3 flex flex-col gap-2">
          {["Spam or scams", "Harassment", "Misinformation", "Inappropriate content", "Something else"].map((r) => (
            <button key={r} type="button" onClick={() => { setReportGroup(null); showToast(`Report sent — ${r.toLowerCase()} in ${reportGroup.name}`); }}
              className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-[var(--surface-3)] px-4 text-left text-[15px] font-semibold transition hover:bg-zinc-700">
              <Flag size={16} className="shrink-0 text-[var(--silver)]" /> {r}
            </button>
          ))}
        </div>
      </Sheet>
    )}
    {confirmAction && (
    <Sheet title={confirmAction.kind === "leave" ? `Leave ${confirmAction.group.name}?` : `Delete ${confirmAction.group.name}?`}
      onClose={() => setConfirmAction(null)}>
      <p className="text-[15px] leading-relaxed text-[var(--silver)]">
        {confirmAction.kind === "leave"
          ? <>You will leave <span className="font-bold text-white">{confirmAction.group.name}</span> and it will leave your Group Chat list. You can rejoin from Find&apos;em.</>
          : <>This permanently deletes <span className="font-bold text-white">{confirmAction.group.name}</span> for all {fmtMembers(confirmAction.group.memberCount)}. It disappears from Find&apos;em and Group Chat.</>}
      </p>
      <div className="mt-6 flex gap-2.5">
        <button type="button" onClick={() => setConfirmAction(null)}
          className="flex-1 rounded-full bg-[var(--surface-3)] py-3 text-[15px] font-bold text-zinc-100">Cancel</button>
        <button type="button"
          onClick={() => {
            const g = confirmAction.group;
            setConfirmAction(null);
            if (confirmAction.kind === "leave") {
              onUpdateGroup(
                { ...g, members: g.members.filter((m) => m.id !== "captain"), memberCount: Math.max(0, g.memberCount - 1), online: Math.max(0, g.online - 1), pinnedGroup: false },
                `Left ${g.name}`);
              if (activeGroup?.id === g.id) onBackToList();
            } else {
              onDeleteGroup(g);
              if (activeGroup?.id === g.id) onBackToList();
            }
          }}
          className="flex-1 rounded-full bg-white py-3 text-[15px] font-bold text-zinc-950">
          {confirmAction.kind === "leave" ? "Leave group" : "Delete group"}
        </button>
      </div>
    </Sheet>
    )}
    </>
  );

  /* Two panes on desktop: groups on the left, chat screen on the right.
     No group is selected on entry — the right pane shows the empty state
     until a group is picked. Mobile shows the list first, then the chat. */
  const lq = listQuery.trim().toLowerCase();
  const shownGroups = groupsList.filter((g) =>
    !lq || [g.name, g.topic, g.blurb, g.memberNames].some((f) => f.toLowerCase().includes(lq)));
  const groupsPane = (
      <section aria-label="Your groups"
        className={`${activeGroup ? "hidden md:flex" : "flex"} min-h-0 w-full min-w-0 flex-col md:w-[318px] md:shrink-0 lg:w-[340px]`}>
        <header className="z-30 shrink-0 bg-[var(--bg)] pb-2.5">
          <div className="flex h-[52px] items-center gap-2.5 px-1">
            {mobileLogo}
            <span className="spin-hover hidden md:inline-flex"><OctIcon size={38}><Users size={18} /></OctIcon></span>
            <h1 className="min-w-0 flex-1 truncate text-[22px] font-bold tracking-tight">Groups</h1>
            <button type="button" onClick={onCreateGroupRequest}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200">
              <Plus size={15} /> Create group
            </button>
          </div>
          <label className="mt-1 flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5">
            <Search size={16} className="shrink-0 text-[var(--muted)]" />
            <input value={listQuery} onChange={(e) => setListQuery(e.target.value)}
              placeholder="Search your groups" aria-label="Search your groups"
              className="w-full min-w-0 bg-transparent text-[14px] outline-none" />
            {listQuery && (
              <button type="button" aria-label="Clear group search" onClick={() => setListQuery("")} className="shrink-0 text-[var(--muted)] hover:text-white"><X size={15} /></button>
            )}
          </label>
        </header>
        <div ref={listScrollRef} className="chat-scroll min-h-0 min-w-0 max-w-full flex-1 overflow-y-auto overflow-x-clip overscroll-contain" aria-label="Your groups">
          {shownGroups.length > 0 ? (
            <ul className="card flex flex-col gap-1 p-2">
              {shownGroups.map((g) => (
                <li key={g.id} className="flex min-w-0 items-center">
                  <button type="button" aria-label={`Open group ${g.name}`}
                    aria-current={activeGroup?.id === g.id ? "true" : undefined}
                    onClick={() => { savedListScroll.current = listScrollRef.current?.scrollTop ?? 0; onEnterGroup(g.id); }}
                    className={`hover-row flex min-w-0 flex-1 items-center gap-3 rounded-[16px] px-3 py-3 text-left transition hover:bg-[var(--surface-3)] ${activeGroup?.id === g.id ? "bg-[var(--surface-3)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.16)]" : ""}`}>
                    <span className="spin-hover inline-flex shrink-0"><GroupAvatar group={g.full} size={46} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="card-title min-w-0 flex-1 truncate text-[15px] font-bold leading-tight">{g.name}</span>
                        {g.full.pinnedGroup && <Pin size={12} className="shrink-0 fill-[var(--silver)] text-[var(--silver)]" aria-label="Pinned" />}
                        {g.full.muted && <VolumeX size={13} className="shrink-0 text-[var(--muted)]" aria-label="Muted" />}
                        <span className="shrink-0 text-[11px] font-semibold text-[var(--muted)]">{g.time}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-[var(--muted)]">{g.preview}</span>
                      <span className="mt-1 flex items-center gap-1.5 truncate text-[12px] text-[var(--silver)]">
                        {g.members} · <OnlineWeb size={12} /> {g.online} online
                        {(() => {
                          const role = roleOf(g.full);
                          return role === "Owner" || role === "Admin" ? (
                            <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-bold">{role}</span>
                          ) : null;
                        })()}
                      </span>
                    </span>
                    {g.unread > 0 && (
                      <span aria-label={`${g.unread} unread`} className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-white px-1.5 text-[12px] font-bold text-zinc-950">{g.unread}</span>
                    )}
                  </button>
                  {groupActionsMenu(g.full, "list")}
                </li>
              ))}
            </ul>
          ) : (
            <p className="card px-5 py-8 text-center text-[14px] text-[var(--silver)]">No groups match “{listQuery.trim()}”.</p>
          )}
        </div>
      </section>
  );
  const emptyChatPane = (
    <section aria-label="No group selected"
      className="relative hidden min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[24px] bg-[var(--surface)] px-6 md:flex">
      <Honeycomb className="-right-2 -top-2 h-[280px] w-[280px] opacity-70" />
      <Honeycomb className="-bottom-6 -left-4 h-[280px] w-[300px] opacity-50" />
      <div className="relative flex max-w-[340px] flex-col items-center text-center">
        <span className="spin-hover inline-flex"><OctIcon size={84}><WebGraphic size={54} /></OctIcon></span>
        <h2 className="mt-5 text-[22px] font-bold tracking-tight">Select group to chat</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--muted)]">Pick a group from the left to open its chat here.</p>
      </div>
    </section>
  );
  if (!activeGroup) {
    return (
      <main className="chat-scroll flex h-full min-h-0 w-full min-w-0 flex-1 gap-4 overflow-x-clip pb-3 pt-2 lg:py-3">
        {groupsPane}
        {emptyChatPane}
        {groupDialogs}
      </main>
    );
  }

  return (
    <main className="chat-scroll flex h-full min-h-0 w-full min-w-0 flex-1 gap-4 overflow-x-clip pb-3 pt-2 lg:py-3">
      {groupsPane}
      <section aria-label={`${activeGroup.name} chat`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="relative z-30 flex h-[54px] shrink-0 items-center gap-2 bg-[var(--bg)] px-1"
        onWheel={(e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) scrollRef.current?.scrollBy({ top: e.deltaY }); }}>
        <button type="button" onClick={onBackToList} aria-label="Back to groups"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-zinc-100 transition hover:bg-[var(--surface-3)] md:hidden">
          <ChevronLeft size={19} />
        </button>
        <button type="button" aria-label={`View ${activeGroup.name} group profile`} onClick={() => onViewGroup(activeGroup.full, "profile")}
          className="spin-hover inline-flex shrink-0"><GroupAvatar group={activeGroup.full} size={38} /></button>
        <button type="button" aria-label={`View ${activeGroup.name} group profile`} onClick={() => onViewGroup(activeGroup.full, "profile")}
          className="min-w-0 flex-1 text-left">
          <h1 className="truncate text-[17px] font-bold leading-tight tracking-tight">{activeGroup.name}</h1>
          <p className="flex items-center gap-1.5 truncate text-[12px] text-[var(--muted)]">
            {activeGroup.members}
            <OnlineWeb size={12} /> {activeGroup.online} online
            {roleOf(activeGroup.full) && <span>· {roleOf(activeGroup.full)}</span>}
            {activeGroup.full.muted && <span>· muted</span>}
          </p>
        </button>
        {activeGroup.id === "g1" && (
          <button type="button" aria-label={pinnedMinimized ? "Expand pinned signal" : "Minimize pinned signal"} aria-expanded={!pinnedMinimized}
            onClick={() => setPinnedMinimized(!pinnedMinimized)}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] transition hover:bg-[var(--surface-3)] ${pinnedMinimized ? "text-[var(--silver)]" : "text-white"}`}>
            <Pin size={17} className={pinnedMinimized ? "" : "fill-white"} />
          </button>
        )}
        <button type="button"
          aria-label={roleOf(activeGroup.full) === "Member" ? "Group info" : `Group settings${pendingJoinRequests(activeGroup.full).length ? `, ${pendingJoinRequests(activeGroup.full).length} pending join requests` : ""}`}
          title={roleOf(activeGroup.full) === "Member" ? "Group info" : "Group settings"}
          onClick={() => onViewGroup(activeGroup.full, "settings", pendingJoinRequests(activeGroup.full).length && roleOf(activeGroup.full) !== "Member" ? "gs-join-requests" : undefined)}
          className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-zinc-100 transition hover:bg-[var(--surface-3)]">
          <GearIcon size={18} />
          {roleOf(activeGroup.full) !== "Member" && pendingJoinRequests(activeGroup.full).length > 0 && (
            <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold leading-[18px] text-zinc-950">{pendingJoinRequests(activeGroup.full).length}</span>
          )}
        </button>
        <button type="button" aria-label="Search in group chat" aria-expanded={searchOpen}
          onClick={() => { setSearchOpen((v) => !v); if (searchOpen) setGroupQuery(""); }}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-zinc-100 transition hover:bg-[var(--surface-3)]">
          <Search size={18} />
        </button>
        <div className="relative shrink-0">
          <button type="button" aria-label="Group chat menu" aria-expanded={openMenu === "group-menu"}
            onClick={() => setOpenMenu(openMenu === "group-menu" ? null : "group-menu")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-zinc-100 transition hover:bg-[var(--surface-3)]">
            <MoreHorizontal size={19} />
          </button>
          {openMenu === "group-menu" && (
            <MenuShell label="Group chat" className="right-0 top-[calc(100%+6px)] w-60">
              <MenuItem label="View group" icon={<Users size={16} />} onClick={() => { setOpenMenu(null); onViewGroup(activeGroup.full, "profile"); }} />
              <MenuItem label="Chat" icon={<MessagesSquare size={16} />} onClick={() => { setOpenMenu(null); setPanel(null); }} />
              <MenuItem label="Suggy" icon={<BulbIcon size={16} />} onClick={() => { setOpenMenu(null); onCreateSuggy(); }} />
              <MenuItem label="Members" icon={<Users size={16} />} onClick={() => { setOpenMenu(null); setPanel(panel === "members" ? null : "members"); }} />
              <MenuItem label="Shelf" icon={<BookOpen size={16} />} onClick={() => { setOpenMenu(null); setPanel(panel === "shelf" ? null : "shelf"); }} />
              <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
              {roleOf(activeGroup.full) === "Member" ? (
                <MenuItem label="Group info" icon={<GearIcon size={16} />} onClick={() => { setOpenMenu(null); onViewGroup(activeGroup.full, "settings"); }} />
              ) : (
                <>
                  <MenuItem label="Group settings" icon={<GearIcon size={16} />} onClick={() => { setOpenMenu(null); onViewGroup(activeGroup.full, "settings"); }} />
                  <MenuItem label="Edit group profile" icon={<Pencil size={16} />} onClick={() => { setOpenMenu(null); onViewGroup(activeGroup.full, "settings", "gs-edit"); }} />
                  <MenuItem label="Manage members" icon={<Users size={16} />} onClick={() => { setOpenMenu(null); onViewGroup(activeGroup.full, "settings", "gs-members"); }} />
                  <MenuItem label={`Join requests${pendingJoinRequests(activeGroup.full).length ? ` (${pendingJoinRequests(activeGroup.full).length})` : ""}`} icon={<UserRound size={16} />} onClick={() => { setOpenMenu(null); onViewGroup(activeGroup.full, "settings", "gs-join-requests"); }} />
                </>
              )}
              {roleOf(activeGroup.full) === "Owner" && (
                <MenuItem label="Assign new owner" icon={<UserRound size={16} />} onClick={() => { setOpenMenu(null); onViewGroup(activeGroup.full, "settings", "gs-ownership"); }} />
              )}
              <MenuItem label={activeGroup.full.pinnedGroup ? "Unpin group" : "Pin group"} icon={<Pin size={16} />}
                onClick={() => { setOpenMenu(null); onUpdateGroup({ ...activeGroup.full, pinnedGroup: !activeGroup.full.pinnedGroup }, activeGroup.full.pinnedGroup ? `${activeGroup.name} unpinned` : `${activeGroup.name} pinned in Group Chat`); }} />
              <MenuItem label={activeGroup.full.muted ? "Unmute notifications" : "Mute notifications"} icon={<VolumeX size={16} />}
                onClick={() => { setOpenMenu(null); onUpdateGroup({ ...activeGroup.full, muted: !activeGroup.full.muted }, activeGroup.full.muted ? `${activeGroup.name} unmuted` : `${activeGroup.name} muted`); }} />
              <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
              <MenuItem label="Report group" icon={<Flag size={16} />} danger onClick={() => { setOpenMenu(null); setReportGroup(activeGroup.full); }} />
              <MenuItem label="Leave group" icon={<LogOut size={16} />} danger onClick={() => { setOpenMenu(null); requestLeave(activeGroup.full); }} />
              {roleOf(activeGroup.full) === "Owner" && (
                <MenuItem label="Delete group" icon={<Trash2 size={16} />} danger onClick={() => { setOpenMenu(null); setConfirmAction({ kind: "delete", group: activeGroup.full }); }} />
              )}
            </MenuShell>
          )}
        </div>
      </header>

      {searchOpen && (
        <label className="mb-3 flex shrink-0 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5">
          <Search size={16} className="shrink-0 text-[var(--muted)]" />
          <input autoFocus value={groupQuery} onChange={(e) => setGroupQuery(e.target.value)}
            placeholder={`Search ${activeGroup.name} messages`} aria-label="Search group messages"
            className="w-full min-w-0 bg-transparent text-[14px] outline-none" />
          {groupQuery && (
            <button type="button" aria-label="Clear group search" onClick={() => setGroupQuery("")} className="shrink-0 text-[var(--muted)] hover:text-white"><X size={15} /></button>
          )}
        </label>
      )}

      {/* pinned signal: slim bar under the header, never over messages */}
      {activeGroup.id === "g1" && (
      <section aria-label="Pinned signal" className="card static-card relative mb-2 shrink-0 overflow-hidden px-3 py-2"
        onWheel={(e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) scrollRef.current?.scrollBy({ top: e.deltaY }); }}>
        <Honeycomb className="-right-10 -top-8 h-[150px] w-[200px] opacity-50" />
        <div className="relative flex items-start gap-3">
          <span className="spin-hover inline-flex"><OctIcon size={30}><BulbIcon size={15} /></OctIcon></span>
          <button type="button" onClick={onOpenSuggy} className="min-w-0 flex-1 text-left"
            aria-label={`Open pinned signal in Suggy: ${pinned.title}`}>
            <p className="text-[11px] font-bold tracking-[0.16em] text-[var(--silver)]">
              PINNED SIGNAL · {pinned.group.toUpperCase()}
            </p>
            {!pinnedMinimized && (
              <>
                <h2 className="mt-0.5 truncate text-[14px] font-bold leading-snug tracking-tight">{pinned.title}</h2>
                {pinned.desc && <p className="line-clamp-1 text-[12px] leading-relaxed text-[var(--silver)] [overflow-wrap:anywhere]">{pinned.desc}</p>}
                <span className="mt-1 inline-block rounded-full bg-gradient-to-b from-zinc-100 to-zinc-400 px-2.5 py-0.5 text-[11px] font-bold text-zinc-950">{pinned.rate}% pass rate</span>
              </>
            )}
          </button>
          <button type="button" aria-label={pinnedMinimized ? "Expand pinned signal" : "Minimize pinned signal"}
            aria-expanded={!pinnedMinimized} onClick={() => setPinnedMinimized(!pinnedMinimized)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white">
            {pinnedMinimized ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>
      </section>
      )}

      {panel === "members" && (
        <section aria-label="Members"
          ref={(el) => { if (el && Math.abs(el.scrollTop - membersScrollRef.current) > 1) el.scrollTop = membersScrollRef.current; }}
          onScroll={(e) => { membersScrollRef.current = e.currentTarget.scrollTop; }}
          className="chat-scroll drawer-right fixed inset-y-0 right-0 z-[65] flex w-[330px] max-w-[88vw] flex-col overflow-y-auto overflow-x-clip border-l border-[var(--line-strong)] bg-[#101013] p-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))] shadow-2xl">
          <div className="flex items-center gap-2">
            <h2 className="flex-1 text-[16px] font-bold tracking-tight">Members</h2>
            <span className="flex items-center gap-1.5 text-[12px] text-[var(--muted)]"><OnlineWeb size={12} /> {activeGroup.online} online</span>
            <button type="button" onClick={() => setPanel(null)} aria-label="Close members drawer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white"><X size={15} /></button>
          </div>
          <ul className="mt-3 flex flex-col gap-1">
            {activeGroup.full.members.map((m) => m.id === "captain"
              ? { id: "owner", name: "Captain Levi", handle: "@captainlevi", avatar: ownAvatar, note: m.role, role: m.role }
              : { ...(people[m.id] ?? { id: m.id, name: m.id, handle: `@${m.id}`, avatar: ownAvatar, note: m.role }), role: m.role }).map((person) => {
              const isOwner = person.id === "owner";
              const presence = isOwner ? null : presenceText(person.id, now);
              const menuId = `member-${person.id}`;
              return (
                <li key={person.id} className="flex min-w-0 items-center gap-2.5 rounded-2xl px-1 py-1.5">
                  <Avatar src={person.avatar} name={person.name} size={42} badge={!isOwner && isActiveNow(person.id)}
                    onActivate={() => viewMemberProfile(person, isOwner)} />
                  <button type="button" aria-label={`View ${person.name}'s profile`}
                    onClick={() => viewMemberProfile(person, isOwner)}
                    className="min-w-0 flex-1 cursor-pointer text-left">
                    <span className="block truncate text-[14px] font-bold leading-tight">{person.name}{isOwner ? " (you)" : ""}</span>
                    {presence && <span className="block truncate text-[12px] text-[var(--silver)]">{presence}</span>}
                    <span className="block truncate text-[12px] text-[var(--muted)]">{person.handle} · {person.role}</span>
                  </button>
                  {!isOwner && (
                    <button type="button" onClick={(e) => { e.stopPropagation(); onMessagePerson(person.id); }}
                      aria-label={`Message ${person.name}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200">
                      <MessageCircle size={14} /> Message
                    </button>
                  )}
                  <div className="relative shrink-0">
                    <button type="button" aria-label={`More actions for ${person.name}`} aria-expanded={openMenu === menuId}
                      onClick={(e) => { e.stopPropagation(); setOpenMenu(openMenu === menuId ? null : menuId); }}
                      className="inline-flex h-11 w-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-3)] hover:text-white">
                      <MoreHorizontal size={16} />
                    </button>
                    {openMenu === menuId && (
                      <MenuShell label={`${person.name} member actions`} className="right-0 top-[calc(100%+4px)] w-52">
                        <MenuItem label="View profile" icon={<UserRound size={16} />}
                          onClick={() => { setOpenMenu(null); viewMemberProfile(person, isOwner); }} />
                        {!isOwner && (
                          <>
                            <MenuItem label="Message" icon={<MessageCircle size={16} />}
                              onClick={() => { setOpenMenu(null); onMessagePerson(person.id); }} />
                            <MenuItem label={networked.has(person.id) ? "Networked" : "Network"} icon={<Users size={16} />}
                              onClick={() => { setOpenMenu(null); onToggleNetwork(person); }} />
                            <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
                            <MenuItem label={`Mute ${person.name.split(" ")[0]}`} icon={<VolumeX size={16} />}
                              onClick={() => { setOpenMenu(null); showToast(`${person.name} muted in ${activeGroup.name}`); }} />
                          </>
                        )}
                      </MenuShell>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {panel === "shelf" && (
        <section aria-label="Shelf" className="chat-scroll drawer-right fixed inset-y-0 right-0 z-[65] flex w-[330px] max-w-[88vw] flex-col overflow-y-auto overflow-x-clip border-l border-[var(--line-strong)] bg-[#101013] p-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))] shadow-2xl">
          <div className="flex items-center gap-2">
            <h2 className="flex-1 text-[16px] font-bold tracking-tight">Group shelf</h2>
            <button type="button" onClick={() => setPanel(null)} aria-label="Close shelf drawer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white"><X size={15} /></button>
          </div>
          <div className="no-scrollbar -mx-1 mt-3 flex gap-3 overflow-x-auto px-1 pb-1">
            {books.map((b) => (
              <article key={b.id} className="w-[150px] shrink-0">
                {bookCover(b, 120)}
                <button type="button" onClick={() => onSelectBook(b)}
                  className="mt-2 w-full rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] py-1.5 text-[12px] font-bold transition hover:bg-zinc-700">
                  Summary
                </button>
              </article>
            ))}
          </div>
          <h3 className="mt-5 text-[13px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">Shared signals</h3>
          <button type="button" onClick={() => { setPanel(null); onOpenSuggy(); }}
            className="mt-2 flex w-full items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5 text-left transition hover:bg-[var(--surface-3)]">
            <span className="spin-hover inline-flex"><OctIcon size={34}><BulbIcon size={17} /></OctIcon></span>
            <span className="min-w-0">
              <span className="block text-[14px] font-bold leading-snug [overflow-wrap:anywhere]">{pinned.title}</span>
              <span className="mt-1 inline-block rounded-full bg-gradient-to-b from-zinc-100 to-zinc-400 px-2 py-0.5 text-[11px] font-bold text-zinc-950">{pinned.rate}% pass rate</span>
            </span>
          </button>
        </section>
      )}

      <div ref={scrollRef} className="chat-scroll card flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-4 overflow-y-auto overflow-x-clip p-4 sm:p-5" aria-label="Group messages">
        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-[var(--line)]" />
          <span className="rounded-full border border-[var(--line)] bg-black/40 px-3 py-1 text-[11px] font-bold text-[var(--muted)]">Today</span>
          <span className="h-px flex-1 bg-[var(--line)]" />
        </div>
        {messages
          .filter((m) => !groupQuery.trim() || m.text.toLowerCase().includes(groupQuery.trim().toLowerCase()) || m.name.toLowerCase().includes(groupQuery.trim().toLowerCase()))
          .map((m) => (
            <div key={m.id} className="min-w-0 max-w-full">
              <div className={`flex min-w-0 max-w-full items-start gap-1.5 ${m.own ? "flex-row-reverse" : ""}`}>
                <div className="min-w-0 flex-1">
                  <ChatBubble msg={{ ...m, reaction: reactions[m.id] }} showName
                    onProfile={() => onOpenMemberProfile(m.own ? null : Object.values(people).find((p) => p.name === m.name)?.id ?? null)} />
                </div>
                <div className="relative shrink-0 pt-1">
                  <button type="button" aria-label={`Message actions: ${m.text.slice(0, 40)}`} aria-expanded={openMenu === `gc-msg-${m.id}`}
                    onClick={() => setOpenMenu(openMenu === `gc-msg-${m.id}` ? null : `gc-msg-${m.id}`)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-3)] hover:text-white">
                    <MoreHorizontal size={15} />
                  </button>
                  {openMenu === `gc-msg-${m.id}` && (
                    <MenuShell label="Message actions" className={`${m.own ? "right-0" : "left-0"} top-[calc(100%+4px)] w-52`}>
                      <div className="flex items-center gap-1 px-2 pb-1.5 pt-1" role="group" aria-label="React">
                        {["❤️", "🔥", "💡", "👏"].map((r) => (
                          <button key={r} type="button" aria-label={`React ${r}`} aria-pressed={reactions[m.id] === r}
                            onClick={() => { setReactions((prev) => ({ ...prev, [m.id]: prev[m.id] === r ? "" : r })); setOpenMenu(null); }}
                            className={`inline-flex h-9 w-9 items-center justify-center rounded-full text-[17px] transition hover:bg-[var(--surface-3)] ${reactions[m.id] === r ? "bg-[var(--surface-3)] ring-1 ring-white/60" : ""}`}>
                            {r}
                          </button>
                        ))}
                      </div>
                      <MenuItem label="Reply" icon={<MessageCircle size={16} />}
                        onClick={() => { setOpenMenu(null); setReplyTo(m.text.slice(0, 140)); }} />
                      <MenuItem label="Copy" icon={<FileText size={16} />} onClick={() => { setOpenMenu(null); void copyMessage(m.text); }} />
                      <MenuItem label="Pin signal" icon={<Pin size={16} />} onClick={() => { setOpenMenu(null); showToast(`Signal pinned in ${activeGroup.name}`); }} />
                    </MenuShell>
                  )}
                </div>
              </div>
              <div className={`mt-1 flex max-w-full flex-wrap gap-1 ${m.own ? "justify-end pr-12" : "pl-12"}`} role="group" aria-label={`Reactions for message from ${m.name}`}>
                {["❤️", "🔥", "💡"].map((r) => (
                  <button key={r} type="button" aria-label={`React ${r} to ${m.name}`} aria-pressed={reactions[m.id] === r}
                    onClick={() => setReactions((prev) => ({ ...prev, [m.id]: prev[m.id] === r ? "" : r }))}
                    className={`inline-flex h-7 w-8 items-center justify-center rounded-full border text-[13px] transition ${reactions[m.id] === r ? "border-white/70 bg-[var(--surface-3)]" : "border-[var(--line)] bg-black/30 hover:bg-[var(--surface-3)]"}`}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
          ))}
        {groupQuery.trim() && !messages.some((m) => m.text.toLowerCase().includes(groupQuery.trim().toLowerCase())) && (
          <p className="py-6 text-center text-[14px] text-[var(--silver)]">No messages match that search.</p>
        )}
      </div>

      <div className="pt-2">
        {activeGroup.full.whoSend === "Admins only" && roleOf(activeGroup.full) === "Member" ? (
          <p className="flex items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-3.5 text-center text-[13px] font-semibold text-[var(--silver)]">
            <Lock size={14} /> Only admins can send messages in this group
          </p>
        ) : (
          <ChatComposer placeholder={`Message ${activeGroup.name}`} onSend={onSend} showToast={showToast}
            onAttach={(kind, file) => {
              onSend("", replyTo ?? undefined, { kind, name: file.name, url: URL.createObjectURL(file) });
              setReplyTo(null);
            }}
            replyTo={replyTo} clearReply={() => setReplyTo(null)}
            openMenu={openMenu} setOpenMenu={setOpenMenu} menuId="group-attach" onCreateSuggy={onCreateSuggy} />
        )}
      </div>
      </section>
      {groupDialogs}
    </main>
  );
}

/* -------------------------------- messages -------------------------------- */

/* ---- shell helpers (App.tsx lines 2037-2050, 2001-2013, 789-791) ----
   In Home these live in the App shell; here they are plain functions so the
   standalone wiring above stays a few lines. */
export function buildJoinedGroups(
  groupFulls: GroupFull[], readGroups: Set<string>, groupMessages: ChatMsg[],
): JoinedGroup[] {
  return groupFulls
    .filter((g) => g.members.some((m) => m.id === "captain"))
    .sort((a, b) => Number(b.pinnedGroup ?? false) - Number(a.pinnedGroup ?? false) || b.online - a.online)
    .map((g) => ({
      id: g.id, name: g.name, members: fmtMembers(g.memberCount), online: g.online, blurb: g.desc,
      topic: groupMeta[g.id]?.topic ?? g.desc,
      memberNames: g.members.map((m) => (m.id === "captain" ? "Captain Levi" : people[m.id]?.name ?? m.id)).join(", "),
      preview: g.id === "g1"
        ? (groupMessages[groupMessages.length - 1] ? `${groupMessages[groupMessages.length - 1].own ? "You: " : `${groupMessages[groupMessages.length - 1].name}: `}${groupMessages[groupMessages.length - 1].text}` : groupMeta.g1.preview)
        : groupMeta[g.id]?.preview ?? g.desc,
      time: groupMeta[g.id]?.time ?? g.lastActivity,
      unread: g.muted || readGroups.has(g.id) ? 0 : groupMeta[g.id]?.unread ?? 0,
      full: g,
    }));
}
export const bookCoverDefault = (b: Book, h = 168) => (
  <div className="relative overflow-hidden rounded-[10px] border border-[var(--line-strong)]" style={{ background: b.cover, height: h }}>
    <WebGraphic size={130} className="absolute -right-8 -top-8 opacity-40" />
    <span className="oct absolute left-3 top-3 flex h-8 w-8 items-center justify-center bg-white/10 text-zinc-100">
      <BookOpen size={15} />
    </span>
    <div className="absolute inset-x-3 bottom-3">
      <p className="text-[15px] font-bold leading-tight tracking-tight text-white">{b.title}</p>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{b.author}</p>
    </div>
    <span className="absolute inset-y-0 left-0 w-[3px] bg-white/25" />
  </div>
);
export const seedPinnedSignal = {
  title: "Weekly open-source sprint for Nairobi devs",
  desc: "One Saturday a month, the circle picks a local repo, pairs newcomers with maintainers, and ships real pull requests before lunch.",
  group: "Coding Circle KE", rate: 89,
};
export { ownAvatar };
