"use client";
/* eslint-disable */
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { Archive, AtSign, Ban, Bell, BellOff, Bookmark, BookOpen, Building2, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronsUp, Clock, Copy, Eraser, Eye, FileText, Flag, Forward, Globe, Hash, Home, Image as ImageIcon, Inbox, Layers, Link2, LogOut, Mail, MailOpen, Menu, MessageSquare, Minus, MoreHorizontal, Pencil, Reply, Trash2, PanelRightClose, PanelRightOpen, Pin, Plus, Search, Send, Settings, Shield, ShieldOff, Smile, SquarePen, User, UserCheck, UserPlus, Users, VolumeX, Wallet, Wifi, X, } from "lucide-react";
const mayaImg = "/messages-assets/maya.webp";
const kianImg = "/messages-assets/kian.webp";
const zaraImg = "/messages-assets/zara.webp";
const devonImg = "/messages-assets/devon.webp";
const media1 = "/messages-assets/media1.webp";
const media2 = "/messages-assets/media2.webp";
const media3 = "/messages-assets/media3.webp";
const percentImg = "/messages-assets/percent.jpg";
const pickerImg = "/messages-assets/picker.webp";
const EXTRA_MEDIA = [media1, media2, media3];
const SUGGY_PICKER = [
    { id: "pick-0469", src: pickerImg },
    { id: "pick-a75e", src: media1 },
    { id: "pick-710e", src: media2 },
    { id: "pick-f908", src: media3 },
];
const REACTIONS = ["❤️", "😂", "😮", "😢", "🔥", "👍"];
const MORE_REACTIONS = ["🕸️", "🚀", "👏", "🎯", "⚡", "😍", "🤔", "🙏", "💯", "🕷️", "📚", "✨"];
function seedReactions() {
    return {
        m1: { counts: { "❤️": 2, "👍": 1 } },
        m3: { counts: { "🔥": 3, "❤️": 2 } },
        m4: { counts: { "👍": 4 } },
        m12: { counts: { "🔥": 2 } },
        m22: { counts: { "👏": 3, "❤️": 1 } },
        m26: { counts: { "😂": 1 } },
    };
}
function msgPlainText(msg) {
    if (msg.unsent)
        return "You unsent a message";
    return msg.text || msg.title || (msg.kind === "pdf" ? msg.title || "PDF" : msg.kind === "image" ? "Photo" : msg.kind === "gif" ? "GIF" : msg.body || "Message");
}
const PEOPLE = [
    { id: "maya", name: "Maya", handle: "@maya.builds", online: true, signals: 142, books: 38, convId: "maya" },
    { id: "kian", name: "Kian", handle: "@kianreads", online: true, signals: 98, books: 64, convId: "kian" },
    { id: "zara", name: "Zara", handle: "@zara.ships", online: true, signals: 211, books: 27, convId: "zara" },
    { id: "devon", name: "Devon", handle: "@devondev", online: true, signals: 76, books: 19, convId: "devon" },
    { id: "readerke", name: "Reader KE", handle: "@reader.ke", online: false, signals: 54, books: 112, convId: "readerke" },
    { id: "nia", name: "Nia Creates", handle: "@nia.creates", online: false, signals: 167, books: 22, convId: "nia" },
];
const PHOTOS = { maya: mayaImg, kian: kianImg, zara: zaraImg, devon: devonImg };
const INITIALS = { readerke: "RK", nia: "NC", me: "CL" };
const PINNED_INFO = {
    tech: { label: "Pinned signal", title: "Ship the octagon profile frames this week?", detail: "Suggy vote ends in 14h" },
    design: { label: "Pinned signal", title: "New octagon banner is clean", detail: "Silver outline, no glow" },
    nairobi: { label: "Pinned signal", title: "Demo night moved to Thursday", detail: "Same spot, bring the prototype" },
    ebooku: { label: "Pinned signal", title: "Atomic Habits added to Shelf", detail: "Reader KE shelved it on Sunday" },
};
const SHARED_INFO = {
    maya: { label: "Signal", title: "API checklist", detail: "Rate limits are section three · on the Shelf" },
    kian: { label: "Ebooku", title: "Clean Code", detail: "Robert C. Martin · Shared in Ebooku" },
    zara: { label: "Suggy", title: "Octagon profile frames", detail: "Vote counted · 89% and climbing" },
    devon: { label: "Signal", title: "Buffering web badge", detail: "Pulse timing locked at 1.8 seconds" },
    readerke: { label: "Ebooku", title: "Atomic Habits", detail: "Next on your shared Shelf" },
    nia: { label: "File", title: "Banner pack v2.pdf", detail: "4.2 MB · PDF" },
};
function initialConvs() {
    return [
        { id: "tech", name: "Tech & Coding", type: "group", signal: true, preview: "Zara: Suggy vote ends in 14h", previewKind: "suggy", time: "9:41", unread: 3, pinned: true, order: 0, members: "1,284 members · 96 online" },
        { id: "maya", name: "Maya", type: "direct", online: true, preview: "Sent the API checklist to Shelf", time: "9:32", unread: 1, order: 1, handle: "@maya.builds" },
        { id: "devon", name: "Devon", type: "direct", online: true, preview: "typing", previewKind: "typing", time: "9:28", unread: 0, order: 2, handle: "@devondev" },
        { id: "design", name: "Design Arena", type: "group", signal: true, preview: "Nia: New octagon banner is clean", time: "8:57", unread: 0, order: 3, members: "842 members · 61 online" },
        { id: "kian", name: "Kian", type: "direct", online: true, preview: "Shared Clean Code in Ebooku", previewKind: "book", time: "Yesterday", unread: 0, order: 4, handle: "@kianreads" },
        { id: "readerke", name: "Reader KE", type: "direct", online: false, preview: "Networked with you", time: "Yesterday", unread: 0, order: 5, handle: "@reader.ke" },
        { id: "nairobi", name: "Nairobi Builders", type: "group", preview: "Find'em invite: 12 builders joined this week", previewKind: "findem", time: "Mon", unread: 0, order: 6, members: "3,106 members · 214 online" },
        { id: "zara", name: "Zara", type: "direct", online: true, signal: true, preview: "You: Vote counted. 89% and climbing", previewKind: "check", time: "Mon", unread: 0, order: 7, handle: "@zara.ships" },
        { id: "nia", name: "Nia Creates", type: "direct", online: false, preview: "Banner pack v2.pdf", previewKind: "pdf", time: "Sun", unread: 0, order: 8, handle: "@nia.creates" },
        { id: "ebooku", name: "Ebooku Club", type: "group", preview: "Reader KE: Atomic Habits added to Shelf", previewKind: "book", time: "Sun", unread: 0, order: 9, members: "2,470 members · 158 online" },
    ];
}
let mid = 0;
const m = (from, sender, time, text, extra) => ({ id: `m${mid++}`, from, sender, time, text, kind: "text", ...extra });
function initialMessages() {
    mid = 0;
    return {
        tech: [
            m("other", "Devon", "9:12", "Morning web. Who else is shipping before Friday?"),
            m("other", "Maya", "9:18", "API checklist is on the Shelf if anyone needs it."),
            m("me", "You", "9:24", "Grabbed it. The auth section saved me an hour."),
            m("other", "Zara", "9:41", "", { kind: "suggy", title: "Ship the octagon profile frames this week?", body: "Frames spin on hover, badges stay put. Vote before the web closes." }),
            m("other", "Zara", "9:41", "Suggy vote ends in 14h — get your chevrons in."),
        ],
        maya: [
            m("other", "Maya", "9:20", "The endpoints are finally behaving."),
            m("me", "You", "9:26", "Nice. Did the checklist cover rate limits?"),
            m("other", "Maya", "9:32", "Sent the API checklist to Shelf — rate limits are section three."),
        ],
        devon: [
            m("other", "Devon", "9:02", "That buffering web badge idea actually works."),
            m("me", "You", "9:10", "Right? Online, but make it De'System."),
            m("other", "Devon", "9:21", "Hold on, testing the pulse timing now."),
        ],
        design: [
            m("other", "Nia Creates", "8:40", "Dropped the new banner in the arena."),
            m("me", "You", "8:49", "The corner honeycomb fade is perfect."),
            m("other", "Nia Creates", "8:57", "New octagon banner is clean — silver outline, no glow."),
        ],
        kian: [
            m("other", "Kian", "Yesterday", "You still on that refactoring chapter?"),
            m("me", "You", "Yesterday", "Finished it. Naming things is still hard."),
            m("other", "Kian", "Yesterday", "", { kind: "book", title: "Clean Code", body: "Robert C. Martin · Shared in Ebooku" }),
            m("other", "Kian", "Yesterday", "Shared Clean Code in Ebooku for you."),
        ],
        readerke: [
            m("other", "Reader KE", "Yesterday", "Your Shelf picks keep landing."),
            m("me", "You", "Yesterday", "Atomic Habits next, trust me."),
            m("other", "Reader KE", "Yesterday", "Networked with you."),
        ],
        nairobi: [
            m("other", "Wanjiru", "Mon", "Demo night moved to Thursday, same spot."),
            m("me", "You", "Mon", "Bringing the prototype this time."),
            m("other", "Otis", "Mon", "", { kind: "join", title: "Nairobi Builders", body: "Find'em invite: 12 builders joined this week." }),
        ],
        zara: [
            m("other", "Zara", "Mon", "Did my Suggy vote register?"),
            m("me", "You", "Mon", "Vote counted. 89% and climbing"),
            m("other", "Zara", "Mon", "The web provides. 🕸️"),
        ],
        nia: [
            m("other", "Nia Creates", "Sun", "Banner pack is ready when you are."),
            m("me", "You", "Sun", "Send it through."),
            m("other", "Nia Creates", "Sun", "", { kind: "pdf", title: "Banner pack v2.pdf", body: "4.2 MB · PDF" }),
        ],
        ebooku: [
            m("other", "Kian", "Sun", "Shelf is getting heavy in a good way."),
            m("me", "You", "Sun", "One more book never hurt anyone."),
            m("other", "Reader KE", "Sun", "Atomic Habits added to Shelf."),
        ],
    };
}
const REPLIES = {
    maya: "On it — checking the web now.",
    kian: "Say less. Adding it to the Shelf.",
    zara: "Counted. The chevrons never lie.",
    devon: "Bet. Pushing it in a sec.",
};
/* ---------- decorative SVG ---------- */
function SpiderWeb({ size = 180, className = "", stroke = "rgba(255,255,255,0.5)" }) {
    const rings = [0.22, 0.42, 0.62, 0.82, 1];
    const spokes = 8;
    const pt = (r, i) => {
        const a = (i / spokes) * Math.PI * 2 - Math.PI / 2;
        return `${50 + Math.cos(a) * 50 * r},${50 + Math.sin(a) * 50 * r}`;
    };
    return (_jsxs("svg", { width: size, height: size, viewBox: "0 0 100 100", className: className, "aria-hidden": "true", children: [rings.map((r) => (_jsx("polygon", { points: Array.from({ length: spokes }, (_, i) => pt(r, i)).join(" "), fill: "none", stroke: stroke, strokeWidth: "0.7" }, r))), Array.from({ length: spokes }, (_, i) => {
                const [x, y] = pt(1, i).split(",");
                return _jsx("line", { x1: "50", y1: "50", x2: x, y2: y, stroke: stroke, strokeWidth: "0.7" }, i);
            })] }));
}
function Honeycomb({ className = "" }) {
    const hexes = [];
    for (let row = 0; row < 6; row++)
        for (let col = 0; col < 6; col++)
            hexes.push({ x: col * 34 + (row % 2 ? 17 : 0), y: row * 30 });
    const hex = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
    }).join(" ");
    return (_jsx("svg", { width: "220", height: "200", viewBox: "0 0 220 200", className: className, "aria-hidden": "true", style: { maskImage: "radial-gradient(circle at 100% 0%, black 0%, transparent 72%)", WebkitMaskImage: "radial-gradient(circle at 100% 0%, black 0%, transparent 72%)" }, children: hexes.map((h, i) => _jsx("polygon", { points: hex(h.x, h.y, 18), fill: "none", stroke: "rgba(255,255,255,0.16)", strokeWidth: "1" }, i)) }));
}
function WebBadge({ size = 18 }) {
    return (_jsxs("span", { className: "relative inline-flex items-center justify-center shrink-0", style: { width: size, height: size }, "aria-label": "Online", children: [_jsx("span", { className: "web-badge-ring absolute inset-0 rounded-full border border-[var(--green)]" }), _jsx("span", { className: "web-badge-core relative flex items-center justify-center rounded-full bg-black", style: { width: size, height: size }, children: _jsx(SpiderWeb, { size: size, stroke: "var(--green)" }) })] }));
}
function PassRateBadge({ value = "89%" }) {
    return (_jsxs("span", { className: "inline-flex items-center gap-1 rounded-full border border-[#9a9aa2] px-2.5 py-1 text-[11.5px] font-bold text-[#d7d7dc]", children: [_jsx(Shield, { size: 12 }), " ", value, " pass rate"] }));
}
/* ---------- link helpers + Suggy image collage ---------- */
function linkDomain(raw) {
    try {
        const u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
        return u.hostname.includes(".") ? u.hostname.replace(/^www\./, "") : null;
    }
    catch {
        return null;
    }
}
function linkHref(raw) {
    return /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
}
function SuggyCollage({ imgs }) {
    if (imgs.length === 0)
        return null;
    if (imgs.length === 1)
        return _jsx("img", { src: imgs[0], alt: "Suggy image", className: "h-44 w-full rounded-[18px] object-cover" });
    if (imgs.length === 2)
        return (_jsx("span", { className: "grid grid-cols-2 gap-1.5", children: imgs.map((src, i) => _jsx("img", { src: src, alt: "Suggy image", className: "h-32 w-full rounded-[18px] object-cover" }, i)) }));
    if (imgs.length === 3)
        return (_jsxs("span", { className: "grid h-44 grid-cols-2 grid-rows-2 gap-1.5", children: [_jsx("img", { src: imgs[0], alt: "Suggy image", className: "row-span-2 h-full w-full rounded-[18px] object-cover" }), _jsx("img", { src: imgs[1], alt: "Suggy image", className: "h-full min-h-0 w-full rounded-[18px] object-cover" }), _jsx("img", { src: imgs[2], alt: "Suggy image", className: "h-full min-h-0 w-full rounded-[18px] object-cover" })] }));
    return (_jsx("span", { className: "grid grid-cols-2 gap-1.5", children: imgs.map((src, i) => _jsx("img", { src: src, alt: "Suggy image", className: "h-[86px] w-full rounded-[18px] object-cover" }, i)) }));
}
/* ---------- De'System app logo: frameless percent artwork ---------- */
function AppLogo({ size = 52 }) {
    return (_jsxs("span", { className: "logo-frameless relative inline-flex shrink-0 items-center justify-center overflow-hidden", style: { width: size, height: size, transition: "width .32s cubic-bezier(.25,1,.35,1), height .32s cubic-bezier(.25,1,.35,1), transform .25s ease" }, role: "img", "aria-label": "De'System", children: [_jsx("img", { src: percentImg, alt: "", className: "h-full w-full object-contain", style: { mixBlendMode: "screen", filter: "drop-shadow(0 2px 10px rgba(215,215,220,.28))" } }), _jsx("span", { className: "logo-sheen pointer-events-none absolute inset-0", "aria-hidden": "true" })] }));
}
/* ---------- Suggy bulb in octagon framing, web filament ---------- */
function SuggyIcon({ size = 38 }) {
    return (_jsxs("span", { className: "bulb-wrap relative inline-flex shrink-0 items-center justify-center", style: { width: size, height: size }, "aria-hidden": "true", children: [_jsx("span", { className: "suggy-frame oct absolute inset-0 bg-gradient-to-br from-[#e4e4e9] via-[#8a8a91] to-[#c9c9cf]" }), _jsx("span", { className: "oct absolute overflow-hidden bg-black", style: { inset: Math.max(1.2, size * 0.035) } }), _jsxs("svg", { viewBox: "0 0 24 24", className: "bulb-glow relative", style: { width: size * 0.84, height: size * 0.84 }, fill: "none", stroke: "#d7d7dc", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsxs("g", { className: "bulb-rays", strokeWidth: "1.3", children: [_jsx("line", { x1: "12", y1: "0.9", x2: "12", y2: "2.1" }), _jsx("line", { x1: "4.6", y1: "4", x2: "5.5", y2: "4.9" }), _jsx("line", { x1: "19.4", y1: "4", x2: "18.5", y2: "4.9" }), _jsx("line", { x1: "3.1", y1: "9.3", x2: "4.4", y2: "9.3" }), _jsx("line", { x1: "20.9", y1: "9.3", x2: "19.6", y2: "9.3" })] }), _jsx("path", { strokeWidth: "1.25", d: "M12 3.2a6 6 0 0 1 3.6 10.8c-.5.4-.8 1-.8 1.7H9.2c0-.7-.3-1.3-.8-1.7A6 6 0 0 1 12 3.2Z" }), _jsxs("g", { strokeWidth: "0.55", opacity: "0.9", children: [_jsx("polygon", { points: "12,6.8 14.17,8.05 14.17,10.55 12,11.8 9.83,10.55 9.83,8.05" }), _jsx("polygon", { points: "12,8.05 13.08,8.68 13.08,9.93 12,10.55 10.92,9.93 10.92,8.68" }), _jsx("line", { x1: "12", y1: "9.3", x2: "12", y2: "6.8" }), _jsx("line", { x1: "12", y1: "9.3", x2: "14.17", y2: "8.05" }), _jsx("line", { x1: "12", y1: "9.3", x2: "14.17", y2: "10.55" }), _jsx("line", { x1: "12", y1: "9.3", x2: "12", y2: "11.8" }), _jsx("line", { x1: "12", y1: "9.3", x2: "9.83", y2: "10.55" }), _jsx("line", { x1: "12", y1: "9.3", x2: "9.83", y2: "8.05" })] }), _jsx("line", { x1: "9.6", y1: "17.7", x2: "14.4", y2: "17.7", strokeWidth: "1.25" }), _jsx("line", { x1: "10", y1: "19.3", x2: "14", y2: "19.3", strokeWidth: "1.25" }), _jsx("line", { x1: "11", y1: "20.8", x2: "13", y2: "20.8", strokeWidth: "1.25" })] })] }));
}
function AppsGlyph({ size = 19 }) {
    const octPts = (cx, cy, r) => Array.from({ length: 8 }, (_, i) => {
        const a = (Math.PI / 4) * i + Math.PI / 8;
        return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
    }).join(" ");
    return (_jsx("svg", { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": "true", children: [[7, 7], [17, 7], [7, 17], [17, 17]].map(([x, y]) => (_jsx("polygon", { points: octPts(x, y, 4.6), fill: "none", stroke: "currentColor", strokeWidth: "1.7" }, `${x}-${y}`))) }));
}
/* ---------- avatar ---------- */
function GroupGlyph({ id, size }) {
    const s = size * 0.52;
    if (id === "tech")
        return _jsx(SpiderWeb, { size: s, stroke: "#e8e8ec" });
    if (id === "design")
        return _jsx(Layers, { size: s, strokeWidth: 1.6, color: "#e8e8ec" });
    if (id === "nairobi")
        return _jsx(Building2, { size: s, strokeWidth: 1.6, color: "#e8e8ec" });
    return _jsx(BookOpen, { size: s, strokeWidth: 1.6, color: "#e8e8ec" });
}
function OctAvatar({ id, name, size = 58, badge = false }) {
    const photo = PHOTOS[id];
    return (_jsxs("span", { className: "oct-hover relative inline-block shrink-0", style: { width: size, height: size }, children: [_jsx("span", { className: "oct-ring oct absolute inset-0 bg-gradient-to-br from-[#d9d9de] via-[#8a8a91] to-[#c9c9cf]" }), _jsx("span", { className: "oct absolute overflow-hidden bg-[#26262a] flex items-center justify-center", style: { inset: 1.6 }, children: photo ? (_jsx("img", { src: photo, alt: name, className: "h-full w-full object-cover" })) : INITIALS[id] ? (_jsx("span", { className: "font-bold text-white", style: { fontSize: size * 0.32 }, children: INITIALS[id] })) : (_jsx(GroupGlyph, { id: id, size: size })) }), badge && (_jsx("span", { className: "absolute -bottom-0.5 -right-0.5 z-10", children: _jsx(WebBadge, { size: Math.max(16, size * 0.3) }) }))] }));
}
export default function App() {
    const [viewportW, setViewportW] = useState(() => (typeof window !== "undefined" ? window.innerWidth : 390));
    const isDesktop = viewportW >= 1024;
    const [panelCollapsed, setPanelCollapsed] = useState(() => typeof window !== "undefined" && window.innerWidth >= 1024 && window.innerWidth < 1280);
    const [sidebarExpanded, setSidebarExpanded] = useState(false);
    const [convs, setConvs] = useState(initialConvs);
    const [messages, setMessages] = useState(initialMessages);
    const [filter, setFilter] = useState("All");
    const [search, setSearch] = useState("");
    const [openId, setOpenId] = useState(null);
    const [desktopId, setDesktopId] = useState("tech");
    const [drawer, setDrawer] = useState(false);
    const [compose, setCompose] = useState(false);
    const [composeSearch, setComposeSearch] = useState("");
    const [profile, setProfile] = useState(null);
    const [attach, setAttach] = useState(false);
    const [emojiRow, setEmojiRow] = useState(false);
    const [suggySheet, setSuggySheet] = useState(false);
    const [anchored, setAnchored] = useState(null);
    const [reactions, setReactions] = useState(seedReactions);
    const [replyTo, setReplyTo] = useState(null);
    const [pinnedMsgs, setPinnedMsgs] = useState({});
    const [editing, setEditing] = useState(null);
    const [panelPersonId, setPanelPersonId] = useState(null);
    const [panelPinnedMin, setPanelPinnedMin] = useState(false);
    const [networkedPeople, setNetworkedPeople] = useState({ maya: true, kian: true, zara: true, devon: true, readerke: true, nia: false });
    const [mutedPeople, setMutedPeople] = useState({});
    const [restrictedPeople, setRestrictedPeople] = useState({});
    const [groupInfo, setGroupInfo] = useState(false);
    const [settingsMenu, setSettingsMenu] = useState(false);
    const [appsOpen, setAppsOpen] = useState(false);
    const [inboxOpen, setInboxOpen] = useState(false);
    const [earningsOpen, setEarningsOpen] = useState(false);
    const [inboxAccepted, setInboxAccepted] = useState(false);
    const [threadSearchOpen, setThreadSearchOpen] = useState(false);
    const [threadSearch, setThreadSearch] = useState("");
    const [pinnedMin, setPinnedMin] = useState(false);
    const [draft, setDraft] = useState("");
    const [toast, setToast] = useState(null);
    const [typingIn, setTypingIn] = useState(null);
    const [votes, setVotes] = useState({});
    const [savedBooks, setSavedBooks] = useState({});
    const [joined, setJoined] = useState(false);
    const [networkedGroups, setNetworkedGroups] = useState({ tech: true, design: true, nairobi: true, ebooku: true });
    const [suggestedNetworked, setSuggestedNetworked] = useState(false);
    const [suggyTitle, setSuggyTitle] = useState("");
    const [suggyBody, setSuggyBody] = useState("");
    const [suggyImages, setSuggyImages] = useState([]);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [hashtags, setHashtags] = useState(["#coding", "#buildinpublic"]);
    const [hashtagInput, setHashtagInput] = useState("");
    const [mentions, setMentions] = useState([]);
    const [mentionInput, setMentionInput] = useState("");
    const [mentionOpen, setMentionOpen] = useState(false);
    const [suggyLink, setSuggyLink] = useState("");
    const [suggyDuration, setSuggyDuration] = useState("48h");
    const [suggyTargetId, setSuggyTargetId] = useState(null);
    const [targetOpen, setTargetOpen] = useState(false);
    const [discardOpen, setDiscardOpen] = useState(false);
    const mediaIdx = useRef(0);
    const orderSeq = useRef(-1);
    const devonArrived = useRef(false);
    const longPress = useRef(null);
    const longPressed = useRef(false);
    const toastTimer = useRef(null);
    const streamRef = useRef(null);
    const composerRef = useRef(null);
    const menuRef = useRef(null);
    const openAnchoredRect = (rect, kind, personId, convId, msgId, align = "right") => {
        setAnchored((cur) => cur && cur.kind === kind && cur.personId === personId && cur.convId === convId && cur.msgId === msgId
            ? null
            : { kind, personId, convId, msgId, align, rect, confirm: null });
    };
    const openAnchored = (e, kind, personId, convId, msgId, align = "right") => {
        e.stopPropagation();
        const r = e.currentTarget.getBoundingClientRect();
        openAnchoredRect({ top: r.top, bottom: r.bottom, left: r.left, right: r.right }, kind, personId, convId, msgId, align);
    };
    const reactTo = (msgId, emoji) => {
        setReactions((rs) => {
            const cur = rs[msgId] || { counts: {} };
            const counts = { ...cur.counts };
            if (cur.mine) {
                counts[cur.mine] = Math.max(0, (counts[cur.mine] || 1) - 1);
                if (counts[cur.mine] === 0)
                    delete counts[cur.mine];
            }
            if (cur.mine === emoji)
                return { ...rs, [msgId]: { counts } };
            counts[emoji] = (counts[emoji] || 0) + 1;
            return { ...rs, [msgId]: { counts, mine: emoji } };
        });
        setAnchored(null);
    };
    useEffect(() => {
        if (!anchored)
            return;
        const onDown = (e) => {
            const t = e.target;
            if (menuRef.current?.contains(t))
                return;
            if (t.closest("[data-menu-anchor]"))
                return;
            setAnchored(null);
        };
        const onKey = (e) => { if (e.key === "Escape")
            setAnchored(null); };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [anchored]);
    useEffect(() => {
        const onResize = () => setViewportW(window.innerWidth);
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);
    useEffect(() => {
        if (!isDesktop)
            return;
        const onKey = (e) => {
            if ((e.key !== "]" && e.key !== "[") || e.metaKey || e.ctrlKey || e.altKey)
                return;
            const t = e.target;
            if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable))
                return;
            if (e.key === "]")
                setPanelCollapsed((v) => !v);
            else
                setSidebarExpanded((v) => !v);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isDesktop]);
    const showToast = (msg, undoId) => {
        setToast({ msg, undoId });
        if (toastTimer.current)
            window.clearTimeout(toastTimer.current);
        toastTimer.current = window.setTimeout(() => setToast(null), 4200);
    };
    const unreadTotal = convs.filter((c) => !c.archived).reduce((a, c) => a + c.unread, 0);
    const activeId = isDesktop ? desktopId : openId;
    const activeConv = convs.find((c) => c.id === activeId) || null;
    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        return convs
            .filter((c) => !c.archived)
            .filter((c) => filter === "All" ? true : filter === "Groups" ? c.type === "group" : filter === "Direct" ? c.type === "direct" : !!c.signal)
            .filter((c) => !q || c.name.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q))
            .sort((a, b) => a.order - b.order);
    }, [convs, filter, search]);
    const pinned = visible.filter((c) => c.pinned);
    const recent = visible.filter((c) => !c.pinned);
    useEffect(() => {
        streamRef.current?.scrollTo({ top: streamRef.current.scrollHeight, behavior: "smooth" });
    }, [messages, activeId, typingIn, isDesktop]);
    const patchConv = (id, patch) => setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    const openThread = (id) => {
        if (isDesktop)
            setDesktopId(id);
        else
            setOpenId(id);
        setCompose(false);
        setProfile(null);
        setAnchored(null);
        setPanelPersonId(null);
        setGroupInfo(false);
        setReplyTo(null);
        setEditing(null);
        setThreadSearchOpen(false);
        setThreadSearch("");
        setPinnedMin(false);
        patchConv(id, { unread: 0 });
        if (id === "devon" && !devonArrived.current) {
            devonArrived.current = true;
            setTypingIn("devon");
            window.setTimeout(() => {
                setTypingIn((t) => (t === "devon" ? null : t));
                setMessages((ms) => ({ ...ms, devon: [...(ms.devon || []), m("other", "Devon", "Now", "Okay the pulse timing is locked. 1.8 seconds, feels alive.")] }));
                patchConv("devon", { preview: "Okay the pulse timing is locked. 1.8 seconds, feels alive.", previewKind: undefined, time: "Now" });
            }, 2800);
        }
    };
    const pushOwn = (msg, preview, kind, targetId) => {
        if (!targetId && !activeId)
            return;
        const id = targetId || activeId;
        setMessages((ms) => ({ ...ms, [id]: [...(ms[id] || []), msg] }));
        patchConv(id, { preview, previewKind: kind, time: "Now", order: orderSeq.current-- });
        const conv = convs.find((c) => c.id === id);
        if (conv?.type === "direct" && conv.online && REPLIES[id]) {
            window.setTimeout(() => setTypingIn(id), 900);
            window.setTimeout(() => {
                setTypingIn((t) => (t === id ? null : t));
                setMessages((ms) => ({ ...ms, [id]: [...(ms[id] || []), m("other", conv.name, "Now", REPLIES[id])] }));
                patchConv(id, { preview: REPLIES[id], previewKind: undefined, time: "Now" });
            }, 3200);
        }
    };
    const sendText = () => {
        const text = draft.trim();
        if (!text)
            return;
        setDraft("");
        const quote = replyTo || undefined;
        setReplyTo(null);
        pushOwn(m("me", "You", "Now", text, quote ? { quote } : undefined), `You: ${text}`, "check");
    };
    const sendAttachment = (kind) => {
        setAttach(false);
        setEmojiRow(false);
        if (kind === "pdf") {
            pushOwn(m("me", "You", "Now", "", { kind: "pdf", title: "De'System brief.pdf", body: "1.8 MB · PDF" }), "You: De'System brief.pdf", "pdf");
        }
        else {
            const img = EXTRA_MEDIA[mediaIdx.current++ % EXTRA_MEDIA.length];
            pushOwn(m("me", "You", "Now", "", { kind, img }), kind === "gif" ? "You sent a GIF" : "You sent a photo");
        }
    };
    const resetSuggyForm = () => {
        setSuggyTitle("");
        setSuggyBody("");
        setSuggyImages([]);
        setPickerOpen(false);
        setHashtags(["#coding", "#buildinpublic"]);
        setHashtagInput("");
        setMentions([]);
        setMentionInput("");
        setMentionOpen(false);
        setSuggyLink("");
        setSuggyDuration("48h");
        setTargetOpen(false);
        setDiscardOpen(false);
    };
    const openSuggy = () => { setSuggyTargetId(activeId); setDiscardOpen(false); setSuggySheet(true); };
    const suggyHasContent = () => !!(suggyTitle.trim() || suggyBody.trim() || suggyImages.length || mentions.length ||
        suggyLink.trim() || hashtagInput.trim() ||
        hashtags.join(" ") !== "#coding #buildinpublic");
    const cancelSuggy = () => {
        if (suggyHasContent())
            setDiscardOpen(true);
        else {
            setSuggySheet(false);
            resetSuggyForm();
        }
    };
    const addHashtags = (raw) => {
        const tags = raw.split(/[\s,]+/).map((t) => t.replace(/^#+/, "").trim()).filter(Boolean)
            .map((t) => `#${t.toLowerCase()}`);
        if (tags.length)
            setHashtags((hs) => [...hs, ...tags.filter((t) => !hs.includes(t))]);
    };
    const postSuggy = () => {
        const targetId = suggyTargetId || activeId;
        if (!suggyTitle.trim() || !suggyBody.trim() || !targetId)
            return;
        const title = suggyTitle.trim();
        const pending = hashtagInput.trim() ? [`#${hashtagInput.trim().replace(/^#+/, "").toLowerCase()}`] : [];
        const allTags = [...hashtags, ...pending.filter((t) => !hashtags.includes(t))];
        pushOwn(m("me", "You", "Now", "", {
            kind: "suggy", title, body: suggyBody.trim(), ownSuggy: true,
            images: suggyImages.map((id) => SUGGY_PICKER.find((p) => p.id === id).src),
            hashtags: allTags, mentions: [...mentions],
            link: linkDomain(suggyLink) ? suggyLink.trim() : undefined,
            duration: suggyDuration,
        }), `You: Suggy — ${title}`, "suggy", targetId);
        const targetName = convs.find((c) => c.id === targetId)?.name || "the group";
        setSuggySheet(false);
        resetSuggyForm();
        if (targetId !== activeId)
            openThread(targetId);
        showToast(`Suggy posted to ${targetName}`);
    };
    const resetDemo = () => {
        setConvs(initialConvs());
        setMessages(initialMessages());
        setFilter("All");
        setSearch("");
        setOpenId(null);
        setDesktopId("tech");
        setDrawer(false);
        setSettingsMenu(false);
        setThreadSearchOpen(false);
        setThreadSearch("");
        setPinnedMin(false);
        setVotes({});
        setSavedBooks({});
        setJoined(false);
        setDraft("");
        setReactions(seedReactions());
        setReplyTo(null);
        setPinnedMsgs({});
        setEditing(null);
        setNetworkedGroups({ tech: true, design: true, nairobi: true, ebooku: true });
        setSuggestedNetworked(false);
        setAnchored(null);
        setPanelPersonId(null);
        setPanelPinnedMin(false);
        setNetworkedPeople({ maya: true, kian: true, zara: true, devon: true, readerke: true, nia: false });
        setMutedPeople({});
        setRestrictedPeople({});
        setAppsOpen(false);
        setInboxOpen(false);
        setEarningsOpen(false);
        setInboxAccepted(false);
        setSuggySheet(false);
        resetSuggyForm();
        setPanelCollapsed(window.innerWidth >= 1024 && window.innerWidth < 1280);
        setSidebarExpanded(false);
        devonArrived.current = false;
        orderSeq.current = -1;
        mediaIdx.current = 0;
        showToast("Demo reset");
    };
    const prototypeToast = (label) => showToast(`This prototype focuses on Messages — ${label} is not wired up yet`);
    const viewProfile = (p) => {
        setAnchored(null);
        if (isDesktop) {
            setPanelPersonId(p.id);
            setPanelCollapsed(false);
        }
        else
            setProfile(p);
    };
    const onlineCount = (c) => {
        const match = c.members?.match(/([\d,]+) online/);
        return match ? match[1] : String(PEOPLE.filter((p) => p.online).length);
    };
    const previewIcon = (c) => {
        const cls = "inline-block shrink-0 text-[var(--silver)]";
        if (c.previewKind === "suggy")
            return _jsx(ChevronsUp, { size: 15, className: cls });
        if (c.previewKind === "book")
            return _jsx(BookOpen, { size: 14, className: cls });
        if (c.previewKind === "pdf")
            return _jsx(FileText, { size: 14, className: cls });
        if (c.previewKind === "findem")
            return _jsx(Users, { size: 14, className: cls });
        if (c.previewKind === "check")
            return _jsx(CheckCheck, { size: 15, className: cls });
        return null;
    };
    const row = (c, desktop) => {
        const selected = desktop && c.id === desktopId;
        return (_jsxs("div", { className: "group relative", children: [_jsxs("button", { type: "button", "aria-label": `Open conversation with ${c.name}`, "aria-current": selected ? "true" : undefined, className: `row-sheen fade-up flex w-full items-center gap-3 rounded-[18px] py-3 pl-3.5 pr-11 text-left ${selected ? "selected-row" : "bg-[var(--surface)]"}`, onClick: () => { if (!longPressed.current)
                        openThread(c.id); longPressed.current = false; }, onPointerDown: (e) => {
                        longPressed.current = false;
                        const el = e.currentTarget;
                        longPress.current = window.setTimeout(() => {
                            longPressed.current = true;
                            const r = el.getBoundingClientRect();
                            openAnchoredRect({ top: r.top, bottom: r.bottom, left: r.left, right: r.right }, "card", undefined, c.id);
                        }, 550);
                    }, onPointerUp: () => { if (longPress.current)
                        window.clearTimeout(longPress.current); }, onPointerLeave: () => { if (longPress.current)
                        window.clearTimeout(longPress.current); }, onContextMenu: (e) => e.preventDefault(), children: [_jsx(OctAvatar, { id: c.id, name: c.name, size: desktop ? 52 : 58, badge: !!c.online }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { className: "flex items-center gap-1.5", children: [_jsx("span", { className: `truncate text-[16px] leading-tight ${c.unread > 0 ? "font-black" : "font-bold"}`, children: c.name }), c.unread > 0 && _jsx("span", { className: `h-2 w-2 shrink-0 rounded-full ${c.muted ? "bg-[#55555b]" : "bg-white"}`, "aria-hidden": "true" }), c.pinned && _jsx(Pin, { size: 13, className: "shrink-0 rotate-45 text-[var(--silver)]", "aria-label": "Pinned" }), c.muted && _jsx(BellOff, { size: 13, className: "shrink-0 text-[var(--silver)]", "aria-label": "Muted" })] }), _jsxs("span", { className: `mt-0.5 flex items-center gap-1.5 text-[13.5px] ${c.unread > 0 && !c.muted ? "font-semibold text-white" : "text-[var(--silver)]"}`, children: [previewIcon(c), c.previewKind === "typing" ? (_jsxs("span", { className: "flex items-center gap-1.5 italic text-[var(--silver)]", children: ["typing", _jsxs("span", { className: "flex gap-1 pt-1", children: [_jsx("span", { className: "typing-dot h-1.5 w-1.5 rounded-full bg-[var(--silver)]" }), _jsx("span", { className: "typing-dot h-1.5 w-1.5 rounded-full bg-[var(--silver)]" }), _jsx("span", { className: "typing-dot h-1.5 w-1.5 rounded-full bg-[var(--silver)]" })] })] })) : (_jsx("span", { className: "truncate", children: c.preview }))] })] }), _jsxs("span", { className: "flex shrink-0 flex-col items-end gap-1.5 self-start pt-0.5", children: [_jsx("span", { className: "text-[12px] text-[var(--silver-dim)]", children: c.time }), c.unread > 0 && (_jsx("span", { className: `flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${c.muted ? "bg-[#55555b] text-white" : "bg-white text-black"}`, children: c.unread }))] }), selected && (_jsx("span", { className: "pointer-events-none absolute -right-2 -top-2 opacity-50", "aria-hidden": "true", children: _jsx(SpiderWeb, { size: 34, stroke: "rgba(255,255,255,0.65)" }) }))] }), _jsx("button", { type: "button", "aria-label": `Actions for ${c.name}`, "data-menu-anchor": true, "aria-haspopup": "menu", "aria-expanded": anchored?.kind === "card" && anchored.convId === c.id, className: "dots-btn press absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--surface-3)] text-white", onClick: (e) => openAnchored(e, "card", undefined, c.id), children: _jsx(MoreHorizontal, { size: 18 }) })] }, c.id));
    };
    const composeQ = composeSearch.trim().toLowerCase();
    const composePeople = PEOPLE.filter((p) => !composeQ || p.name.toLowerCase().includes(composeQ));
    const composeGroups = convs.filter((c) => c.type === "group" && (!composeQ || c.name.toLowerCase().includes(composeQ)));
    const sheetWrap = (children, close, label) => (_jsxs("div", { className: "absolute inset-0 z-40", role: "dialog", "aria-label": label, children: [_jsx("button", { type: "button", "aria-label": "Close", className: "absolute inset-0 h-full w-full bg-black/70", onClick: close }), _jsxs("div", { className: "sheet-up absolute inset-x-0 bottom-0 mx-auto max-h-[86%] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] bg-[#161618] px-5 pb-7 pt-3", children: [_jsx("div", { className: "mx-auto mb-4 h-1.5 w-11 rounded-full bg-[#3d3d42]" }), children] })] }));
    /* ----- collapsible right panel toggle ----- */
    const panelToggle = () => (_jsxs("button", { type: "button", onClick: () => setPanelCollapsed((v) => !v), "aria-label": panelCollapsed ? "Expand right panel" : "Collapse right panel", "aria-expanded": !panelCollapsed, title: panelCollapsed ? "Expand panel" : "Collapse panel", className: "toggle-btn press group/tip relative flex h-10 w-10 shrink-0 items-center justify-center text-white", children: [_jsx("span", { className: "toggle-frame oct absolute inset-0 bg-[#55555c]", "aria-hidden": "true" }), _jsx("span", { className: "toggle-frame oct absolute inset-[1.2px] bg-[#141416]", "aria-hidden": "true" }), _jsx("span", { className: "relative flex transition-transform duration-300", style: { transform: panelCollapsed ? "scaleX(-1)" : "scaleX(1)" }, "aria-hidden": "true", children: panelCollapsed ? _jsx(PanelRightOpen, { size: 19 }) : _jsx(PanelRightClose, { size: 19 }) }), _jsx("span", { className: `pointer-events-none absolute top-full z-50 mt-2 hidden whitespace-nowrap rounded-full border border-[#4c4c52] bg-[#1e1e21] px-3 py-1 text-[11.5px] font-semibold text-white group-hover/tip:block right-0`, children: panelCollapsed ? "Expand panel" : "Collapse panel" })] }));
    /* ----- thread message bubble ----- */
    const renderMsg = (msg) => {
        const mine = msg.from === "me";
        const convIdForMsg = activeId || "";
        const msgReactions = reactions[msg.id];
        const reactionEntries = msgReactions ? Object.entries(msgReactions.counts).filter(([, n]) => n > 0) : [];
        const reactionTotal = reactionEntries.reduce((a, [, n]) => a + n, 0);
        const isEditing = editing?.msgId === msg.id;
        const msgDots = (extraCls = "") => (_jsx("button", { type: "button", "data-menu-anchor": true, "aria-haspopup": "menu", "aria-expanded": anchored?.kind === "msg" && anchored.msgId === msg.id, "aria-label": `Message options from ${msg.sender}`, onClick: (e) => openAnchored(e, "msg", undefined, convIdForMsg, msg.id, mine ? "right" : "left"), className: `msg-dots press flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-full text-[var(--silver)] hover:bg-[var(--surface-3)] hover:text-white ${extraCls}`, children: _jsx(MoreHorizontal, { size: 18 }) }));
        const reactionPill = reactionTotal > 0 && !msg.unsent ? (_jsxs("button", { type: "button", "data-menu-anchor": true, "aria-haspopup": "menu", "aria-label": `${reactionTotal} reactions. Open message options`, onClick: (e) => openAnchored(e, "msg", undefined, convIdForMsg, msg.id, mine ? "right" : "left"), className: `press absolute -bottom-3 z-10 flex items-center gap-1 rounded-full border border-[#4c4c52] bg-[#1e1e21] px-2 py-0.5 text-[12px] font-bold shadow-lg ${mine ? "left-2" : "right-2"}`, children: [_jsx("span", { "aria-hidden": "true", children: reactionEntries.map(([e]) => e).join("") }), _jsx("span", { children: reactionTotal })] })) : null;
        const longPressProps = {
            onPointerDown: (e) => {
                if (e.pointerType !== "touch")
                    return;
                const el = e.currentTarget;
                longPress.current = window.setTimeout(() => {
                    const r = el.getBoundingClientRect();
                    openAnchoredRect({ top: r.top, bottom: r.bottom, left: mine ? r.left : r.right - 32, right: mine ? r.left + 32 : r.right }, "msg", undefined, convIdForMsg, msg.id, mine ? "right" : "left");
                }, 550);
            },
            onPointerUp: () => { if (longPress.current)
                window.clearTimeout(longPress.current); },
            onPointerLeave: () => { if (longPress.current)
                window.clearTimeout(longPress.current); },
            onContextMenu: (e) => e.preventDefault(),
        };
        const vote = votes[msg.id];
        const up = (msg.ownSuggy ? 0 : 24) + (vote === "up" ? 1 : 0);
        const down = (msg.ownSuggy ? 0 : 3) + (vote === "down" ? 1 : 0);
        const card = (_jsxs(_Fragment, { children: [msg.kind === "suggy" && (_jsxs("div", { className: `${msg.images?.length ? "w-[300px]" : "w-[260px]"} max-w-full`, children: [_jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [_jsxs("span", { className: "suggy-hover flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--silver)]", children: [_jsx(SuggyIcon, { size: 24 }), " Suggy vote"] }), _jsx(PassRateBadge, {}), _jsx("span", { className: "ml-auto", children: msgDots("-mr-1.5") })] }), msg.images && msg.images.length > 0 && (_jsx("div", { className: "mt-2.5", children: _jsx(SuggyCollage, { imgs: msg.images }) })), _jsx("p", { className: "mt-2 font-bold leading-snug [overflow-wrap:anywhere]", children: msg.title }), _jsx("p", { className: "mt-1 text-[13px] leading-snug text-[var(--silver)] [overflow-wrap:anywhere]", children: msg.body }), msg.hashtags && msg.hashtags.length > 0 && (_jsx("p", { className: "mt-2 flex flex-wrap gap-1.5", children: msg.hashtags.map((t) => (_jsx("span", { className: "rounded-full bg-[var(--surface-3)] px-2.5 py-1 text-[11.5px] font-semibold text-[#d7d7dc]", children: t }, t))) })), msg.mentions && msg.mentions.length > 0 && (_jsx("p", { className: "mt-1.5 flex flex-wrap gap-1.5", children: msg.mentions.map((name) => (_jsxs("span", { className: "rounded-full bg-white px-2.5 py-1 text-[11.5px] font-bold text-black", children: ["@", name] }, name))) })), msg.link && linkDomain(msg.link) && (_jsxs("a", { href: linkHref(msg.link), target: "_blank", rel: "noopener noreferrer", className: "press mt-2.5 flex items-center gap-2.5 rounded-2xl bg-[var(--surface-3)] px-3.5 py-2.5", children: [_jsx(Globe, { size: 17, className: "shrink-0 text-[var(--silver)]" }), _jsx("span", { className: "min-w-0 flex-1 truncate text-[13px] font-semibold", children: linkDomain(msg.link) }), _jsx(Link2, { size: 15, className: "shrink-0 text-[var(--silver)]" })] })), _jsxs("div", { className: "mt-3 flex flex-wrap items-center gap-2", children: [_jsxs("button", { type: "button", "aria-label": "Vote for this Suggy", "aria-pressed": vote === "up", disabled: !!msg.ownSuggy, onClick: () => setVotes((v) => ({ ...v, [msg.id]: vote === "up" ? null : "up" })), className: `press flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-50 ${vote === "up" ? "bg-white text-black" : "bg-[var(--surface-3)] text-white"}`, children: [_jsx(ChevronsUp, { size: 16, strokeWidth: 2.8 }), " ", up] }), _jsxs("button", { type: "button", "aria-label": "Vote against this Suggy", "aria-pressed": vote === "down", disabled: !!msg.ownSuggy, onClick: () => setVotes((v) => ({ ...v, [msg.id]: vote === "down" ? null : "down" })), className: `press flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold disabled:opacity-50 ${vote === "down" ? "bg-white text-black" : "bg-[var(--surface-3)] text-white"}`, children: [_jsx(ChevronsUp, { size: 16, strokeWidth: 2.8, className: "rotate-180" }), " ", down] }), msg.duration && (_jsxs("span", { className: "flex items-center gap-1 text-[12px] font-semibold text-[var(--silver)]", children: [_jsx(Clock, { size: 13 }), " ", msg.duration, " \u00B7 80% to pass"] }))] }), msg.ownSuggy && (_jsx("p", { className: "mt-2 text-[12px] text-[var(--silver-dim)]", children: "Your signal \u2014 you can't vote on it." }))] })), msg.kind === "book" && (_jsxs("div", { className: "w-[230px] max-w-full", children: [_jsxs("div", { className: "flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--silver)]", children: [_jsx(BookOpen, { size: 14 }), " Ebooku"] }), _jsx("p", { className: "mt-1.5 font-bold leading-snug", children: msg.title }), _jsx("p", { className: "mt-0.5 text-[13px] text-[var(--silver)]", children: msg.body }), _jsx("button", { type: "button", "aria-pressed": !!savedBooks[msg.id], onClick: () => setSavedBooks((s) => ({ ...s, [msg.id]: !s[msg.id] })), className: `press mt-3 rounded-full px-4 py-1.5 text-[13px] font-bold ${savedBooks[msg.id] ? "bg-[var(--surface-3)] text-white" : "bg-white text-black"}`, children: savedBooks[msg.id] ? "Saved to Shelf ✓" : "Save to Shelf" })] })), msg.kind === "join" && (_jsxs("div", { className: "w-[230px] max-w-full", children: [_jsxs("div", { className: "flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--silver)]", children: [_jsx(Users, { size: 14 }), " Find'em invite"] }), _jsx("p", { className: "mt-1.5 font-bold leading-snug", children: msg.title }), _jsx("p", { className: "mt-0.5 text-[13px] text-[var(--silver)]", children: msg.body }), _jsx("button", { type: "button", "aria-pressed": joined, onClick: () => setJoined((j) => !j), className: `press mt-3 rounded-full px-4 py-1.5 text-[13px] font-bold ${joined ? "bg-[var(--surface-3)] text-white" : "bg-white text-black"}`, children: joined ? "Joined ✓" : "Join group" })] })), msg.kind === "pdf" && (_jsxs("div", { className: "flex w-[220px] max-w-full items-center gap-3", children: [_jsx("span", { className: "oct flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--surface-3)]", children: _jsx(FileText, { size: 20 }) }), _jsxs("span", { className: "min-w-0", children: [_jsx("span", { className: "block truncate font-bold", children: msg.title }), _jsx("span", { className: "block text-[12px] text-[var(--silver)]", children: msg.body })] })] })), (msg.kind === "image" || msg.kind === "gif") && msg.img && (_jsxs("span", { className: "relative block w-[220px] max-w-full overflow-hidden rounded-2xl", children: [_jsx("img", { src: msg.img, alt: msg.kind === "gif" ? "GIF attachment" : "Photo attachment", className: `h-44 w-full object-cover ${msg.kind === "gif" ? "gif-anim" : ""}` }), msg.kind === "gif" && (_jsx("span", { className: "absolute bottom-2 left-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-black tracking-widest", children: "GIF" }))] })), msg.quote && !msg.unsent && (_jsxs("span", { className: "mb-2 block rounded-xl border-l-2 border-white/70 bg-black/35 px-3 py-2", children: [_jsx("span", { className: "block text-[11px] font-bold text-[var(--silver)]", children: msg.quote.sender }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--silver)]", children: msg.quote.text })] })), msg.unsent ? (_jsx("span", { className: "italic text-[var(--silver)]", children: "You unsent a message" })) : isEditing ? (_jsxs("span", { className: "block w-[240px] max-w-full", children: [_jsx("textarea", { value: editing.text, autoFocus: true, rows: 2, "aria-label": "Edit message", onChange: (e) => setEditing({ msgId: msg.id, text: e.target.value }), className: "w-full resize-none rounded-xl bg-black/40 px-3 py-2 text-[15px] [overflow-wrap:anywhere]" }), _jsxs("span", { className: "mt-2 flex justify-end gap-2", children: [_jsx("button", { type: "button", onClick: () => setEditing(null), className: "press rounded-full border border-[#55555c] px-4 py-1.5 text-[13px] font-bold", children: "Cancel" }), _jsx("button", { type: "button", disabled: !editing.text.trim(), onClick: () => {
                                        const text = editing.text.trim();
                                        setMessages((ms) => ({
                                            ...ms,
                                            [convIdForMsg]: (ms[convIdForMsg] || []).map((x) => x.id === msg.id ? { ...x, text, edited: true } : x),
                                        }));
                                        setEditing(null);
                                        showToast("Message edited");
                                    }, className: "press rounded-full bg-white px-4 py-1.5 text-[13px] font-bold text-black disabled:opacity-50", children: "Save" })] })] })) : ((!msg.kind || msg.kind === "text") && (_jsxs("span", { className: "[overflow-wrap:anywhere]", children: [msg.text, msg.edited && _jsx("span", { className: "ml-1.5 text-[11px] text-[var(--silver-dim)]", children: "(edited)" })] })))] }));
        if (mine) {
            return (_jsxs("div", { className: `msg-in group/msg flex items-end justify-end gap-1 ${reactionTotal > 0 && !msg.unsent ? "mb-2.5" : ""}`, children: [msg.kind !== "suggy" && msgDots(), _jsxs("div", { className: "relative max-w-[76%]", children: [_jsx("p", { className: "mb-1 text-right text-[11px] text-[var(--silver-dim)]", children: "You" }), _jsxs("div", { ...longPressProps, className: `relative rounded-[20px] rounded-br-md bg-[var(--surface-3)] text-[15px] leading-snug ${(msg.kind === "image" || msg.kind === "gif") && !msg.unsent ? "p-1.5" : "px-4 py-2.5"}`, children: [card, reactionPill] }), _jsxs("p", { className: "mt-1 flex items-center justify-end gap-1 text-[11px] text-[var(--silver-dim)]", children: [msg.time, " ", _jsx(CheckCheck, { size: 14, "aria-label": "Read" })] })] }), _jsx(OctAvatar, { id: "me", name: "Captain Levi", size: 34 })] }, msg.id));
        }
        const senderId = PEOPLE.find((p) => p.name === msg.sender)?.id || activeId || "me";
        return (_jsxs("div", { className: `msg-in group/msg flex items-end gap-1 ${reactionTotal > 0 && !msg.unsent ? "mb-2.5" : ""}`, children: [_jsx(OctAvatar, { id: senderId, name: msg.sender, size: 34 }), _jsxs("div", { className: "relative max-w-[76%]", children: [_jsxs("p", { className: "mb-1 text-[11px] text-[var(--silver-dim)]", children: [msg.sender, " \u00B7 ", msg.time] }), _jsxs("div", { ...longPressProps, className: `relative rounded-[20px] rounded-bl-md bg-[var(--surface)] text-[15px] leading-snug ${(msg.kind === "image" || msg.kind === "gif") && !msg.unsent ? "p-1.5" : "px-4 py-2.5"}`, children: [card, reactionPill] })] }), msg.kind !== "suggy" && msgDots()] }, msg.id));
    };
    /* ----- inbox list (mobile + desktop column) ----- */
    const renderList = (desktop) => (_jsxs("section", { className: desktop
            ? "relative flex h-full w-[360px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0b0b0c]"
            : "relative flex h-full w-full flex-col", "aria-label": "Messages", children: [_jsx(Honeycomb, { className: "pointer-events-none absolute -top-6 right-0 opacity-90" }), _jsx(SpiderWeb, { size: 190, className: "pointer-events-none absolute -right-16 -top-16 opacity-[0.13]" }), _jsxs("header", { className: `relative px-5 ${desktop ? "pt-5" : "pt-3"}`, children: [_jsxs("div", { className: "flex items-start justify-between gap-3", children: [!desktop && (_jsx("button", { type: "button", "aria-label": "Open menu", onClick: () => setDrawer(true), className: "press mt-2 flex h-10 w-10 items-center justify-center rounded-full text-white", children: _jsx(Menu, { size: 26 }) })), _jsxs("div", { className: "min-w-0 flex-1 pt-1", children: [_jsx("h1", { className: `font-black leading-none tracking-tight ${desktop ? "text-[30px]" : "text-[38px]"}`, children: "Messages" }), _jsxs("p", { className: "mt-1.5 text-[14px] text-[var(--silver)]", children: ["Networked conversations", unreadTotal > 0 && _jsxs("span", { className: "text-white", children: [" \u00B7 ", unreadTotal, " unread"] })] })] }), _jsxs("button", { type: "button", "aria-label": "New message", onClick: () => setCompose(true), className: "spin-hover press relative mt-1.5 flex h-12 w-12 shrink-0 items-center justify-center", children: [_jsx("span", { className: "oct absolute inset-0 bg-[#55555c]" }), _jsx("span", { className: "oct absolute inset-[1px] bg-[#151517]" }), _jsx(SquarePen, { size: 21, className: "spin-icon relative" })] })] }), _jsxs("div", { className: "relative mt-4", children: [_jsx(Search, { size: 18, className: "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--silver)]" }), _jsx("input", { value: search, onChange: (e) => setSearch(e.target.value), placeholder: "Search messages, groups, people", "aria-label": "Search messages, groups, people", className: "w-full rounded-full bg-[var(--surface)] py-3 pl-11 pr-11 text-[15px] placeholder:text-[var(--silver-dim)]" }), search && (_jsx("button", { type: "button", "aria-label": "Clear search", onClick: () => setSearch(""), className: "press absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--surface-3)]", children: _jsx(X, { size: 15 }) }))] }), _jsx("div", { className: "mt-3.5 flex flex-wrap gap-2", role: "tablist", "aria-label": "Filter conversations", children: ["All", "Groups", "Direct", "Signals"].map((f) => (_jsx("button", { type: "button", role: "tab", "aria-selected": filter === f, onClick: () => setFilter(f), className: `chip rounded-full px-4 py-1.5 text-[13.5px] font-semibold ${filter === f ? "bg-white text-black" : "border border-[#4c4c52] text-[var(--silver)]"}`, children: f }, f))) })] }), _jsxs("div", { className: "relative flex-1 overflow-y-auto px-5 pb-8", children: [_jsx("p", { className: "mb-2.5 mt-5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Active now" }), _jsx("div", { className: "flex gap-4 overflow-x-auto pb-1", children: PEOPLE.filter((p) => p.online).map((p) => (_jsxs("button", { type: "button", onClick: () => setProfile(p), "aria-label": `View ${p.name}'s profile`, className: "press flex w-[68px] shrink-0 flex-col items-center gap-1.5", children: [_jsx(OctAvatar, { id: p.id, name: p.name, size: 60, badge: true }), _jsx("span", { className: "w-full truncate text-center text-[12.5px] text-[var(--silver)]", children: p.name })] }, p.id))) }), visible.length === 0 ? (_jsxs("div", { className: "fade-up flex flex-col items-center px-6 py-16 text-center", children: [_jsx(AppLogo, { size: 72 }), _jsx("p", { className: "mt-4 font-semibold", children: "No conversations in this web yet" }), _jsx("button", { type: "button", onClick: () => { setSearch(""); setFilter("All"); }, className: "press mt-4 rounded-full bg-white px-5 py-2 text-[13.5px] font-bold text-black", children: "Clear search" })] })) : (_jsxs(_Fragment, { children: [pinned.length > 0 && (_jsxs(_Fragment, { children: [_jsx("p", { className: "mb-2.5 mt-6 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Pinned" }), _jsx("div", { className: "flex flex-col gap-2.5", children: pinned.map((c) => row(c, desktop)) })] })), recent.length > 0 && (_jsxs(_Fragment, { children: [_jsx("p", { className: "mb-2.5 mt-6 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Recent" }), _jsx("div", { className: "flex flex-col gap-2.5", children: recent.map((c) => row(c, desktop)) })] }))] }))] })] }));
    /* ----- thread pane (mobile full screen + desktop chat) ----- */
    const renderThread = (desktop) => {
        if (!activeConv)
            return null;
        const conv = activeConv;
        const colWidth = desktop ? (panelCollapsed ? 780 : 720) : undefined;
        const q = threadSearch.trim().toLowerCase();
        const msgs = (messages[conv.id] || []).filter((msg) => !q || (msg.text || "").toLowerCase().includes(q) || (msg.title || "").toLowerCase().includes(q) || msg.sender.toLowerCase().includes(q));
        const pinnedInfo = PINNED_INFO[conv.id];
        return (_jsxs("section", { className: "relative flex h-full min-w-0 flex-1 flex-col bg-[var(--canvas)]", "aria-label": `Conversation with ${conv.name}`, children: [_jsxs("header", { className: "relative flex items-center gap-2 border-b border-white/[0.06] px-3 pb-3 pt-2", children: [!desktop && (_jsx("button", { type: "button", "aria-label": "Back to messages", onClick: () => setOpenId(null), className: "press flex h-10 w-10 shrink-0 items-center justify-center rounded-full", children: _jsx(ChevronLeft, { size: 26 }) })), _jsx("span", { className: desktop ? "pl-2" : "", children: _jsx(OctAvatar, { id: conv.id, name: conv.name, size: 44, badge: !!conv.online }) }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "truncate text-[16.5px] font-bold leading-tight", children: conv.name }), conv.type === "group" ? (_jsxs("p", { className: "flex items-center gap-1.5 text-[12.5px] text-[var(--silver)]", children: [_jsx(Users, { size: 15, className: "shrink-0", "aria-hidden": "true" }), _jsx(WebBadge, { size: 15 }), _jsxs("span", { className: "truncate", children: [onlineCount(conv), " online"] })] })) : conv.online ? (_jsxs("p", { className: "flex items-center gap-1.5 text-[12.5px] text-[var(--silver)]", children: [_jsx(WebBadge, { size: 14 }), " Online"] })) : (_jsx("p", { className: "text-[12.5px] text-[var(--silver)]", children: "Offline" }))] }), desktop && (_jsx("button", { type: "button", "aria-label": "Search in conversation", "aria-expanded": threadSearchOpen, onClick: () => { setThreadSearchOpen((v) => !v); setThreadSearch(""); }, className: "press flex h-10 w-10 shrink-0 items-center justify-center rounded-full", children: _jsx(Search, { size: 20 }) })), _jsx("button", { type: "button", "aria-label": "Conversation options", "data-menu-anchor": true, "aria-haspopup": "menu", "aria-expanded": anchored?.kind === "chat", onClick: (e) => openAnchored(e, "chat"), className: "press flex h-10 w-10 shrink-0 items-center justify-center rounded-full", children: _jsx(MoreHorizontal, { size: 22 }) })] }), threadSearchOpen && (_jsx("div", { className: "fade-up border-b border-white/[0.06] px-4 py-2.5", children: _jsxs("div", { className: "chat-col relative mx-auto w-full", style: { maxWidth: colWidth }, children: [_jsx(Search, { size: 16, className: "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--silver)]" }), _jsx("input", { value: threadSearch, onChange: (e) => setThreadSearch(e.target.value), placeholder: `Search in ${conv.name}`, "aria-label": `Search in ${conv.name}`, className: "w-full rounded-full bg-[var(--surface)] py-2.5 pl-10 pr-10 text-[14px] placeholder:text-[var(--silver-dim)]" }), _jsx("button", { type: "button", "aria-label": "Close conversation search", onClick: () => { setThreadSearchOpen(false); setThreadSearch(""); }, className: "press absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--surface-3)]", children: _jsx(X, { size: 14 }) })] }) })), conv.type === "group" && pinnedInfo && (_jsx("div", { className: "px-4 pt-3", children: _jsx("div", { className: "chat-col mx-auto w-full", style: { maxWidth: colWidth }, children: pinnedMin ? (_jsxs("button", { type: "button", onClick: () => setPinnedMin(false), "aria-expanded": false, "aria-label": "Expand pinned signal", className: "press flex items-center gap-2 rounded-full border border-[#3d3d43] bg-[#101012] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--silver)]", children: [_jsx(Pin, { size: 13, className: "rotate-45" }), " Pinned signal", _jsx(ChevronsUp, { size: 14, className: "rotate-180" })] })) : (_jsxs("div", { className: "fade-up flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#101012] px-4 py-2.5", children: [_jsx(Pin, { size: 15, className: "shrink-0 rotate-45 text-[var(--silver)]" }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--silver-dim)]", children: pinnedInfo.label }), _jsx("span", { className: "block truncate text-[13.5px] font-semibold", children: pinnedInfo.title })] }), _jsx("span", { className: "hidden shrink-0 text-[12px] text-[var(--silver)] xl:block", children: pinnedInfo.detail }), conv.id === "tech" && _jsx(PassRateBadge, {}), _jsx("button", { type: "button", onClick: () => setPinnedMin(true), "aria-expanded": true, "aria-label": "Minimize pinned signal", className: "press flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)]", children: _jsx(Minus, { size: 15 }) })] })) }) })), pinnedMsgs[conv.id] && (_jsx("div", { className: "px-4 pt-2.5", children: _jsxs("div", { className: "chat-col fade-up mx-auto flex w-full items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#101012] px-4 py-2", style: { maxWidth: colWidth }, children: [_jsx(Pin, { size: 14, className: "shrink-0 rotate-45 text-[var(--silver)]" }), _jsxs("span", { className: "min-w-0 flex-1 truncate text-[13px]", children: [_jsxs("span", { className: "font-bold", children: [pinnedMsgs[conv.id].sender, ": "] }), _jsx("span", { className: "text-[var(--silver)]", children: pinnedMsgs[conv.id].text })] }), _jsx("button", { type: "button", "aria-label": "Unpin message", onClick: () => { setPinnedMsgs((p) => ({ ...p, [conv.id]: null })); showToast("Message unpinned"); }, className: "press flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)]", children: _jsx(X, { size: 14 }) })] }) })), _jsx("div", { ref: streamRef, className: "flex-1 overflow-y-auto px-4 py-4", children: _jsxs("div", { className: "chat-col panel-fade mx-auto flex w-full flex-col gap-4", style: { maxWidth: colWidth }, children: [msgs.map(renderMsg), q && msgs.length === 0 && (_jsxs("p", { className: "py-10 text-center text-[14px] text-[var(--silver)]", children: ["No messages match \u201C", threadSearch, "\u201D."] })), typingIn === conv.id && (_jsxs("div", { className: "msg-in flex items-end gap-2", "aria-label": `${conv.name} is typing`, children: [_jsx(OctAvatar, { id: conv.id, name: conv.name, size: 34 }), _jsxs("div", { className: "flex gap-1 rounded-[20px] rounded-bl-md bg-[var(--surface)] px-4 py-3.5", children: [_jsx("span", { className: "typing-dot h-2 w-2 rounded-full bg-[var(--silver)]" }), _jsx("span", { className: "typing-dot h-2 w-2 rounded-full bg-[var(--silver)]" }), _jsx("span", { className: "typing-dot h-2 w-2 rounded-full bg-[var(--silver)]" })] })] }))] }, conv.id) }), _jsxs("div", { className: "px-3 pb-5 pt-2", children: [replyTo && (_jsxs("div", { className: "chat-col fade-up mx-auto mb-2 flex w-full items-center gap-2.5 rounded-2xl border-l-2 border-white bg-[#101012] py-2 pl-4 pr-2", style: { maxWidth: colWidth }, children: [_jsx(Reply, { size: 15, className: "shrink-0 text-[var(--silver)]" }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { className: "block text-[11px] font-bold text-[var(--silver)]", children: ["Replying to ", replyTo.sender] }), _jsx("span", { className: "block truncate text-[13px] text-[var(--silver)]", children: replyTo.text })] }), _jsx("button", { type: "button", "aria-label": "Cancel reply", onClick: () => setReplyTo(null), className: "press flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)]", children: _jsx(X, { size: 14 }) })] })), _jsxs("div", { className: "chat-col mx-auto flex w-full items-end gap-2", style: { maxWidth: colWidth }, children: [_jsxs("button", { type: "button", "aria-label": "Add attachment", onClick: () => { setAttach(true); setEmojiRow(false); }, className: "spin-hover press relative flex h-11 w-11 shrink-0 items-center justify-center", children: [_jsx("span", { className: "oct absolute inset-0 bg-[#3c3c41]" }), _jsx("span", { className: "oct absolute inset-[1.2px] bg-[#171719]" }), _jsx(Plus, { size: 21, className: "spin-icon relative" })] }), _jsxs("div", { className: "relative flex-1", children: [_jsx("input", { ref: composerRef, value: draft, onChange: (e) => setDraft(e.target.value), onKeyDown: (e) => { if (e.key === "Enter")
                                                sendText(); }, placeholder: "Message", "aria-label": "Message", className: `w-full rounded-full border border-[#3d3d43] bg-[#101012] py-3 pl-4 text-[15px] placeholder:text-[var(--silver-dim)] ${conv.type === "group" ? "pr-12" : "pr-4"}` }), conv.type === "group" && (_jsx("button", { type: "button", "aria-label": "Create Suggy", onClick: openSuggy, className: "spin-hover press absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full", children: _jsx("span", { className: "spin-icon flex", children: _jsx(SuggyIcon, { size: 30 }) }) }))] }), _jsxs("button", { type: "button", "aria-label": "Send message", onClick: sendText, className: "send-btn press relative flex h-11 w-11 shrink-0 items-center justify-center text-black", children: [_jsx("span", { className: "oct absolute inset-0 bg-white" }), _jsx("span", { className: "send-trail absolute left-[7px] top-[15px] h-[2px] w-[9px] rotate-[38deg] rounded bg-black/50" }), _jsx("span", { className: "send-trail absolute left-[6px] top-[21px] h-[2px] w-[11px] rotate-[38deg] rounded bg-black/35" }), _jsx("span", { className: "send-trail absolute left-[9px] top-[26px] h-[2px] w-[8px] rotate-[38deg] rounded bg-black/25" }), _jsx(Send, { size: 19, className: "send-plane relative -ml-0.5", fill: "currentColor" })] })] })] })] }));
    };
    /* ----- desktop nav rail ----- */
    const renderNavRail = () => {
        const items = [
            { label: "Home", icon: _jsx(Home, { size: 19 }) },
            { label: "Find'em", icon: _jsx(Search, { size: 19 }) },
            { label: "Ebooku", icon: _jsx(BookOpen, { size: 19 }) },
            { label: "Suggy", icon: _jsx(SuggyIcon, { size: 38 }), suggy: true },
            { label: "Messages", icon: _jsx(MessageSquare, { size: 19 }), active: true },
            { label: "Groups", icon: _jsx(Users, { size: 19 }) },
            { label: "Inbox", icon: _jsx(Inbox, { size: 19 }), dot: true, action: () => setInboxOpen(true) },
            { label: "Apps", icon: _jsx(AppsGlyph, { size: 19 }), action: () => setAppsOpen(true) },
            { label: "Earnings", icon: _jsx(Wallet, { size: 19 }), action: () => setEarningsOpen(true) },
        ];
        const expanded = sidebarExpanded;
        const overlay = expanded && viewportW < 1280;
        const sideLabel = (text, idx, cls = "") => (_jsx("span", { "aria-hidden": "true", className: `sidebar-label text-[14.5px] font-semibold ${cls}`, style: {
                maxWidth: expanded ? 150 : 0,
                marginLeft: expanded ? 12 : 0,
                opacity: expanded ? 1 : 0,
                transform: expanded ? "translateX(0)" : "translateX(-8px)",
                transitionDelay: expanded ? `${70 + idx * 35}ms` : "0ms",
            }, children: text }));
        const tooltip = (text) => (_jsx("span", { "aria-hidden": "true", className: "pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-full border border-[#4c4c52] bg-[#1e1e21] px-3 py-1 text-[11.5px] font-semibold text-white shadow-xl group-hover:block", children: text }));
        const navRow = (label, icon, idx, opts) => (_jsxs("button", { type: "button", "aria-label": label, "aria-current": opts.active ? "page" : undefined, "aria-expanded": opts.ariaExpanded, onClick: opts.onClick, className: `nav-btn press group relative flex h-[44px] w-full shrink-0 items-center rounded-full pl-[9px] text-left ${expanded && opts.active ? "bg-white" : expanded ? "hover:bg-[var(--surface)]" : ""}`, style: { paddingRight: expanded ? 12 : 0, transition: "background .25s ease, padding-right .32s cubic-bezier(.25,1,.35,1)" }, children: [_jsxs("span", { className: "relative flex h-[38px] w-[38px] shrink-0 items-center justify-center", children: [!opts.suggy && (_jsxs(_Fragment, { children: [_jsx("span", { className: `nav-frame oct absolute inset-0 ${opts.active ? "bg-white" : "bg-[#3c3c41]"}`, "aria-hidden": "true" }), _jsx("span", { className: `nav-frame oct absolute inset-[1.2px] ${opts.active ? "bg-white" : "bg-[#121214]"}`, "aria-hidden": "true" })] })), _jsx("span", { className: `relative ${opts.active ? "text-black" : "text-[#e6e6ea]"}`, children: icon }), opts.active && unreadTotal > 0 && (_jsx("span", { "aria-hidden": "true", className: "absolute -right-1.5 -top-1.5 z-10 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-black text-black ring-2 ring-black", style: { opacity: expanded ? 0 : 1, transition: "opacity .18s ease" }, children: unreadTotal })), opts.dot && (_jsx("span", { "aria-hidden": "true", className: "absolute -right-0.5 -top-0.5 z-10 h-2.5 w-2.5 rounded-full bg-white ring-2 ring-black", style: { opacity: expanded ? 0 : 1, transition: "opacity .18s ease" } }))] }), sideLabel(label, idx, opts.active && expanded ? "text-black" : "text-[var(--silver)]"), opts.dot && (_jsx("span", { "aria-hidden": "true", className: "h-2.5 shrink-0 rounded-full bg-white", style: {
                        width: expanded ? 10 : 0, marginLeft: expanded ? 8 : 0, opacity: expanded ? 1 : 0,
                        transition: "width .25s ease, margin-left .25s ease, opacity .2s ease",
                        transitionDelay: expanded ? "260ms" : "0ms",
                    } })), opts.active && unreadTotal > 0 && (_jsx("span", { "aria-hidden": "true", className: "flex h-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black text-[11px] font-bold text-white", style: {
                        marginLeft: "auto", maxWidth: expanded ? 36 : 0,
                        paddingLeft: expanded ? 6 : 0, paddingRight: expanded ? 6 : 0,
                        opacity: expanded ? 1 : 0,
                        transition: "max-width .25s ease, padding .25s ease, opacity .2s ease",
                        transitionDelay: expanded ? "240ms" : "0ms",
                    }, children: unreadTotal })), !expanded && tooltip(label)] }, label));
        return (_jsx("div", { className: "sidebar-anim relative z-40 h-full shrink-0", style: { width: expanded && !overlay ? 232 : 76 }, children: _jsxs("nav", { className: "sidebar-anim absolute inset-y-0 left-0 flex flex-col bg-black py-3", "aria-label": "De'System", style: {
                    width: expanded ? 232 : 76,
                    boxShadow: overlay ? "24px 0 48px rgba(0,0,0,.65)" : "none",
                    borderRight: "1px solid rgba(255,255,255,.06)",
                }, children: [_jsxs("button", { type: "button", onClick: () => setSidebarExpanded((v) => !v), "aria-label": expanded ? "Collapse sidebar" : "Expand sidebar", "aria-expanded": expanded, className: "logo-btn group relative flex shrink-0 cursor-pointer items-center rounded-2xl text-left", style: {
                            paddingLeft: expanded ? 16 : 12, paddingRight: expanded ? 12 : 0,
                            transition: "padding-left .32s cubic-bezier(.25,1,.35,1), padding-right .32s cubic-bezier(.25,1,.35,1)",
                        }, children: [_jsx(AppLogo, { size: expanded ? 44 : 52 }), _jsx("span", { "aria-hidden": "true", className: "sidebar-label text-[19px] font-black tracking-tight", style: {
                                    maxWidth: expanded ? 140 : 0, marginLeft: expanded ? 12 : 0,
                                    opacity: expanded ? 1 : 0,
                                    transform: expanded ? "translateX(0)" : "translateX(-8px)",
                                    transitionDelay: expanded ? "60ms" : "0ms",
                                }, children: "De'System" }), tooltip(expanded ? "Collapse sidebar" : "Expand sidebar")] }), _jsx("div", { className: "mt-5 flex flex-col gap-0.5 px-[10px]", children: items.map((item, idx) => navRow(item.label, item.icon, idx, {
                            active: !!item.active, suggy: !!item.suggy, dot: !!item.dot,
                            onClick: () => { if (item.active)
                                return; if (item.action)
                                item.action();
                            else
                                prototypeToast(item.label); },
                        })) }), _jsxs("div", { className: "relative mt-auto px-[10px]", children: [navRow("Settings", _jsx(Settings, { size: 19 }), 9, {
                                ariaExpanded: settingsMenu,
                                onClick: () => setSettingsMenu((v) => !v),
                            }), settingsMenu && (_jsxs("div", { className: "fade-up absolute bottom-[104px] z-50 w-52 rounded-3xl border border-[#3d3d43] bg-[#161618] p-2 shadow-2xl", role: "menu", "aria-label": "Settings menu", style: { left: expanded ? 10 : 68, transition: "left .32s cubic-bezier(.25,1,.35,1)" }, children: [_jsx("p", { className: "px-3 pb-1 pt-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--silver-dim)]", children: "Captain Levi" }), _jsxs("button", { type: "button", role: "menuitem", onClick: () => { setSettingsMenu(false); prototypeToast("Settings"); }, className: "press flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-[14.5px] font-semibold hover:bg-[var(--surface)]", children: [_jsx(Settings, { size: 17 }), " Settings"] }), _jsxs("button", { type: "button", role: "menuitem", onClick: resetDemo, className: "press flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-[14.5px] font-semibold hover:bg-[var(--surface)]", children: [_jsx(SpiderWeb, { size: 17, stroke: "#fff" }), " Reset demo"] })] })), _jsxs("button", { type: "button", "aria-label": "Your profile, Captain Levi", onClick: () => showToast("Captain Levi · @captainlevi"), className: "press group relative mt-1 flex h-[52px] w-full items-center rounded-full pl-[7px] text-left", children: [_jsx(OctAvatar, { id: "me", name: "Captain Levi", size: 42 }), _jsxs("span", { "aria-hidden": "true", className: "sidebar-label flex flex-col", style: {
                                            maxWidth: expanded ? 150 : 0, marginLeft: expanded ? 12 : 0,
                                            opacity: expanded ? 1 : 0,
                                            transform: expanded ? "translateX(0)" : "translateX(-8px)",
                                            transitionDelay: expanded ? "380ms" : "0ms",
                                        }, children: [_jsx("span", { className: "whitespace-nowrap text-[14.5px] font-bold leading-tight", children: "Captain Levi" }), _jsx("span", { className: "whitespace-nowrap text-[12px] leading-tight text-[var(--silver)]", children: "@captainlevi" })] }), !expanded && tooltip("Captain Levi")] })] })] }) }));
    };
    /* ----- right context panel ----- */
    const renderRightPanel = () => {
        if (!activeConv)
            return null;
        const conv = activeConv;
        const panelPerson = PEOPLE.find((p) => p.id === panelPersonId) || null;
        const person = panelPerson || PEOPLE.find((p) => p.convId === conv.id) || null;
        const pinnedInfo = PINNED_INFO[conv.id];
        const shared = SHARED_INFO[person?.convId || conv.id];
        const memberRow = (p) => (_jsxs("div", { className: "group/member relative flex items-center rounded-2xl hover:bg-[var(--surface)]", children: [_jsxs("button", { type: "button", onClick: () => viewProfile(p), "aria-label": `View ${p.name}'s profile`, className: "press flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 text-left", children: [_jsx(OctAvatar, { id: p.id, name: p.name, size: 40, badge: p.online }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[14.5px] font-bold", children: p.name }), _jsx("span", { className: "block truncate text-[12px] text-[var(--silver)]", children: p.handle })] })] }), _jsx("button", { type: "button", "data-menu-anchor": true, "aria-haspopup": "menu", "aria-expanded": anchored?.kind === "profile" && anchored.personId === p.id, "aria-label": `Actions for ${p.name}`, onClick: (e) => openAnchored(e, "profile", p.id), className: "member-dots press mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--silver)] hover:bg-[var(--surface-3)] hover:text-white", children: _jsx(MoreHorizontal, { size: 18 }) })] }, p.id));
        return (_jsxs("aside", { className: "relative flex h-full w-[300px] flex-col overflow-hidden border-l border-white/[0.08] bg-[#0a0a0b]", "aria-label": conv.type === "group" ? "Group web" : "Profile web", children: [_jsx(Honeycomb, { className: "pointer-events-none absolute -top-8 right-0 opacity-80" }), _jsxs("header", { className: "relative flex items-center gap-1 pb-2 pl-5 pr-[68px] pt-5", children: [panelPerson && conv.type === "group" && (_jsx("button", { type: "button", "aria-label": "Back to Group web", onClick: () => setPanelPersonId(null), className: "press -ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", children: _jsx(ChevronLeft, { size: 20 }) })), _jsx("h2", { className: "min-w-0 flex-1 truncate text-[17px] font-black", children: conv.type === "group" && !panelPerson ? "Group web" : "Profile web" }), person && (conv.type === "direct" || panelPerson) && (_jsx("button", { type: "button", "data-menu-anchor": true, "aria-haspopup": "menu", "aria-expanded": anchored?.kind === "profile" && anchored.personId === person.id, "aria-label": `Actions for ${person.name}`, onClick: (e) => openAnchored(e, "profile", person.id), className: "press flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--silver)] hover:bg-[var(--surface)] hover:text-white", children: _jsx(MoreHorizontal, { size: 20 }) }))] }), _jsx("div", { className: "panel-fade relative flex-1 overflow-y-auto px-5 pb-8", children: conv.type === "group" && !panelPerson ? (_jsxs(_Fragment, { children: [pinnedInfo && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "mb-2 mt-1 flex items-center justify-between", children: [_jsx("p", { className: "text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Pinned signal" }), _jsx("button", { type: "button", onClick: () => setPanelPinnedMin((v) => !v), "aria-expanded": !panelPinnedMin, "aria-label": panelPinnedMin ? "Expand pinned signal" : "Minimize pinned signal", className: "press flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface)]", children: panelPinnedMin
                                                    ? _jsx(ChevronsUp, { size: 14, className: "rotate-180" })
                                                    : _jsx(Minus, { size: 15 }) })] }), !panelPinnedMin && (_jsxs("div", { className: "fade-up rounded-2xl bg-[var(--surface)] px-4 py-3", children: [_jsxs("p", { className: "suggy-hover flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--silver)]", children: [_jsx(SuggyIcon, { size: 24 }), " Suggy"] }), _jsx("p", { className: "mt-1 text-[14.5px] font-bold leading-snug", children: pinnedInfo.title }), _jsx("p", { className: "mt-0.5 text-[12.5px] text-[var(--silver)]", children: pinnedInfo.detail }), _jsxs("div", { className: "mt-2.5 flex flex-wrap items-center gap-2", children: [_jsxs("span", { className: "flex items-center gap-1 text-[13px] font-bold", children: [_jsx(ChevronsUp, { size: 15, strokeWidth: 2.8 }), " 24"] }), _jsxs("span", { className: "flex items-center gap-1 text-[13px] font-bold text-[var(--silver)]", children: [_jsx(ChevronsUp, { size: 15, strokeWidth: 2.8, className: "rotate-180" }), " 3"] }), _jsx(PassRateBadge, {})] })] }))] })), _jsxs("p", { className: "mb-2 mt-7 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: [_jsx(Users, { size: 15, className: "shrink-0", "aria-hidden": "true" }), _jsx(WebBadge, { size: 15 }), _jsxs("span", { children: ["Online members \u00B7 ", onlineCount(conv)] })] }), _jsx("div", { className: "flex flex-col gap-1", children: PEOPLE.filter((p) => p.online).map(memberRow) }), _jsx("p", { className: "mb-2 mt-7 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Members" }), _jsx("div", { className: "flex flex-col gap-1", children: PEOPLE.map(memberRow) }), _jsx("p", { className: "mb-2 mt-7 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Shared media" }), _jsx("div", { className: "grid grid-cols-3 gap-1.5", children: EXTRA_MEDIA.map((src, i) => (_jsx("img", { src: src, alt: `Shared media ${i + 1}`, className: "aspect-square w-full rounded-2xl object-cover" }, i))) })] })) : person ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex flex-col items-center pt-2 text-center", children: [_jsx(OctAvatar, { id: person.id, name: person.name, size: 104, badge: person.online }), _jsx("p", { className: "mt-3 text-[21px] font-black leading-tight", children: person.name }), _jsx("p", { className: "text-[13.5px] text-[var(--silver)]", children: person.handle }), person.online ? (_jsxs("p", { className: "mt-2 flex items-center gap-1.5 text-[13px] text-[var(--silver)]", children: [_jsx(WebBadge, { size: 15 }), " Online"] })) : (_jsx("p", { className: "mt-2 text-[13px] text-[var(--silver)]", children: conv.type === "direct" && !panelPerson ? `Last active ${conv.time}` : "Offline" })), _jsxs("div", { className: "mt-4 flex w-full gap-2.5", children: [_jsx("button", { type: "button", "aria-pressed": !!networkedPeople[person.id], onClick: () => {
                                                    const next = !networkedPeople[person.id];
                                                    setNetworkedPeople((s) => ({ ...s, [person.id]: next }));
                                                    showToast(next ? `Networked with ${person.name}` : `Removed ${person.name} from your web`);
                                                }, className: `${networkedPeople[person.id] ? "swirl-edge" : "border border-[#4c4c52]"} press flex-1 rounded-full py-2.5 text-[14px] font-bold`, children: networkedPeople[person.id] ? "Networked" : "Network" }), _jsx("button", { type: "button", onClick: () => {
                                                    if (person.convId === conv.id)
                                                        composerRef.current?.focus();
                                                    else
                                                        openThread(person.convId);
                                                }, className: "press flex-1 rounded-full bg-white py-2.5 text-[14px] font-bold text-black", children: "Message" })] })] }), _jsxs("div", { className: "mt-6 flex justify-center gap-10 text-center", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[20px] font-black", children: person.signals }), _jsx("p", { className: "text-[12px] text-[var(--silver)]", children: "signals passed" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-[20px] font-black", children: person.books }), _jsx("p", { className: "text-[12px] text-[var(--silver)]", children: "books shelved" })] })] }), shared && (_jsxs(_Fragment, { children: [_jsx("p", { className: "mb-2 mt-7 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Shared in this web" }), _jsxs("div", { className: "rounded-2xl bg-[var(--surface)] px-4 py-3", children: [_jsxs("p", { className: "flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--silver)]", children: [shared.label === "Ebooku" ? _jsx(BookOpen, { size: 14 }) : shared.label === "Suggy" ? _jsx(ChevronsUp, { size: 14 }) : shared.label === "File" ? _jsx(FileText, { size: 14 }) : _jsx(SpiderWeb, { size: 14, stroke: "#a7a7ad" }), shared.label] }), _jsx("p", { className: "mt-1 text-[14.5px] font-bold leading-snug", children: shared.title }), _jsx("p", { className: "mt-0.5 text-[12.5px] text-[var(--silver)]", children: shared.detail }), shared.label === "Suggy" && _jsx("div", { className: "mt-2.5", children: _jsx(PassRateBadge, {}) }), shared.label === "Ebooku" && (_jsx("button", { type: "button", "aria-pressed": !!savedBooks[`shared-${person.convId}`], onClick: () => setSavedBooks((s) => ({ ...s, [`shared-${person.convId}`]: !s[`shared-${person.convId}`] })), className: `press mt-3 rounded-full px-4 py-1.5 text-[12.5px] font-bold ${savedBooks[`shared-${person.convId}`] ? "bg-[var(--surface-3)] text-white" : "bg-white text-black"}`, children: savedBooks[`shared-${person.convId}`] ? "Saved to Shelf ✓" : "Save to Shelf" }))] })] }))] })) : null }, `${conv.id}-${panelPersonId || ""}`)] }));
    };
    /* ----- anchored dropdown menus (chat + profile), no backdrop, no blur ----- */
    const renderAnchoredMenu = () => {
        if (!anchored)
            return null;
        const conv = convs.find((c) => c.id === anchored.convId) || activeConv;
        if (!conv)
            return null;
        const person = anchored.kind === "profile"
            ? PEOPLE.find((p) => p.id === anchored.personId) || null
            : PEOPLE.find((p) => p.convId === conv.id) || null;
        if (anchored.kind === "profile" && !person)
            return null;
        const targetMsg = anchored.kind === "msg"
            ? (messages[conv.id] || []).find((x) => x.id === anchored.msgId) || null
            : null;
        if (anchored.kind === "msg" && !targetMsg)
            return null;
        const width = anchored.kind === "profile" ? 262 : anchored.kind === "msg" ? 296 : 240;
        const estH = anchored.confirm ? 200
            : anchored.forward ? 380
                : anchored.kind === "profile" ? 478
                    : anchored.kind === "card" ? 452
                        : anchored.kind === "msg" ? (anchored.emojiPicker ? 560 : 470)
                            : conv.type === "group" ? 438 : 388;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const rawLeft = anchored.align === "left" ? anchored.rect.left : anchored.rect.right - width;
        const left = Math.max(8, Math.min(rawLeft, vw - width - 8));
        const flipUp = anchored.rect.bottom + 6 + estH > vh - 8 && anchored.rect.top - 6 - 160 > 8;
        const close = () => setAnchored(null);
        const toConfirm = (confirm) => setAnchored((a) => (a ? { ...a, confirm } : a));
        const item = (label, icon, onClick, opts = {}) => (_jsxs("button", { type: "button", role: "menuitem", onClick: onClick, className: `press flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[14.5px] font-medium hover:bg-white/[0.07] ${opts.red ? "text-[#ff5c5c]" : "text-white"}`, children: [!opts.iconRight && _jsx("span", { className: `shrink-0 ${opts.red ? "text-[#ff5c5c]" : "text-[var(--silver)]"}`, children: icon }), _jsx("span", { className: "min-w-0 flex-1 truncate", children: label }), opts.state && _jsx("span", { className: "shrink-0 text-[11.5px] font-semibold text-[var(--silver)]", children: opts.state }), opts.toggleOn !== undefined && (_jsx("span", { "aria-hidden": "true", className: `relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors ${opts.toggleOn ? "bg-white" : "bg-[#3d3d43]"}`, children: _jsx("span", { className: `absolute top-[3px] h-4 w-4 rounded-full transition-all ${opts.toggleOn ? "left-[19px] bg-black" : "left-[3px] bg-[#a7a7ad]"}` }) })), opts.iconRight && _jsx("span", { className: `shrink-0 ${opts.red ? "text-[#ff5c5c]" : "text-[var(--silver)]"}`, children: icon })] }, label));
        const sep = _jsx("div", { className: "mx-3 my-1.5 border-t border-white/[0.09]", "aria-hidden": "true" });
        let body;
        if (anchored.confirm) {
            const c = anchored.confirm;
            const name = anchored.kind === "profile" ? person.name
                : anchored.kind === "msg" && targetMsg ? targetMsg.sender : conv.name;
            const removeCard = (toastMsg) => {
                patchConv(conv.id, { archived: true, unread: 0 });
                showToast(toastMsg);
                if (isDesktop) {
                    if (desktopId === conv.id) {
                        const next = convs.find((x) => x.id !== conv.id && !x.archived);
                        if (next)
                            setDesktopId(next.id);
                    }
                }
                else if (openId === conv.id)
                    setOpenId(null);
            };
            const cfg = {
                clear: {
                    title: "Clear chat?", text: `Messages in ${name} will be cleared from this web.`, action: "Clear chat",
                    run: () => {
                        setMessages((ms) => ({ ...ms, [conv.id]: [] }));
                        patchConv(conv.id, { preview: "Chat cleared", previewKind: undefined, unread: 0 });
                        showToast(`Cleared chat with ${name}`);
                    },
                },
                leave: {
                    title: "Leave group?", text: `You will leave ${name} and stop receiving its signals.`, action: "Leave group",
                    run: () => removeCard(`Left ${name}`),
                },
                block: {
                    title: `Block ${name}?`, text: `${name} will no longer be able to message you in this web.`, action: "Block",
                    run: () => { if (anchored.kind === "card")
                        removeCard(`Blocked ${name}`);
                    else
                        showToast(`Blocked ${name}`); },
                },
                delete: {
                    title: "Delete chat?", text: `The conversation with ${name} will be removed from this web.`, action: "Delete chat",
                    run: () => removeCard(`Deleted chat with ${name}`),
                },
                report: {
                    title: `Report ${name}?`, text: `This ${anchored.kind === "profile" ? "profile" : anchored.kind === "msg" ? "message" : "chat"} will be sent for review.`, action: "Report",
                    run: () => showToast(`Reported ${name}`),
                },
            };
            const conf = cfg[c];
            body = (_jsxs("div", { className: "px-2 py-1", children: [_jsx("p", { className: "px-2 pt-1.5 text-[15px] font-bold [overflow-wrap:anywhere]", children: conf.title }), _jsx("p", { className: "px-2 pb-2 pt-1 text-[13px] leading-snug text-[var(--silver)]", children: conf.text }), _jsx("button", { type: "button", role: "menuitem", onClick: () => { close(); conf.run(); }, className: "press w-full rounded-[12px] px-3 py-2.5 text-left text-[14.5px] font-semibold text-[#ff5c5c] hover:bg-white/[0.07]", children: conf.action }), _jsx("button", { type: "button", role: "menuitem", onClick: close, className: "press w-full rounded-[12px] px-3 py-2.5 text-left text-[14.5px] font-medium hover:bg-white/[0.07]", children: "Cancel" })] }));
        }
        else if (anchored.kind === "card") {
            body = (_jsxs("div", { className: "px-1.5 py-1.5", children: [item("Open chat", _jsx(MessageSquare, { size: 17 }), () => openThread(conv.id)), conv.type === "group"
                        ? item("View members", _jsx(Users, { size: 17 }), () => {
                            close();
                            if (isDesktop) {
                                openThread(conv.id);
                                setPanelPersonId(null);
                                setPanelCollapsed(false);
                            }
                            else {
                                openThread(conv.id);
                                setGroupInfo(true);
                            }
                        })
                        : item("View profile", _jsx(User, { size: 17 }), () => { if (person)
                            viewProfile(person); }), item(conv.pinned ? "Unpin conversation" : "Pin conversation", _jsx(Pin, { size: 17, className: "rotate-45" }), () => {
                        patchConv(conv.id, { pinned: !conv.pinned });
                        close();
                        showToast(conv.pinned ? `Unpinned ${conv.name}` : `Pinned ${conv.name}`);
                    }, { state: conv.pinned ? "Pinned" : undefined }), item(conv.muted ? "Unmute" : "Mute notifications", conv.muted ? _jsx(Bell, { size: 17 }) : _jsx(BellOff, { size: 17 }), () => {
                        patchConv(conv.id, { muted: !conv.muted });
                        close();
                        showToast(conv.muted ? `Unmuted ${conv.name}` : `Muted ${conv.name}`);
                    }, { toggleOn: !!conv.muted }), conv.unread > 0
                        ? item("Mark as read", _jsx(MailOpen, { size: 17 }), () => {
                            patchConv(conv.id, { unread: 0 });
                            close();
                            showToast(`Marked ${conv.name} as read`);
                        })
                        : item("Mark as unread", _jsx(Mail, { size: 17 }), () => {
                            patchConv(conv.id, { unread: 1 });
                            close();
                            showToast(`Marked ${conv.name} as unread`);
                        }), item("Archive chat", _jsx(Archive, { size: 17 }), () => {
                        patchConv(conv.id, { archived: true });
                        close();
                        showToast(`Archived ${conv.name}`, conv.id);
                    }), sep, conv.type === "group"
                        ? item("Leave group", _jsx(LogOut, { size: 17 }), () => toConfirm("leave"), { red: true })
                        : item("Block", _jsx(Ban, { size: 17 }), () => toConfirm("block"), { red: true }), item("Delete chat", _jsx(Trash2, { size: 17 }), () => toConfirm("delete"), { red: true })] }));
        }
        else if (anchored.kind === "msg" && targetMsg) {
            const msg = targetMsg;
            const mineMsg = msg.from === "me";
            const plain = msgPlainText(msg);
            const myReaction = reactions[msg.id]?.mine;
            const reactChip = (emoji) => (_jsxs("button", { type: "button", "aria-label": `React with ${emoji}`, "aria-pressed": myReaction === emoji, onClick: () => reactTo(msg.id, emoji), className: "react-chip press relative flex h-10 w-10 shrink-0 items-center justify-center", children: [_jsx("span", { "aria-hidden": "true", className: `react-frame oct absolute inset-0 ${myReaction === emoji ? "bg-white" : "bg-[#55555c]"}` }), _jsx("span", { "aria-hidden": "true", className: `oct absolute inset-[1.4px] ${myReaction === emoji ? "bg-white" : "bg-[#141416]"}` }), _jsx("span", { className: "react-emoji relative text-[18px] leading-none", children: emoji })] }, emoji));
            if (anchored.forward) {
                body = (_jsxs("div", { className: "px-1.5 py-1.5", children: [_jsx("p", { className: "px-2.5 pb-1.5 pt-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--silver-dim)]", children: "Forward to" }), convs.filter((c) => !c.archived && c.id !== conv.id)
                            .sort((a, b) => a.order - b.order).slice(0, 6).map((c) => (_jsxs("button", { type: "button", role: "menuitem", onClick: () => {
                                const fwd = { ...msg, id: `m${mid++}`, from: "me", sender: "You", time: "Now", quote: undefined, unsent: false, edited: false, ownSuggy: msg.kind === "suggy" ? true : msg.ownSuggy };
                                setMessages((ms) => ({ ...ms, [c.id]: [...(ms[c.id] || []), fwd] }));
                                patchConv(c.id, { preview: `You: ${plain}`, previewKind: "check", time: "Now", order: orderSeq.current-- });
                                close();
                                showToast(`Forwarded to ${c.name}`);
                            }, className: "press flex w-full items-center gap-3 rounded-[12px] px-2.5 py-2 text-left hover:bg-white/[0.07]", children: [_jsx(OctAvatar, { id: c.id, name: c.name, size: 38, badge: !!c.online }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[14.5px] font-semibold", children: c.name }), _jsx("span", { className: "block truncate text-[12px] text-[var(--silver)]", children: c.type === "group" ? c.members : c.handle })] }), _jsx(Forward, { size: 16, className: "shrink-0 text-[var(--silver)]" })] }, c.id)))] }));
            }
            else {
                body = (_jsxs("div", { className: "px-1.5 py-1.5", children: [_jsxs("div", { className: "flex items-center justify-between px-1 pb-1 pt-0.5", role: "group", "aria-label": "Reactions", children: [REACTIONS.map(reactChip), _jsxs("button", { type: "button", "aria-label": "More reactions", "aria-expanded": !!anchored.emojiPicker, onClick: () => setAnchored((a) => (a ? { ...a, emojiPicker: !a.emojiPicker } : a)), className: "react-chip press relative flex h-10 w-10 shrink-0 items-center justify-center text-white", children: [_jsx("span", { "aria-hidden": "true", className: "react-frame oct absolute inset-0 bg-[#55555c]" }), _jsx("span", { "aria-hidden": "true", className: "oct absolute inset-[1.4px] bg-[#141416]" }), _jsx(Plus, { size: 18, className: "react-emoji relative" })] })] }), anchored.emojiPicker && (_jsx("div", { className: "fade-up grid grid-cols-6 justify-items-center gap-1 px-1 pb-1", role: "group", "aria-label": "More reactions", children: MORE_REACTIONS.map(reactChip) })), sep, item("Reply", _jsx(Reply, { size: 17 }), () => {
                            setReplyTo({ sender: msg.sender, text: plain });
                            close();
                            window.setTimeout(() => composerRef.current?.focus(), 60);
                        }), item("Copy text", _jsx(Copy, { size: 17 }), () => {
                            const ta = document.createElement("textarea");
                            ta.value = plain;
                            ta.style.position = "fixed";
                            ta.style.opacity = "0";
                            document.body.appendChild(ta);
                            ta.select();
                            try {
                                document.execCommand("copy");
                            }
                            catch { /* clipboard unavailable */ }
                            document.body.removeChild(ta);
                            close();
                            showToast("Copied to clipboard");
                        }), item("Forward", _jsx(Forward, { size: 17 }), () => setAnchored((a) => (a ? { ...a, forward: true, emojiPicker: false } : a))), item("Pin message", _jsx(Pin, { size: 17, className: "rotate-45" }), () => {
                            setPinnedMsgs((p) => ({ ...p, [conv.id]: { msgId: msg.id, sender: msg.sender, text: plain } }));
                            close();
                            showToast("Message pinned");
                        }), item("Save to Shelf", _jsx(Bookmark, { size: 17 }), () => {
                            close();
                            showToast("Saved to Shelf");
                        }), conv.type === "group" && (_jsxs("button", { type: "button", role: "menuitem", onClick: () => {
                                close();
                                setSuggyTargetId(conv.id);
                                setSuggyBody(plain);
                                setDiscardOpen(false);
                                setSuggySheet(true);
                            }, className: "suggy-hover press flex w-full items-center gap-3 rounded-[12px] px-3 py-2 text-left text-[14.5px] font-medium text-white hover:bg-white/[0.07]", children: [_jsx("span", { className: "-my-1 shrink-0", children: _jsx(SuggyIcon, { size: 26 }) }), _jsx("span", { className: "min-w-0 flex-1 truncate", children: "Create Suggy from this" })] })), sep, mineMsg ? (_jsxs(_Fragment, { children: [(!msg.kind || msg.kind === "text") && !msg.unsent && item("Edit message", _jsx(Pencil, { size: 17 }), () => {
                                    setEditing({ msgId: msg.id, text: msg.text || "" });
                                    close();
                                }), item("Unsend", _jsx(Trash2, { size: 17 }), () => {
                                    setMessages((ms) => ({
                                        ...ms,
                                        [conv.id]: (ms[conv.id] || []).map((x) => x.id === msg.id
                                            ? { id: x.id, from: "me", sender: "You", time: x.time, kind: "text", unsent: true }
                                            : x),
                                    }));
                                    setReactions((rs) => ({ ...rs, [msg.id]: { counts: {} } }));
                                    if (pinnedMsgs[conv.id]?.msgId === msg.id)
                                        setPinnedMsgs((p) => ({ ...p, [conv.id]: null }));
                                    close();
                                    showToast("Message unsent");
                                }, { red: true })] })) : (item("Report", _jsx(Flag, { size: 17 }), () => toConfirm("report"), { red: true }))] }));
            }
        }
        else if (anchored.kind === "chat") {
            const muteItem = item("Mute notifications", conv.muted ? _jsx(Bell, { size: 17 }) : _jsx(BellOff, { size: 17 }), () => {
                patchConv(conv.id, { muted: !conv.muted });
                close();
                showToast(conv.muted ? `Unmuted ${conv.name}` : `Muted ${conv.name}`);
            }, { toggleOn: !!conv.muted });
            const pinItem = item("Pin conversation", _jsx(Pin, { size: 17, className: "rotate-45" }), () => {
                patchConv(conv.id, { pinned: !conv.pinned });
                close();
                showToast(conv.pinned ? `Unpinned ${conv.name}` : `Pinned ${conv.name}`);
            }, { state: conv.pinned ? "Pinned" : undefined });
            const searchItem = item("Search in chat", _jsx(Search, { size: 17 }), () => {
                close();
                setThreadSearchOpen(true);
            });
            const clearItem = item("Clear chat", _jsx(Eraser, { size: 17 }), () => toConfirm("clear"));
            body = conv.type === "group" ? (_jsxs("div", { className: "px-1.5 py-1.5", children: [item("View members", _jsx(Users, { size: 17 }), () => {
                        close();
                        if (isDesktop) {
                            setPanelPersonId(null);
                            setPanelCollapsed(false);
                        }
                        else
                            setGroupInfo(true);
                    }), searchItem, item("Pinned signal", _jsx(Pin, { size: 17, className: "rotate-45" }), () => {
                        close();
                        setPinnedMin(false);
                        setPanelPinnedMin(false);
                    }), muteItem, pinItem, clearItem, sep, item("Leave group", _jsx(LogOut, { size: 17 }), () => toConfirm("leave"), { red: true })] })) : (_jsxs("div", { className: "px-1.5 py-1.5", children: [item("View profile", _jsx(User, { size: 17 }), () => { if (person)
                        viewProfile(person); }), searchItem, muteItem, pinItem, clearItem, sep, item("Block", _jsx(Ban, { size: 17 }), () => toConfirm("block"), { red: true }), item("Report", _jsx(Flag, { size: 17 }), () => toConfirm("report"), { red: true })] }));
        }
        else {
            const p = person;
            const networked = !!networkedPeople[p.id];
            body = (_jsxs("div", { className: "px-1.5 py-1.5", children: [_jsxs("div", { className: "flex items-center gap-3 px-2.5 pb-2 pt-1.5", children: [_jsx(OctAvatar, { id: p.id, name: p.name, size: 42, badge: p.online }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[15px] font-bold", children: p.name }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--silver)]", children: p.handle })] })] }), _jsx("p", { className: "px-2.5 pb-1 pt-1 text-[10.5px] font-bold uppercase tracking-[0.22em] text-[var(--silver-dim)]", children: "Recommended" }), item("View profile", _jsx(Eye, { size: 18 }), () => viewProfile(p), { iconRight: true }), item("Message", _jsx(MessageSquare, { size: 18 }), () => { setGroupInfo(false); openThread(p.convId); }, { iconRight: true }), item(networked ? "Networked" : "Network", networked ? _jsx(UserCheck, { size: 18 }) : _jsx(UserPlus, { size: 18 }), () => {
                        setNetworkedPeople((s) => ({ ...s, [p.id]: !networked }));
                        close();
                        showToast(networked ? `Removed ${p.name} from your web` : `Networked with ${p.name}`);
                    }, { iconRight: true, state: networked ? "On" : undefined }), item("Mute messages", _jsx(VolumeX, { size: 18 }), () => {
                        const next = !mutedPeople[p.id];
                        setMutedPeople((s) => ({ ...s, [p.id]: next }));
                        close();
                        showToast(next ? `Muted messages from ${p.name}` : `Unmuted messages from ${p.name}`);
                    }, { iconRight: true, state: mutedPeople[p.id] ? "Muted" : undefined }), item("Restrict", _jsx(ShieldOff, { size: 18 }), () => {
                        const next = !restrictedPeople[p.id];
                        setRestrictedPeople((s) => ({ ...s, [p.id]: next }));
                        close();
                        showToast(next ? `Restricted ${p.name}` : `Unrestricted ${p.name}`);
                    }, { iconRight: true, state: restrictedPeople[p.id] ? "Restricted" : undefined }), sep, item("Block", _jsx(Ban, { size: 18 }), () => toConfirm("block"), { red: true, iconRight: true }), item("Report", _jsx(Flag, { size: 18 }), () => toConfirm("report"), { red: true, iconRight: true })] }));
        }
        return (_jsx("div", { ref: menuRef, role: "menu", "aria-label": anchored.kind === "chat" ? "Conversation options"
                : anchored.kind === "card" ? `Actions for ${conv.name}`
                    : anchored.kind === "msg" ? "Message options"
                        : `Actions for ${person?.name}`, className: "menu-pop fixed z-[70] overflow-y-auto rounded-[18px] border border-[#4c4c52] bg-[#1c1c1f] shadow-[0_18px_48px_rgba(0,0,0,0.65)]", style: {
                width, left,
                maxHeight: vh - 16,
                transformOrigin: `${flipUp ? "bottom" : "top"} ${anchored.align === "left" ? "left" : "right"}`,
                ...(flipUp
                    ? { bottom: Math.max(8, vh - anchored.rect.top + 6) }
                    : { top: anchored.rect.bottom + 6 }),
            }, children: body }));
    };
    const suggyTarget = convs.find((c) => c.id === (suggyTargetId || activeId)) || activeConv;
    const suggyCanPost = !!(suggyTitle.trim() && suggyBody.trim());
    const suggyDomain = suggyLink.trim() ? linkDomain(suggyLink) : null;
    const mentionSuggestions = PEOPLE
        .filter((p) => p.id !== "nia" && !mentions.includes(p.name))
        .filter((p) => !mentionInput.trim() ||
        p.name.toLowerCase().includes(mentionInput.trim().replace(/^@/, "").toLowerCase()));
    const previewTags = [...hashtags,
        ...(hashtagInput.trim() ? [`#${hashtagInput.trim().replace(/^#+/, "").toLowerCase()}`] : [])]
        .filter((t, i, a) => a.indexOf(t) === i);
    return (_jsx("div", { "data-safe-area-inset-root": true, className: "min-h-[100dvh] overflow-x-clip bg-black text-white", style: { boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }, children: _jsx("main", { className: "relative mx-auto w-full", style: { height: "calc(100dvh - var(--safe-area-inset-top))" }, children: _jsxs("div", { className: "relative flex h-full w-full overflow-hidden bg-[var(--canvas)]", children: [isDesktop ? (_jsxs(_Fragment, { children: [renderNavRail(), renderList(true), _jsxs("div", { className: "relative flex min-w-0 flex-1", children: [_jsx("span", { className: "thread-line pointer-events-none absolute left-0 top-[38px] z-20 h-[2px] w-[130px] rounded bg-gradient-to-r from-white/70 to-transparent", "aria-hidden": "true" }, desktopId), renderThread(true), _jsxs("div", { className: "panel-anim relative h-full shrink-0", style: { width: panelCollapsed ? 48 : 300 }, children: [_jsx("div", { className: "absolute inset-0 border-l border-white/[0.08] bg-[#0a0a0b]", "aria-hidden": "true" }), _jsx("div", { className: "panel-anim absolute right-0 top-0 h-full w-[300px]", style: {
                                                    transform: panelCollapsed ? "translateX(105%)" : "translateX(0)",
                                                    opacity: panelCollapsed ? 0 : 1,
                                                    pointerEvents: panelCollapsed ? "none" : "auto",
                                                }, "aria-hidden": panelCollapsed, ...{ inert: panelCollapsed }, children: renderRightPanel() }), _jsx("div", { className: "absolute top-[14px] z-40", style: { right: panelCollapsed ? 4 : 20, transition: "right .32s cubic-bezier(.25,1,.35,1)" }, children: panelToggle() })] })] })] })) : (_jsxs("div", { className: "relative flex h-full w-full flex-col", children: [_jsxs("div", { className: "relative z-20 flex items-center justify-between px-7 pt-4 text-[14px] font-semibold", children: [_jsx("span", { children: "9:41" }), _jsxs("span", { className: "flex items-center gap-1.5", "aria-hidden": "true", children: [_jsx("span", { className: "flex items-end gap-[2px]", children: [4, 6, 8, 10].map((h) => _jsx("span", { className: "w-[3px] rounded bg-white", style: { height: h } }, h)) }), _jsx(Wifi, { size: 15 }), _jsx("span", { className: "flex h-[11px] w-[24px] items-center rounded-[3px] border border-white/60 p-[1.5px]", children: _jsx("span", { className: "h-full w-[78%] rounded-[1px] bg-white" }) })] })] }), _jsx("div", { className: "relative flex-1 overflow-hidden", children: _jsxs("div", { className: "flex h-full w-[200%] transition-transform duration-500 ease-[cubic-bezier(.25,1,.35,1)]", style: { transform: openId ? "translateX(-50%)" : "translateX(0)" }, children: [_jsx("div", { className: "h-full w-1/2", children: renderList(false) }), _jsx("div", { className: "h-full w-1/2", children: openId ? renderThread(false) : _jsx("div", { className: "h-full bg-[var(--canvas)]" }) })] }) })] })), drawer && !isDesktop && (_jsxs("div", { className: "absolute inset-0 z-40", role: "dialog", "aria-label": "Menu", children: [_jsx("button", { type: "button", "aria-label": "Close menu", className: "absolute inset-0 h-full w-full bg-black/70", onClick: () => setDrawer(false) }), _jsxs("aside", { className: "drawer-in absolute inset-y-0 left-0 flex w-[82%] max-w-[320px] flex-col overflow-hidden bg-[#121214] px-6 pb-7 pt-10", children: [_jsx(Honeycomb, { className: "pointer-events-none absolute -top-4 right-0 opacity-80" }), _jsxs("div", { className: "relative", children: [_jsxs("div", { className: "mb-5 flex items-center gap-3", children: [_jsx(AppLogo, { size: 44 }), _jsx("span", { className: "text-[21px] font-black tracking-tight", children: "De'System" })] }), _jsx(OctAvatar, { id: "me", name: "Captain Levi", size: 64 }), _jsx("p", { className: "mt-3 text-[20px] font-black", children: "Captain Levi" }), _jsx("p", { className: "text-[13.5px] text-[var(--silver)]", children: "@captainlevi" })] }), _jsx("nav", { className: "relative mt-6 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto", "aria-label": "De'System", children: [
                                            { label: "Home", icon: _jsx(Home, { size: 20 }) },
                                            { label: "Find'em", icon: _jsx(Search, { size: 20 }) },
                                            { label: "Ebooku", icon: _jsx(BookOpen, { size: 20 }) },
                                            { label: "Suggy", icon: _jsx(SuggyIcon, { size: 28 }) },
                                            { label: "Messages", icon: _jsx(MessageSquare, { size: 20 }), active: true },
                                            { label: "Groups", icon: _jsx(Users, { size: 20 }) },
                                            { label: "Inbox", icon: _jsx(Inbox, { size: 20 }), dot: true, action: () => setInboxOpen(true) },
                                            { label: "Apps", icon: _jsx(AppsGlyph, { size: 20 }), action: () => setAppsOpen(true) },
                                            { label: "Earnings", icon: _jsx(Wallet, { size: 20 }), action: () => setEarningsOpen(true) },
                                            { label: "Settings", icon: _jsx(Settings, { size: 20 }) },
                                        ].map((item) => (_jsxs("button", { type: "button", "aria-current": item.active ? "page" : undefined, onClick: () => {
                                                setDrawer(false);
                                                if (item.active)
                                                    return;
                                                if (item.action)
                                                    item.action();
                                                else
                                                    prototypeToast(item.label);
                                            }, className: `suggy-hover press flex shrink-0 items-center gap-3.5 rounded-2xl px-4 py-2.5 text-left text-[15.5px] font-semibold ${item.active ? "bg-white text-black" : "text-[#e6e6ea] hover:bg-[var(--surface)]"}`, children: [_jsx("span", { className: "flex w-[26px] shrink-0 items-center justify-center", children: item.icon }), item.label, item.dot && _jsx("span", { className: "ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-white", "aria-hidden": "true" }), item.active && unreadTotal > 0 && (_jsx("span", { className: "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1.5 text-[11px] font-bold text-white", children: unreadTotal }))] }, item.label))) }), _jsx("button", { type: "button", onClick: resetDemo, className: "press relative mt-4 shrink-0 rounded-full border border-[#4c4c52] py-2.5 text-[14px] font-semibold text-[var(--silver)]", children: "Reset demo" })] })] })), profile && sheetWrap(_jsxs("div", { className: "relative flex flex-col items-center text-center", children: [_jsx(Honeycomb, { className: "pointer-events-none absolute -top-10 right-0 opacity-70" }), _jsx(OctAvatar, { id: profile.id, name: profile.name, size: 104, badge: profile.online }), _jsx("p", { className: "mt-3 text-[24px] font-black", children: profile.name }), _jsx("p", { className: "text-[14px] text-[var(--silver)]", children: profile.handle }), profile.online
                                ? _jsxs("p", { className: "mt-2 flex items-center gap-1.5 text-[13.5px] text-[var(--silver)]", children: [_jsx(WebBadge, { size: 16 }), " Online"] })
                                : _jsx("p", { className: "mt-2 text-[13.5px] text-[var(--silver)]", children: "Offline" }), _jsxs("div", { className: "mt-5 flex gap-8", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[20px] font-black", children: profile.signals }), _jsx("p", { className: "text-[12px] text-[var(--silver)]", children: "signals passed" })] }), _jsxs("div", { children: [_jsx("p", { className: "text-[20px] font-black", children: profile.books }), _jsx("p", { className: "text-[12px] text-[var(--silver)]", children: "books shelved" })] })] }), _jsxs("div", { className: "mt-6 flex w-full gap-3", children: [_jsx("button", { type: "button", "aria-pressed": !!networkedPeople[profile.id], onClick: () => {
                                            const next = !networkedPeople[profile.id];
                                            setNetworkedPeople((s) => ({ ...s, [profile.id]: next }));
                                            showToast(next ? `Networked with ${profile.name}` : `Removed ${profile.name} from your web`);
                                        }, className: `${networkedPeople[profile.id] ? "swirl-edge" : "border border-[#4c4c52]"} press flex-1 rounded-full py-3 text-[15px] font-bold`, children: networkedPeople[profile.id] ? "Networked" : "Network" }), _jsx("button", { type: "button", onClick: () => { openThread(profile.convId); window.setTimeout(() => composerRef.current?.focus(), 60); }, className: "press flex-1 rounded-full bg-white py-3 text-[15px] font-bold text-black", children: "Message" })] })] }), () => setProfile(null), `${profile.name} profile`), compose && sheetWrap(_jsxs("div", { children: [_jsx("h2", { className: "text-[22px] font-black", children: "New message" }), _jsxs("div", { className: "relative mt-4", children: [_jsx(Search, { size: 17, className: "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--silver)]" }), _jsx("input", { value: composeSearch, onChange: (e) => setComposeSearch(e.target.value), placeholder: "Search people and groups", "aria-label": "Search people and groups", className: "w-full rounded-full bg-[var(--surface)] py-3 pl-11 pr-4 text-[15px] placeholder:text-[var(--silver-dim)]" })] }), _jsx("p", { className: "mb-2 mt-5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Networked people" }), _jsxs("div", { className: "flex flex-col gap-1", children: [composePeople.map((p) => (_jsxs("button", { type: "button", onClick: () => openThread(p.convId), className: "press flex items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-[var(--surface)]", children: [_jsx(OctAvatar, { id: p.id, name: p.name, size: 48, badge: p.online }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate font-bold", children: p.name }), _jsx("span", { className: "block text-[12.5px] text-[var(--silver)]", children: p.online ? "Online" : p.handle })] })] }, p.id))), composePeople.length === 0 && _jsx("p", { className: "py-2 text-[14px] text-[var(--silver)]", children: "No people match." })] }), _jsx("p", { className: "mb-2 mt-5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Groups" }), _jsxs("div", { className: "flex flex-col gap-1", children: [composeGroups.map((g) => (_jsxs("button", { type: "button", onClick: () => openThread(g.id), className: "press flex items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-[var(--surface)]", children: [_jsx(OctAvatar, { id: g.id, name: g.name, size: 48 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate font-bold", children: g.name }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--silver)]", children: g.members })] })] }, g.id))), composeGroups.length === 0 && _jsx("p", { className: "py-2 text-[14px] text-[var(--silver)]", children: "No groups match." })] }), _jsxs("button", { type: "button", onClick: () => showToast("Group creation is not wired up in this prototype"), className: "press mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-[#4c4c52] py-3 text-[15px] font-bold", children: [_jsx(Users, { size: 18 }), " Create group"] })] }), () => setCompose(false), "New message"), groupInfo && activeConv && sheetWrap(_jsxs("div", { children: [_jsx("h2", { className: "text-[22px] font-black", children: "Members" }), _jsxs("p", { className: "mb-2 mt-5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: [_jsx(Users, { size: 15, className: "shrink-0", "aria-hidden": "true" }), _jsx(WebBadge, { size: 15 }), _jsxs("span", { children: ["Online members \u00B7 ", onlineCount(activeConv)] })] }), _jsx("div", { className: "flex flex-col gap-1", children: PEOPLE.filter((p) => p.online).map((p) => (_jsxs("div", { className: "flex items-center rounded-2xl hover:bg-[var(--surface)]", children: [_jsxs("button", { type: "button", onClick: () => { setGroupInfo(false); setProfile(p); }, "aria-label": `View ${p.name}'s profile`, className: "press flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 text-left", children: [_jsx(OctAvatar, { id: p.id, name: p.name, size: 44, badge: true }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[15px] font-bold", children: p.name }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--silver)]", children: p.handle })] })] }), _jsx("button", { type: "button", "data-menu-anchor": true, "aria-haspopup": "menu", "aria-expanded": anchored?.kind === "profile" && anchored.personId === p.id, "aria-label": `Actions for ${p.name}`, onClick: (e) => openAnchored(e, "profile", p.id), className: "press mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--silver)]", children: _jsx(MoreHorizontal, { size: 19 }) })] }, p.id))) }), _jsx("p", { className: "mb-2 mt-6 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Members" }), _jsx("div", { className: "flex flex-col gap-1", children: PEOPLE.map((p) => (_jsxs("div", { className: "flex items-center rounded-2xl hover:bg-[var(--surface)]", children: [_jsxs("button", { type: "button", onClick: () => { setGroupInfo(false); setProfile(p); }, "aria-label": `View ${p.name}'s profile`, className: "press flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 text-left", children: [_jsx(OctAvatar, { id: p.id, name: p.name, size: 44, badge: p.online }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[15px] font-bold", children: p.name }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--silver)]", children: p.handle })] })] }), _jsx("button", { type: "button", "data-menu-anchor": true, "aria-haspopup": "menu", "aria-expanded": anchored?.kind === "profile" && anchored.personId === p.id, "aria-label": `Actions for ${p.name}`, onClick: (e) => openAnchored(e, "profile", p.id), className: "press mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--silver)]", children: _jsx(MoreHorizontal, { size: 19 }) })] }, p.id))) })] }), () => setGroupInfo(false), "Group members"), attach && sheetWrap(_jsxs("div", { children: [_jsx("h2", { className: "text-[20px] font-black", children: "Attach" }), _jsx("div", { className: "mt-5 grid grid-cols-4 gap-3", children: [
                                    { label: "PDF", icon: _jsx(FileText, { size: 26 }), fn: () => sendAttachment("pdf") },
                                    { label: "Images", icon: _jsx(ImageIcon, { size: 26 }), fn: () => sendAttachment("image") },
                                    { label: "GIF", icon: _jsx("span", { className: "text-[13px] font-black tracking-widest", children: "GIF" }), fn: () => sendAttachment("gif") },
                                    { label: "Emoji", icon: _jsx(Smile, { size: 26 }), fn: () => setEmojiRow((v) => !v) },
                                ].map((t) => (_jsxs("button", { type: "button", onClick: t.fn, "aria-label": t.label, className: "press flex flex-col items-center gap-2", children: [_jsxs("span", { className: "relative flex h-[68px] w-[68px] items-center justify-center", children: [_jsx("span", { className: "oct absolute inset-0 bg-[#45454c]" }), _jsx("span", { className: "oct absolute inset-[1.4px] bg-[var(--surface-2)]" }), _jsx("span", { className: "relative", children: t.icon })] }), _jsx("span", { className: "text-[12.5px] font-semibold text-[var(--silver)]", children: t.label })] }, t.label))) }), emojiRow && (_jsx("div", { className: "fade-up mt-5 flex flex-wrap justify-center gap-1", children: ["🕸️", "🕷️", "🔥", "🚀", "📚", "👏", "😂", "❤️", "⚡", "🎯"].map((e) => (_jsx("button", { type: "button", "aria-label": `Insert ${e}`, onClick: () => { setDraft((d) => d + e); setAttach(false); setEmojiRow(false); }, className: "press flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)] text-[21px]", children: e }, e))) }))] }), () => { setAttach(false); setEmojiRow(false); }, "Attach"), suggySheet && (_jsxs("div", { className: `absolute inset-0 z-40 flex ${isDesktop ? "items-center justify-center p-6" : "items-end"}`, role: "dialog", "aria-label": "Create Suggy", children: [_jsx("button", { type: "button", "aria-label": "Cancel", onClick: cancelSuggy, className: "absolute inset-0 h-full w-full bg-black/60 backdrop-blur-md backdrop-saturate-150" }), _jsxs("div", { className: `${isDesktop ? "suggy-pop rounded-[28px]" : "suggy-sheet-in rounded-t-[28px]"} relative max-h-[94%] w-full max-w-[560px] overflow-y-auto border border-white/[0.14] bg-[rgba(30,30,33,0.78)] shadow-[0_32px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl backdrop-saturate-150`, children: [!isDesktop && (_jsx("div", { className: "flex justify-center pt-2.5", "aria-hidden": "true", children: _jsx("span", { className: "h-[5px] w-10 rounded-full bg-white/30" }) })), _jsxs("div", { className: "sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[rgba(30,30,33,0.72)] px-5 py-3.5 backdrop-blur-2xl backdrop-saturate-150", children: [_jsx("button", { type: "button", onClick: cancelSuggy, className: "press w-[72px] shrink-0 text-left text-[16px] font-medium text-[var(--silver)]", children: "Cancel" }), _jsxs("h2", { className: "suggy-hover flex min-w-0 items-center gap-2 text-[17px] font-bold tracking-tight", children: [_jsx(SuggyIcon, { size: 30 }), _jsx("span", { className: "truncate", children: "Create Suggy" })] }), _jsx("span", { className: "flex w-[72px] shrink-0 justify-end", children: _jsx("button", { type: "button", onClick: postSuggy, disabled: !suggyCanPost, className: `press rounded-full px-5 py-1.5 text-[15px] font-bold transition-colors ${suggyCanPost ? "bg-white text-black" : "bg-white/[0.12] text-[var(--silver-dim)]"}`, children: "Post" }) })] }), _jsxs("div", { className: "px-5 pb-7 pt-5", children: [_jsxs("div", { className: "flex items-baseline justify-between", children: [_jsx("p", { className: "text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: "Images" }), _jsxs("p", { className: "text-[13px] font-medium text-[var(--silver-dim)]", children: [suggyImages.length, "/4"] })] }), _jsxs("div", { className: "mt-2.5 flex gap-3 overflow-x-auto pb-1", children: [suggyImages.map((id) => {
                                                        const pic = SUGGY_PICKER.find((p) => p.id === id);
                                                        return (_jsxs("span", { className: "relative h-[76px] w-[76px] shrink-0", children: [_jsx("img", { src: pic.src, alt: "Selected Suggy image", className: "h-full w-full rounded-[18px] object-cover" }), _jsx("button", { type: "button", "aria-label": "Remove image", onClick: () => setSuggyImages((imgs) => imgs.filter((x) => x !== id)), className: "press absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur", children: _jsx(X, { size: 13, strokeWidth: 2.6 }) })] }, id));
                                                    }), _jsxs("button", { type: "button", disabled: suggyImages.length >= 4, "aria-label": suggyImages.length >= 4 ? "Maximum 4 images" : "Add images", "aria-expanded": pickerOpen, onClick: () => setPickerOpen((v) => !v), className: "press flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center gap-1 rounded-[18px] border border-dashed border-[#6a6a72] text-[var(--silver)] disabled:opacity-50", children: [_jsx(ImageIcon, { size: 22 }), _jsx("span", { className: "text-[12px] font-semibold", children: suggyImages.length >= 4 ? "Max 4" : "Add" })] })] }), pickerOpen && (_jsx("div", { className: "fade-up mt-3 grid grid-cols-4 gap-2", "aria-label": "Photo picker", children: SUGGY_PICKER.map((pic) => {
                                                    const order = suggyImages.indexOf(pic.id);
                                                    const selected = order >= 0;
                                                    return (_jsxs("button", { type: "button", "aria-pressed": selected, "aria-label": selected ? `Deselect photo ${order + 1}` : "Select photo", onClick: () => setSuggyImages((imgs) => selected ? imgs.filter((x) => x !== pic.id)
                                                            : imgs.length < 4 ? [...imgs, pic.id] : imgs), className: `press relative aspect-square overflow-hidden rounded-2xl ${selected ? "ring-2 ring-white ring-offset-2 ring-offset-[#1e1e21]" : ""}`, children: [_jsx("img", { src: pic.src, alt: "Photo option", className: "h-full w-full object-cover" }), selected && (_jsxs("span", { className: "absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-white py-0.5 pl-1 pr-1.5 text-[11px] font-black text-black", children: [_jsx(Check, { size: 12, strokeWidth: 3.2 }), order + 1] }))] }, pic.id));
                                                }) })), _jsxs("div", { className: "mt-6 overflow-hidden rounded-[20px] border border-white/[0.08] bg-white/[0.06]", children: [_jsxs("div", { className: "px-4 py-3", children: [_jsx("label", { htmlFor: "suggy-title", className: "text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: "Title" }), _jsx("input", { id: "suggy-title", value: suggyTitle, onChange: (e) => setSuggyTitle(e.target.value), placeholder: "Give your signal a title", className: "apple-input mt-0.5 w-full bg-transparent text-[17px] font-semibold tracking-tight placeholder:font-normal placeholder:text-[var(--silver-dim)]" })] }), _jsxs("div", { className: "border-t border-white/[0.08] px-4 py-3", children: [_jsx("label", { htmlFor: "suggy-body", className: "text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: "Description" }), _jsx("textarea", { id: "suggy-body", value: suggyBody, rows: 2, onChange: (e) => {
                                                                    setSuggyBody(e.target.value);
                                                                    e.currentTarget.style.height = "auto";
                                                                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                                                                }, placeholder: "Describe the idea, question or call to action", className: "apple-input mt-0.5 min-h-[52px] w-full resize-none overflow-hidden bg-transparent text-[16px] leading-snug placeholder:text-[var(--silver-dim)]" })] }), _jsxs("div", { className: "border-t border-white/[0.08] px-4 py-3", children: [_jsxs("label", { htmlFor: "suggy-tags", className: "flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: [_jsx(Hash, { size: 12 }), " Hashtags"] }), _jsxs("div", { className: "mt-1.5 flex flex-wrap items-center gap-1.5", children: [hashtags.map((t) => (_jsxs("span", { className: "flex items-center gap-1 rounded-full bg-white/[0.14] py-1 pl-2.5 pr-1.5 text-[13px] font-semibold text-[#e4e4e9]", children: [t, _jsx("button", { type: "button", "aria-label": `Remove ${t}`, onClick: () => setHashtags((hs) => hs.filter((x) => x !== t)), className: "press flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white/20 p-0.5", children: _jsx(X, { size: 11, strokeWidth: 2.8 }) })] }, t))), _jsx("input", { id: "suggy-tags", value: hashtagInput, onChange: (e) => {
                                                                            const v = e.target.value;
                                                                            if (/[\s,]/.test(v)) {
                                                                                addHashtags(v);
                                                                                setHashtagInput("");
                                                                            }
                                                                            else
                                                                                setHashtagInput(v);
                                                                        }, onKeyDown: (e) => {
                                                                            if (e.key === "Enter" && hashtagInput.trim()) {
                                                                                addHashtags(hashtagInput);
                                                                                setHashtagInput("");
                                                                            }
                                                                        }, placeholder: "Add tags", className: "apple-input min-w-[90px] flex-1 bg-transparent text-[15px] placeholder:text-[var(--silver-dim)]" })] })] }), _jsxs("div", { className: "border-t border-white/[0.08] px-4 py-3", children: [_jsxs("label", { htmlFor: "suggy-mention", className: "flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: [_jsx(AtSign, { size: 12 }), " Mention"] }), _jsxs("div", { className: "mt-1.5 flex flex-wrap items-center gap-1.5", children: [mentions.map((name) => (_jsxs("span", { className: "flex items-center gap-1 rounded-full bg-white py-1 pl-2.5 pr-1.5 text-[13px] font-bold text-black", children: ["@", name, _jsx("button", { type: "button", "aria-label": `Remove mention ${name}`, onClick: () => setMentions((ms) => ms.filter((x) => x !== name)), className: "press flex items-center justify-center rounded-full bg-black/15 p-0.5", children: _jsx(X, { size: 11, strokeWidth: 2.8 }) })] }, name))), _jsx("input", { id: "suggy-mention", value: mentionInput, onFocus: () => setMentionOpen(true), onChange: (e) => { setMentionInput(e.target.value); setMentionOpen(true); }, placeholder: "Mention people or groups", className: "apple-input min-w-[160px] flex-1 bg-transparent text-[15px] placeholder:text-[var(--silver-dim)]" })] }), mentionOpen && mentionSuggestions.length > 0 && (_jsx("div", { className: "fade-up mt-2 flex flex-col", children: mentionSuggestions.map((p) => (_jsxs("button", { type: "button", onClick: () => { setMentions((ms) => [...ms, p.name]); setMentionInput(""); }, className: "press flex items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-white/[0.08]", children: [_jsx(OctAvatar, { id: p.id, name: p.name, size: 38, badge: p.online }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[15px] font-semibold", children: p.name }), _jsx("span", { className: "block text-[12.5px] text-[var(--silver)]", children: p.handle })] })] }, p.id))) }))] }), _jsxs("div", { className: "border-t border-white/[0.08] px-4 py-3", children: [_jsxs("label", { htmlFor: "suggy-link", className: "flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: [_jsx(Link2, { size: 12 }), " Link"] }), _jsx("input", { id: "suggy-link", value: suggyLink, onChange: (e) => setSuggyLink(e.target.value), placeholder: "Paste a link", inputMode: "url", className: "apple-input mt-0.5 w-full bg-transparent text-[15px] placeholder:text-[var(--silver-dim)]" }), suggyDomain && (_jsxs("div", { className: "fade-up mt-2.5 flex items-center gap-2.5 rounded-2xl bg-white/[0.08] px-3.5 py-2.5", children: [_jsx(Globe, { size: 17, className: "shrink-0 text-[var(--silver)]" }), _jsx("span", { className: "min-w-0 flex-1 truncate text-[14px] font-semibold", children: suggyDomain }), _jsx("button", { type: "button", "aria-label": "Remove link", onClick: () => setSuggyLink(""), className: "press flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.14]", children: _jsx(X, { size: 13, strokeWidth: 2.6 }) })] }))] })] }), _jsxs("div", { className: "mt-4 overflow-hidden rounded-[20px] border border-white/[0.08] bg-white/[0.06]", children: [_jsxs("button", { type: "button", "aria-expanded": targetOpen, onClick: () => setTargetOpen((v) => !v), className: "press flex w-full items-center gap-3 px-4 py-3 text-left", children: [_jsx("span", { className: "flex-1 text-[15px] font-medium text-[var(--silver)]", children: "Post to" }), suggyTarget && _jsx(OctAvatar, { id: suggyTarget.id, name: suggyTarget.name, size: 34 }), _jsx("span", { className: "max-w-[45%] truncate text-[15px] font-semibold", children: suggyTarget?.name }), _jsx(ChevronDown, { size: 17, className: `shrink-0 text-[var(--silver-dim)] transition-transform duration-300 ${targetOpen ? "rotate-180" : ""}` })] }), targetOpen && (_jsx("div", { className: "fade-up border-t border-white/[0.08] px-2 py-1.5", children: convs.filter((c) => c.type === "group" && !c.archived).map((g) => (_jsxs("button", { type: "button", onClick: () => { setSuggyTargetId(g.id); setTargetOpen(false); }, className: "press flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-white/[0.08]", children: [_jsx(OctAvatar, { id: g.id, name: g.name, size: 38 }), _jsx("span", { className: "min-w-0 flex-1 truncate text-[15px] font-semibold", children: g.name }), suggyTarget?.id === g.id && _jsx(Check, { size: 17, strokeWidth: 2.8 })] }, g.id))) }))] }), _jsx("p", { className: "mb-2 mt-5 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: "Voting duration" }), _jsxs("div", { className: "relative grid grid-cols-3 rounded-full bg-white/[0.1] p-1", role: "tablist", "aria-label": "Voting duration", children: [_jsx("span", { "aria-hidden": "true", className: "absolute bottom-1 left-1 top-1 rounded-full bg-white shadow", style: {
                                                            width: "calc((100% - 8px) / 3)",
                                                            transform: `translateX(${["24h", "48h", "72h"].indexOf(suggyDuration) * 100}%)`,
                                                            transition: "transform .32s cubic-bezier(.25,1,.35,1)",
                                                        } }), ["24h", "48h", "72h"].map((d) => (_jsx("button", { type: "button", role: "tab", "aria-selected": suggyDuration === d, onClick: () => setSuggyDuration(d), className: `relative z-10 rounded-full py-2 text-[14.5px] font-semibold transition-colors ${suggyDuration === d ? "text-black" : "text-[var(--silver)]"}`, children: d }, d)))] }), _jsxs("p", { className: "suggy-hover mt-4 flex items-center gap-2 text-[13.5px] leading-snug text-[var(--silver)]", children: [_jsx(SuggyIcon, { size: 26 }), _jsxs("span", { children: ["It appears in Suggy only if it passes ", _jsx("span", { className: "font-semibold text-white", children: "80 percent" }), "."] })] }), _jsx("p", { className: "mb-2 mt-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--silver)]", children: "Preview" }), _jsxs("div", { className: "rounded-[24px] border border-white/[0.1] bg-[rgba(20,20,22,0.72)] p-4", children: [_jsxs("p", { className: "suggy-hover flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--silver)]", children: [_jsx(SuggyIcon, { size: 26 }), _jsxs("span", { className: "truncate", children: ["Suggy \u00B7 ", suggyTarget?.name] })] }), suggyImages.length > 0 && (_jsx("div", { className: "mt-3", children: _jsx(SuggyCollage, { imgs: suggyImages.map((id) => SUGGY_PICKER.find((p) => p.id === id).src) }) })), _jsx("p", { className: `mt-3 text-[17px] font-bold leading-snug tracking-tight [overflow-wrap:anywhere] ${suggyTitle.trim() ? "" : "text-[var(--silver-dim)]"}`, children: suggyTitle.trim() || "Your signal title" }), _jsx("p", { className: `mt-1 text-[14px] leading-snug [overflow-wrap:anywhere] ${suggyBody.trim() ? "text-[var(--silver)]" : "text-[var(--silver-dim)]"}`, children: suggyBody.trim() || "Your description will appear here." }), previewTags.length > 0 && (_jsx("p", { className: "mt-2.5 flex flex-wrap gap-1.5", children: previewTags.map((t) => (_jsx("span", { className: "rounded-full bg-white/[0.12] px-2.5 py-1 text-[11.5px] font-semibold text-[#d7d7dc]", children: t }, t))) })), mentions.length > 0 && (_jsx("p", { className: "mt-1.5 flex flex-wrap gap-1.5", children: mentions.map((name) => (_jsxs("span", { className: "rounded-full bg-white px-2.5 py-1 text-[11.5px] font-bold text-black", children: ["@", name] }, name))) })), suggyDomain && (_jsxs("p", { className: "mt-2.5 flex items-center gap-2.5 rounded-2xl bg-white/[0.08] px-3.5 py-2.5", children: [_jsx(Globe, { size: 16, className: "shrink-0 text-[var(--silver)]" }), _jsx("span", { className: "min-w-0 flex-1 truncate text-[13px] font-semibold", children: suggyDomain }), _jsx(Link2, { size: 14, className: "shrink-0 text-[var(--silver)]" })] })), _jsxs("div", { className: "mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3", children: [_jsxs("span", { className: "flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--silver)]", children: [_jsx(Clock, { size: 14 }), " ", suggyDuration] }), _jsx("span", { className: "text-[12.5px] font-semibold text-[var(--silver)]", children: "80% to pass" }), _jsxs("span", { className: "ml-auto flex items-center gap-1.5 rounded-full bg-white/[0.12] px-3.5 py-1.5 text-[13px] font-bold", children: [_jsx(ChevronsUp, { size: 15, strokeWidth: 2.8 }), " Vote", _jsx(ChevronsUp, { size: 15, strokeWidth: 2.8, className: "rotate-180" })] })] })] })] }), discardOpen && (_jsx("div", { className: "absolute inset-0 z-20 flex items-end justify-center bg-black/40 p-4 backdrop-blur-md", role: "alertdialog", "aria-label": "Discard signal?", children: _jsxs("div", { className: "sheet-up w-full max-w-[520px]", children: [_jsx("div", { className: "overflow-hidden rounded-[22px] border border-white/[0.12] bg-[rgba(38,38,42,0.82)] backdrop-blur-2xl backdrop-saturate-150", children: _jsx("button", { type: "button", onClick: () => { setSuggySheet(false); resetSuggyForm(); }, className: "press w-full py-4 text-[17px] font-semibold text-white", children: "Discard signal" }) }), _jsx("button", { type: "button", onClick: () => setDiscardOpen(false), className: "press mt-2 w-full rounded-[22px] border border-white/[0.12] bg-[rgba(38,38,42,0.82)] py-4 text-[17px] font-bold text-white backdrop-blur-2xl backdrop-saturate-150", children: "Keep editing" })] }) }))] })] })), appsOpen && sheetWrap(_jsxs("div", { children: [_jsxs("h2", { className: "flex items-center gap-2.5 text-[22px] font-black", children: [_jsx(AppLogo, { size: 34 }), " Apps"] }), _jsx("div", { className: "mt-5 grid grid-cols-4 gap-2", children: [
                                    { label: "Home", icon: _jsx(Home, { size: 22 }) },
                                    { label: "Find'em", icon: _jsx(Search, { size: 22 }) },
                                    { label: "Ebooku", icon: _jsx(BookOpen, { size: 22 }) },
                                    { label: "Suggy", icon: _jsx(SuggyIcon, { size: 56 }), suggy: true },
                                    { label: "Messages", icon: _jsx(MessageSquare, { size: 22 }), active: true },
                                    { label: "Inbox", icon: _jsx(Inbox, { size: 22 }), dot: true },
                                    { label: "Earnings", icon: _jsx(Wallet, { size: 22 }) },
                                    { label: "Groups", icon: _jsx(Users, { size: 22 }) },
                                ].map((tile) => (_jsxs("button", { type: "button", "aria-label": tile.label, "aria-current": tile.active ? "page" : undefined, onClick: () => {
                                        setAppsOpen(false);
                                        if (!tile.active)
                                            prototypeToast(tile.label);
                                    }, className: "app-tile suggy-hover press flex flex-col items-center gap-2 rounded-3xl py-2", children: [tile.suggy ? tile.icon : (_jsxs("span", { className: "relative flex h-14 w-14 items-center justify-center", children: [_jsx("span", { className: `nav-frame oct absolute inset-0 ${tile.active ? "bg-white" : "bg-[#45454c]"}`, "aria-hidden": "true" }), _jsx("span", { className: `nav-frame oct absolute inset-[1.4px] ${tile.active ? "bg-white" : "bg-[var(--surface-2)]"}`, "aria-hidden": "true" }), _jsx("span", { className: `relative ${tile.active ? "text-black" : "text-[#e6e6ea]"}`, children: tile.icon }), tile.dot && _jsx("span", { className: "absolute right-0 top-0 z-10 h-2.5 w-2.5 rounded-full bg-white ring-2 ring-black", "aria-hidden": "true" })] })), _jsx("span", { className: `text-[12px] font-semibold ${tile.active ? "text-white" : "text-[var(--silver)]"}`, children: tile.label })] }, tile.label))) })] }), () => setAppsOpen(false), "Apps"), inboxOpen && sheetWrap(_jsxs("div", { children: [_jsx("h2", { className: "text-[22px] font-black", children: "Inbox" }), _jsx("p", { className: "mb-2 mt-5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Message requests" }), _jsxs("div", { className: "flex items-center gap-3 rounded-2xl bg-[var(--surface)] px-3.5 py-3", children: [_jsx(OctAvatar, { id: "readerke", name: "Reader KE", size: 46 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[14.5px] font-bold", children: "Reader KE" }), _jsx("span", { className: "block text-[12.5px] text-[var(--silver)]", children: "Networked with you" })] }), _jsx("button", { type: "button", "aria-pressed": inboxAccepted, onClick: () => {
                                            if (!inboxAccepted) {
                                                setInboxAccepted(true);
                                                showToast("Networked with Reader KE");
                                            }
                                        }, className: `press shrink-0 rounded-full px-4 py-1.5 text-[13px] font-bold ${inboxAccepted ? "bg-[var(--surface-3)] text-white" : "bg-white text-black"}`, children: inboxAccepted ? "Accepted ✓" : "Accept" })] }), _jsx("p", { className: "mb-2 mt-6 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver-dim)]", children: "Notifications" }), _jsxs("div", { className: "flex flex-col gap-2", children: [_jsxs("div", { className: "flex items-center gap-3 rounded-2xl bg-[var(--surface)] px-3.5 py-3", children: [_jsx("span", { className: "suggy-hover shrink-0", children: _jsx(SuggyIcon, { size: 46 }) }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-[14.5px] font-bold leading-snug", children: "Signal passed at 89%" }), _jsx("span", { className: "block text-[12.5px] text-[var(--silver)]", children: "Octagon profile frames \u00B7 Tech & Coding" })] }), _jsx("button", { type: "button", onClick: () => showToast("Signal detail is not wired up in this prototype"), className: "press shrink-0 rounded-full border border-[#4c4c52] px-4 py-1.5 text-[13px] font-bold", children: "View" })] }), _jsxs("div", { className: "flex items-center gap-3 rounded-2xl bg-[var(--surface)] px-3.5 py-3", children: [_jsx(OctAvatar, { id: "nia", name: "Nia Creates", size: 46 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-[14.5px] font-bold leading-snug", children: "Nia mentioned you in Design Arena" }), _jsx("span", { className: "block text-[12.5px] text-[var(--silver)]", children: "New octagon banner is clean" })] }), _jsx("button", { type: "button", onClick: () => { setInboxOpen(false); openThread("design"); }, className: "press shrink-0 rounded-full border border-[#4c4c52] px-4 py-1.5 text-[13px] font-bold", children: "View" })] })] })] }), () => setInboxOpen(false), "Inbox"), earningsOpen && sheetWrap(_jsxs("div", { children: [_jsx("h2", { className: "text-[22px] font-black", children: "Earnings" }), _jsxs("div", { className: "relative mt-5 overflow-hidden rounded-3xl border border-[#3d3d43] bg-gradient-to-br from-[#26262a] via-[#161618] to-[#101012] px-5 py-5", children: [_jsx(Honeycomb, { className: "pointer-events-none absolute -top-10 right-0 opacity-70" }), _jsxs("p", { className: "relative flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--silver)]", children: [_jsx(Wallet, { size: 15 }), " Balance"] }), _jsx("p", { className: "relative mt-2 text-[38px] font-black leading-none", children: "$128.40" }), _jsx("p", { className: "relative mt-2 text-[12.5px] text-[var(--silver)]", children: "From signals and book sales in your web" })] }), _jsxs("div", { className: "mt-4 flex flex-col gap-2", children: [_jsxs("div", { className: "flex items-center gap-3 rounded-2xl bg-[var(--surface)] px-3.5 py-3", children: [_jsx("span", { className: "suggy-hover shrink-0", children: _jsx(SuggyIcon, { size: 46 }) }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[14.5px] font-bold", children: "Suggy signal earnings" }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--silver)]", children: "Octagon profile frames \u00B7 89% pass rate" })] }), _jsx("span", { className: "shrink-0 text-[15px] font-black", children: "$86.20" })] }), _jsxs("div", { className: "flex items-center gap-3 rounded-2xl bg-[var(--surface)] px-3.5 py-3", children: [_jsx("span", { className: "oct flex h-[46px] w-[46px] shrink-0 items-center justify-center bg-[var(--surface-3)]", children: _jsx(BookOpen, { size: 20 }) }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[14.5px] font-bold", children: "Ebooku book sales" }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--silver)]", children: "Clean Code \u00B7 shared on the Shelf" })] }), _jsx("span", { className: "shrink-0 text-[15px] font-black", children: "$42.20" })] })] }), _jsx("button", { type: "button", onClick: () => showToast("Withdrawals are not wired up in this prototype"), className: "press mt-6 w-full rounded-full bg-white py-3.5 text-[15px] font-bold text-black", children: "Withdraw" })] }), () => setEarningsOpen(false), "Earnings"), renderAnchoredMenu(), toast && (_jsxs("div", { className: "toast-in absolute bottom-24 left-1/2 z-50 flex max-w-[88%] -translate-x-1/2 items-center gap-3 rounded-full border border-[#55555c] bg-[#1e1e21] py-2.5 pl-5 pr-3 text-[13.5px] shadow-2xl", role: "status", children: [_jsx("span", { className: "[overflow-wrap:anywhere]", children: toast.msg }), toast.undoId && (_jsx("button", { type: "button", className: "press shrink-0 rounded-full bg-white px-3.5 py-1 font-bold text-black", onClick: () => { patchConv(toast.undoId, { archived: false }); setToast(null); }, children: "Undo" })), !toast.undoId && (_jsx("button", { type: "button", "aria-label": "Dismiss", className: "press shrink-0 rounded-full bg-[var(--surface-3)] p-1", onClick: () => setToast(null), children: _jsx(X, { size: 14 }) }))] }))] }) }) }));
}
