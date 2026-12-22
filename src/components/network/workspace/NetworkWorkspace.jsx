"use client";
/* eslint-disable */
const avatarUrl = "/network-assets/network_89b364210091716d-scorptec_avatar.png";
const bannerUrl = "/network-assets/network_9e5b8c4de3f68680-image_a5e1ea5acd16.webp";
const companyBuilderCover = "/network-assets/network_36ba76e34c3a86dd-book_company_builder.jpg";
const lawsCover = "/network-assets/network_30d72b1224e0f2ea-book_48_laws.jpg";
const startupCover = "/network-assets/network_ddf34702aeef4c41-book_startup_playbook.jpg";
const repoDashboardImg = "/network-assets/network_9c705b041128df24-image_a75ed6adf629.webp";
const droneFarmImg = "/network-assets/network_57cce8b9c8bff4e4-image_710e4ca1a5e3.webp";
const topoMapImg = "/network-assets/network_8e831483df3cb719-image_20973e8a540f.webp";
const surveyorImg = "/network-assets/network_6183a2fffe4fde30-image_c50cd05fa960.webp";
const studioImg = "/network-assets/network_561cef2a89a1c04a-image_f908458b81d1.webp";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpDown, Ban, BarChart3, BookOpen, Bookmark, Camera, Check, ChevronLeft, ChevronRight, Code, Copy, Download, Dumbbell, Flame, Gamepad2, GraduationCap, Home, Inbox, Flag, LayoutGrid, Lightbulb, Link2, LogOut, Megaphone, Menu, MessageCircle, MoreHorizontal, MoreVertical, Music, Pencil, PenTool, Play, Plus, Rocket, Search, Settings, Share2, Sparkles, Sprout, Star, Trash2, TrendingUp, Upload, User, UserMinus, UserSearch, Users, Wallet, X, } from "lucide-react";










const TABS = [
    { id: "apps", label: "Apps", Icon: LayoutGrid },
    { id: "books", label: "Books", Icon: BookOpen },
    { id: "groups", label: "Groups", Icon: Users },
];
const SAMPLE_APPS = [
    { name: "Repair Tracker", views: "12.4K", bg: "linear-gradient(150deg,#fe2c55,#7a1030 70%)", mark: "RT" },
    { name: "Inventory Pro", views: "8.1K", bg: "linear-gradient(150deg,#25c4ee,#0b3d66 75%)", mark: "IP" },
    { name: "Scorptec POS", views: "21.7K", bg: "linear-gradient(150deg,#8b5cf6,#2e1065 75%)", mark: "POS" },
    { name: "Build Configurator", views: "5.3K", bg: "linear-gradient(150deg,#f59e0b,#7c2d12 78%)", mark: "BC" },
    { name: "Warranty Vault", views: "3.9K", bg: "linear-gradient(150deg,#10b981,#064e3b 78%)", mark: "WV" },
    { name: "Quote Builder", views: "6.6K", bg: "linear-gradient(150deg,#ec4899,#500f36 78%)", mark: "QB" },
];
const SAMPLE_BOOKS = [
    { name: "PC Repair Basics", views: "4.2K", bg: "linear-gradient(160deg,#1e3a8a,#0a1128 80%)" },
    { name: "Building a PC Shop", views: "9.8K", bg: "linear-gradient(160deg,#7f1d1d,#1c0505 82%)" },
    { name: "Hardware Guide 2026", views: "15.1K", bg: "linear-gradient(160deg,#065f46,#02120c 82%)" },
    { name: "Troubleshooting 101", views: "2.7K", bg: "linear-gradient(160deg,#6d28d9,#180a33 82%)" },
    { name: "Retail Playbook", views: "6.0K", bg: "linear-gradient(160deg,#b45309,#2a1503 82%)" },
    { name: "Upgrade Handbook", views: "3.4K", bg: "linear-gradient(160deg,#0e7490,#04222b 82%)" },
];
const NETWORKED_ACCOUNTS = [
    { name: "TaskNova", handle: "@tasknova", category: "Productivity & Teams", initials: "TN", bg: "linear-gradient(140deg,#5b2333,#2a2a33 80%)" },
    { name: "Mkate", handle: "@mkate_foods", category: "Food & Bakery", initials: "MK", bg: "linear-gradient(140deg,#5a3d1e,#2a2a33 80%)" },
    { name: "Nairobi Tech Hub", handle: "@nairobi_tech", category: "Technology", initials: "NT", bg: "linear-gradient(140deg,#173f4d,#2a2a33 80%)" },
    { name: "CodeCraft KE", handle: "@codecraft_ke", category: "Software", initials: "CC", bg: "linear-gradient(140deg,#2e2a5a,#2a2a33 80%)" },
    { name: "ByteWorks", handle: "@byteworks", category: "IT Services", initials: "BW", bg: "linear-gradient(140deg,#1e4d3a,#2a2a33 80%)" },
];
const SUGGESTED_ACCOUNTS = [
    { name: "AgriDrone KE", handle: "@agridrone_ke", category: "AgTech", initials: "AD", bg: "linear-gradient(140deg,#3d4d1e,#2a2a33 80%)" },
    { name: "Savanna Labs", handle: "@savanna_labs", category: "Innovation", initials: "SL", bg: "linear-gradient(140deg,#5a4a1e,#2a2a33 80%)" },
    { name: "PixelForge", handle: "@pixelforge", category: "Design & Media", initials: "PF", bg: "linear-gradient(140deg,#4d1e4a,#2a2a33 80%)" },
    { name: "CloudNest KE", handle: "@cloudnest_ke", category: "Cloud Services", initials: "CN", bg: "linear-gradient(140deg,#1e3a5a,#2a2a33 80%)" },
];
const DRAWER_EXPLORE = [
    { label: "Home", Icon: Home },
    { label: "Find'em", Icon: UserSearch },
    { label: "Ebooku", Icon: BookOpen },
    { label: "Suggy", Icon: Lightbulb },
    { label: "De-Course", Icon: GraduationCap },
    { label: "Apps", Icon: LayoutGrid },
];
const DRAWER_WORK = [
    { label: "My apps", Icon: BarChart3 },
    { label: "Earnings", Icon: Wallet },
    { label: "Messages", Icon: MessageCircle },
    { label: "Inbox", Icon: Inbox },
];
const BOOKS = [
    {
        id: "company-builder",
        title: "The Company Builder",
        author: "Captain Levi",
        price: 7.99,
        cover: companyBuilderCover,
        tags: ["#startups", "#entrepreneurs", "#founders"],
        description: "Built for first-time entrepreneurs, aspiring business owners, and startup founders, The Company Builder offers an evidence-led way to turn an idea into a more durable business.",
        aboutMore: "It is written for builders at the very start — people with an idea, a small team, or a young company who want a clearer way to decide what to build, what to test, and what to leave alone. Rather than chasing hype, it leans on evidence: what has actually held up for other companies, and what tends to break first.",
        vibes: ["Practical", "Strategic", "Founder-focused"],
        summary: [
            "The Company Builder is a practical guide for first-time founders who want to turn an idea into a business that lasts. Instead of treating a startup as a leap of faith, it frames company-building as a sequence of decisions that can be tested against evidence — what customers actually do, what the numbers actually say, and where similar companies have stumbled before.",
            "The emphasis throughout is durability over speed for its own sake. It pushes founders to question their assumptions early, build systems that survive beyond their own effort, and make clearer calls when the information is incomplete — the normal condition of building something new.",
        ],
        takeaways: [
            "Treat the idea as a set of assumptions to test, not a promise to defend.",
            "Build systems early so the company does not depend on one person's effort.",
            "Use evidence from customers and numbers to decide what to do next.",
        ],
        hiddenRatingSum: 0,
        hiddenRatingCount: 0,
    },
    {
        id: "48-laws-of-influence",
        title: "48 Laws of Influence",
        author: "Captain Levi",
        price: 4.99,
        cover: lawsCover,
        tags: ["#psychology", "#laws", "#mindset", "#mentality"],
        description: "The 48 Laws of Influence is a field manual for understanding how power is really obtained, held, and lost.",
        aboutMore: "It is for readers who want to see the mechanics underneath status, persuasion, and control — founders, managers, and anyone who has to operate around people with more power than them. Read it as a map of how influence works, whether you plan to use it, defend against it, or simply stop being surprised by it.",
        vibes: ["Dark", "Strategic", "Power"],
        summary: [
            "48 Laws of Influence breaks power down into a set of laws — recurring patterns in how influence is won, kept, and lost. It treats power less as a personality trait and more as a game with observable rules: reputation, timing, perception, and the mistakes that quietly cost people their position.",
            "The tone is deliberately unsentimental. Each law is presented as something to recognise in real rooms and real organisations, so the reader can spot these moves being played — by others, or on themselves — and respond with a cooler head.",
        ],
        takeaways: [
            "Power follows patterns: reputation and perception often matter more than intent.",
            "Influence is usually lost through small, repeated mistakes, not one big fall.",
            "Recognising the move being played on you is the first defence against it.",
        ],
        hiddenRatingSum: 0,
        hiddenRatingCount: 0,
    },
    {
        id: "startup-playbook",
        title: "Startup Playbook",
        author: "Captain Levi",
        price: 0,
        cover: startupCover,
        tags: ["#startups"],
        description: "Basic introduction to startup concepts.",
        aboutMore: "It is made for complete beginners — anyone curious about startups who wants the core vocabulary and ideas explained plainly before going deeper. If terms like validation, runway, and product-market fit are still fuzzy, this is the short on-ramp.",
        vibes: ["Beginner-friendly", "Practical", "Quick read"],
        summary: [
            "Startup Playbook is a short, plain-language introduction to how startups work. It walks through the basic concepts a beginner meets first — what a startup actually is, how ideas get tested, and why young companies focus so much on finding customers who genuinely want the thing being built.",
            "Because it stays at the fundamentals, it works as a first read before heavier strategy books: enough structure to follow the conversation, without drowning a new founder in jargon.",
        ],
        takeaways: [
            "A startup is a search for a repeatable way to serve customers, not just a small company.",
            "Test the idea with real customers before building the full product.",
            "Learn the core terms early so deeper books and advice make sense.",
        ],
        hiddenRatingSum: 5,
        hiddenRatingCount: 1,
    },
];
const SEED_REVIEWS = [
    {
        key: "seed-your-company-builder",
        bookId: "company-builder",
        author: "You",
        date: "Dec 13, 2026",
        rating: 5,
        yours: true,
        seed: true,
    },
    {
        key: "seed-scorptec-company-builder",
        bookId: "company-builder",
        author: "Scorptec Comps",
        initials: "SC",
        date: "Dec 9, 2026",
        rating: 5,
        text: "Incredible insight in the book. At first I had doubts whether I should have bought the book or trade in my 0.01 lot size account, but ended up buying it! The insight I gained from it proves that knowledge can Outwit short term gratification.",
    },
];
const AUTHOR_BIO = "Ackerman Tzu is an entrepreneur, business strategist, and independent student of business history, leadership, corporate strategy, and organisational failure. Based in Kenya, he writes for builders who want to question assumptions, understand business systems, and make clearer decisions under uncertainty.";
const INTERESTS = [
    { id: "business-startups", name: "Business & Startups", tagline: "Build. Launch. Grow.", baseGroups: 1, Icon: Rocket, keywords: "business startup founder entrepreneur", baseGroup: { name: "Builders Circle", initials: "BC", sample: true } },
    { id: "trading-investing", name: "Trading & Investing", tagline: "Markets. Discipline. Risk.", baseGroups: 0, Icon: TrendingUp, keywords: "trading forex stocks investing markets" },
    { id: "tech-coding", name: "Tech & Coding", tagline: "Learn. Build. Ship.", baseGroups: 1, Icon: Code, keywords: "tech coding programming software developer", baseGroup: { name: "TaskNova", initials: "TN", sample: false } },
    { id: "content-creation", name: "Content Creation", tagline: "Publish. Audience. Grow.", baseGroups: 0, Icon: Play, keywords: "content creator video audience publish" },
    { id: "art-design", name: "Art & Design", tagline: "Make. Refine. Show.", baseGroups: 0, Icon: PenTool, keywords: "art design drawing creative" },
    { id: "music", name: "Music", tagline: "Create. Perform. Listen.", baseGroups: 0, Icon: Music, keywords: "music artist producer perform" },
    { id: "fitness-health", name: "Fitness & Health", tagline: "Train. Fuel. Recover.", baseGroups: 0, Icon: Dumbbell, keywords: "fitness health gym training" },
    { id: "books-learning", name: "Books & Learning", tagline: "Read. Study. Apply.", baseGroups: 0, Icon: BookOpen, keywords: "books reading learning study" },
    { id: "gaming", name: "Gaming", tagline: "Play. Compete. Connect.", baseGroups: 0, Icon: Gamepad2, keywords: "gaming games esports play" },
    { id: "marketing-growth", name: "Marketing & Growth", tagline: "Reach. Convert. Retain.", baseGroups: 0, Icon: Megaphone, keywords: "marketing growth ads sales" },
    { id: "personal-growth", name: "Personal Growth", tagline: "Focus. Habits. Progress.", baseGroups: 1, Icon: Sprout, keywords: "personal growth habits focus mindset discipline", baseGroup: { name: "Focus Club", initials: "FC", sample: true } },
    { id: "faith-purpose", name: "Faith & Purpose", tagline: "Believe. Serve. Grow.", baseGroups: 0, Icon: Flame, keywords: "faith purpose believe spiritual" },
];
const SUGGY_GROUPS = [
    "Tech & Coding",
    "Mapping Lab",
    "Builders Circle",
    "Content Creation",
    "Books & Learning",
];
const SIGNALS = [
    {
        id: "top-repositories",
        group: "Tech & Coding",
        groupInitials: "TC",
        author: "Captain Levi",
        authorInitials: "CL",
        timeLabel: "2h",
        hoursAgo: 2,
        initiallyJoined: true,
        initialVote: "up",
        baseUp: 15,
        baseDown: 2,
        title: "Top Repositories Trending Today",
        body: "Four repositories the group kept returning to this week. The runtime and the vector store are tied at the top, and both earned their place in our stack discussions — fast inference on modest hardware, and search that does not need a cluster to get started.",
        listRows: [
            { label: "fast-llm-runtime", meta: "24.8k stars" },
            { label: "vector-db-lite", meta: "24.8k stars" },
            { label: "rusty-cli", meta: "12.1k stars" },
            { label: "observability-kit", meta: "9.7k stars" },
        ],
        images: [{ src: repoDashboardImg, alt: "Dark repository dashboard with trending projects" }],
        tags: ["#github", "#opensource"],
        commentCount: 8,
        comments: [
            { author: "Scorptec Comps", initials: "SC", time: "1h", text: "vector-db-lite is the one I keep coming back to. Setup took minutes." },
            { author: "Mara Builds", initials: "MB", time: "44m", text: "rusty-cli replaced three scripts in our build already." },
            { author: "CodeCraft KE", initials: "CC", time: "20m", text: "Observability kit deserves more stars than that." },
        ],
        voters: ["CL", "SC", "MB", "CC"],
    },
    {
        id: "drone-mapping-test",
        group: "Mapping Lab",
        groupInitials: "ML",
        author: "SkyPilot",
        authorInitials: "SP",
        timeLabel: "5h",
        hoursAgo: 5,
        initiallyJoined: true,
        initialVote: null,
        baseUp: 10,
        baseDown: 2,
        title: "New drone mapping test",
        body: "First full mapping pass over the farm blocks is done. The grid overlay lined up cleanly and the waypoints held steady from take-off to landing, even with the crosswind picking up near the end. Swipe through the flight, the topo output, and the ground check.",
        images: [
            { src: droneFarmImg, alt: "Drone flying over farmland blocks" },
            { src: topoMapImg, alt: "Topographic map output from the mapping pass" },
            { src: surveyorImg, alt: "Surveyor checking points in the field" },
        ],
        tags: ["#drone", "#mapping"],
        commentCount: 5,
        comments: [
            { author: "Captain Levi", initials: "CL", time: "3h", text: "That grid alignment is clean. What altitude did you fly?" },
            { author: "AgriDrone KE", initials: "AD", time: "2h", text: "Waypoints holding in crosswind is the real test. Passed." },
        ],
        voters: ["SP", "CL", "AD", "SC"],
    },
    {
        id: "weekly-build-log",
        group: "Builders Circle",
        groupInitials: "BC",
        author: "Mara Builds",
        authorInitials: "MB",
        timeLabel: "8h",
        hoursAgo: 8,
        initiallyJoined: true,
        initialVote: null,
        baseUp: 21,
        baseDown: 3,
        title: "Weekly build log: ship one small thing",
        body: "Three small ships this week, and the rule held again: small shipped beats big planned. Nothing here took more than an afternoon, and every one of them is live for real users today.",
        listRows: [
            { label: "1. Receipt export for the POS", meta: "Shipped" },
            { label: "2. Warranty lookup by serial", meta: "Shipped" },
            { label: "3. Quote PDF in one tap", meta: "Shipped" },
        ],
        images: [],
        tags: ["#buildinpublic", "#startups"],
        commentCount: 12,
        comments: [
            { author: "Captain Levi", initials: "CL", time: "6h", text: "Small shipped beats big planned. Printing this one." },
            { author: "TaskNova", initials: "TN", time: "5h", text: "The warranty lookup alone saves our counter team an hour a day." },
            { author: "Nia Creates", initials: "NC", time: "2h", text: "One afternoon each? Teach the rest of us your scoping." },
        ],
        voters: ["MB", "CL", "TN", "NC"],
    },
    {
        id: "three-light-studio",
        group: "Content Creation",
        groupInitials: "CC",
        author: "Nia Creates",
        authorInitials: "NC",
        timeLabel: "1d",
        hoursAgo: 24,
        initiallyJoined: false,
        initialVote: null,
        baseUp: 17,
        baseDown: 3,
        title: "My 3 light studio setup",
        body: "The exact three-light setup I have used for every shoot this month: one key light camera-left, one fill low and soft, and one rim light behind for separation. No extra gear, no guesswork — the same marks on the floor every time.",
        images: [{ src: studioImg, alt: "Creator studio with a three light setup" }],
        tags: ["#contentcreator", "#studio"],
        commentCount: 6,
        comments: [
            { author: "PixelForge", initials: "PF", time: "20h", text: "Floor marks are the underrated part. Consistency wins." },
            { author: "Mara Builds", initials: "MB", time: "12h", text: "Tried the low fill today, skin tones finally behave." },
        ],
        voters: ["NC", "PF", "MB", "CL"],
    },
    {
        id: "48-laws-notes",
        group: "Books & Learning",
        groupInitials: "BL",
        author: "Reader KE",
        authorInitials: "RK",
        timeLabel: "2d",
        hoursAgo: 48,
        initiallyJoined: false,
        initialVote: null,
        baseUp: 9,
        baseDown: 1,
        title: "48 Laws discussion notes",
        body: "The three laws we argued about most: never outshine the master, conceal your intentions, and always say less than necessary. We agreed the third is the hardest to practise and the first is the easiest to misread — it is about reading the room, not shrinking yourself.",
        images: [],
        tags: ["#books", "#learning"],
        commentCount: 4,
        comments: [
            { author: "Captain Levi", initials: "CL", time: "1d", text: "Say less than necessary is a daily rep, not a switch." },
            { author: "Scorptec Comps", initials: "SC", time: "22h", text: "The reading-the-room framing finally made law one click." },
        ],
        voters: ["RK", "CL", "SC", "MB"],
    },
];
const groupInitials = (name) => name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("") || "G";
const NOTES = [
    { title: "Four screens, one phone", body: "The Scorptec Comps profile stays exactly as it was. Tap the three-lines icon: Home is the profile, Find'em is the interest finder, Ebooku is the book store, and Suggy is the new Signal Feed. Breadcrumbs and the drawer move between them; Suggy stays highlighted in the drawer while you are on Suggy screens." },
    { title: "Suggy: passed signals only", body: "Suggy showcases only signals that have already passed in their group at 80% or more. Every card carries its pass rate badge and the honeycomb Pass Meter — ten octagon segments filling past the dashed 80% marker — so the result is visible at a glance. The five sample signals are preview data." },
    { title: "Double-chevron votes", body: "No plain triangles: voting uses bold double chevrons inside octagon buttons, white-filled when selected, with the count beside the icon. Tap to vote, tap again to undo, tap the other side to switch. Counts, badge and meter update instantly — and if a vote drops a signal below 80%, it fades out of the showcase with a toast." },
    { title: "Tabs, search, detail", body: "Passed, My groups, Top rated and Newest really filter and sort, and search matches title, body, group, author and hashtags live. Tapping a card opens its detail with the full signal, voters, working votes and comments you can add to. The drone mapping card carries a swipeable three-image carousel with a fullscreen lightbox." },
    { title: "Suggest goes to the group", body: "The Suggest pill opens a composer — group, title, body, hashtags. Submitting sends the signal to that group for voting; it does not appear in the feed, because Suggy only showcases signals once they pass 80%." },
    { title: "Find'em: active first", body: "The three interests that already have groups lead as wide “Active in De'System” cards with an avatar stack and a live status line. Below, all twelve interests sit in a two-column grid you can reorder Active first or A–Z, and search matches name, tagline and keywords live." },
    { title: "No zeros, Be first", body: "An empty interest never shows a naked 0. Its tile says “Be first” over a faint spider web watermark, and its page invites you to be the first founder. Try creating a group in an empty interest like Trading & Investing and watch Be first turn into a live “1 group” — the new group joins the Active section too." },
    { title: "Counts and sample groups", body: "The count on each interest is treated as the number of groups inside it. TaskNova under Tech & Coding is real, from the profile; Builders Circle and Focus Club are sample preview groups, labelled as such. Groups you create are saved for everyone who opens the app." },
    { title: "Curated featured card", body: "Like a storefront collection, The Company Builder leads the list as “Featured in Ebooku” over a blurred cover backdrop with the small honeycomb fade — shown only while browsing unfiltered." },
    { title: "Search, filter, sort", body: "A prominent search bar matches title, author, tags and description live, with All / Free / Paid / Top rated chips and a sort control cycling Top rated and price both ways. Tag chips on a card filter by that tag." },
    { title: "Price and rating above the fold", body: "Book cards and the detail hero put cover, title, author, white stars and price up front. The rating summary taps through to Reviews, and a sticky bottom bar keeps price, Summary and Download always in reach." },
    { title: "Vibe chips, Summary not sample", body: "StoryGraph-style mood descriptors — Practical, Dark, Beginner-friendly — sit under the author to help readers choose. Nobody reads on the platform, so there is no sample or continue-reading: a Summary sheet with key takeaways does that job instead." },
    { title: "Network the author", body: "No follow button: the author card carries the charcoal spider-web Network button, swirling clockwise like the profile. Reviews, saved books, removed listings and networking are saved for everyone who opens the app." },
];
const RESEARCH_SOURCES = [
    { name: "Designing applications for online book shopping", href: "https://2grand.net/public/en/blogs/designing-applications-for-online-book-shopping" },
    { name: "Amazon Store & Detail Page", href: "https://kdp.amazon.com/en_US/help/topic/GUZR8PFPPVNYFTUN" },
    { name: "Apple Books, all new for iPhone and iPad, celebrates reading", href: "https://www.apple.com/newsroom/2018/06/apple-books-all-new-for-iphone-and-ipad-celebrates-reading" },
    { name: "Product Page Design Mobile: Above-the-Fold Guide", href: "https://www.floow.design/blog/product-detail-page-mobile" },
    { name: "StoryGraph is the Goodreads alternative worth switching to", href: "https://www.polygon.com/24026840/storygraph-goodreads-alternative-reading-book-tracking-app" },
    { name: "Amazon Product Page", href: "https://www.selfpublishingtitans.com/kdp-glossary/amazon-product-page" },
];
/* Saved state, shared by everyone who opens the app. Each change is one
   record: networked removals/additions, written reviews, deleted seed
   reviews, removed listings, saved (bookmarked) books, author network. */
const REMOVALS_COLLECTION = "networked_removals";
const ADDITIONS_COLLECTION = "networked_additions";
const REVIEWS_COLLECTION = "ebooku_reviews";
const REVIEW_DELETIONS_COLLECTION = "ebooku_review_deletions";
const REMOVED_BOOKS_COLLECTION = "ebooku_removed_listings";
const SAVED_BOOKS_COLLECTION = "ebooku_saved_books";
const AUTHOR_NETWORK_COLLECTION = "ebooku_author_network";
const FINDEM_GROUPS_COLLECTION = "findem_groups";
const SUGGY_VOTES_COLLECTION = "suggy_votes";
const SUGGY_JOINED_COLLECTION = "suggy_joined_groups";
const SUGGY_SAVED_COLLECTION = "suggy_saved_signals";
const SUGGY_COMMENTS_COLLECTION = "suggy_comments";
const SUGGY_SUGGESTIONS_COLLECTION = "suggy_suggestions";
async function recordsApi(action, args) {
    const response = await fetch("actions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, args }),
    });
    const payload = (await response.json().catch(() => null));
    if (!response.ok || !payload || payload.error) {
        throw new Error(typeof payload?.error === "string" ? payload.error : "Records request failed");
    }
    return payload.data;
}
const priceLabel = (book) => (book.price === 0 ? "Free" : `$${book.price.toFixed(2)}`);
const formatAverage = (avg) => (Number.isInteger(avg) ? String(avg) : avg.toFixed(1));
export default function App() {
    const [mode, setMode] = useState("current");
    const [tab, setTab] = useState("apps");
    const [screen, setScreen] = useState("profile");
    const [selectedBookId, setSelectedBookId] = useState(BOOKS[0].id);
    const [networked, setNetworked] = useState(false);
    const [sheet, setSheet] = useState(null);
    const [drawer, setDrawer] = useState("closed");
    const [drawerActive, setDrawerActive] = useState("Home");
    const [copied, setCopied] = useState(false);
    const [toast, setToast] = useState(null);
    const [accounts, setAccounts] = useState(NETWORKED_ACCOUNTS);
    const [suggested, setSuggested] = useState(SUGGESTED_ACCOUNTS);
    const [netQuery, setNetQuery] = useState("");
    const [removing, setRemoving] = useState(new Set());
    const [joining, setJoining] = useState(new Set());
    const [menuAccount, setMenuAccount] = useState(null);
    const [blockAccount, setBlockAccount] = useState(null);
    const [photoSheet, setPhotoSheet] = useState(null);
    const [avatarRemoved, setAvatarRemoved] = useState(false);
    const [bannerRemoved, setBannerRemoved] = useState(false);
    const [photoUndo, setPhotoUndo] = useState(null);
    const [undo, setUndo] = useState(null);
    const [undoBusy, setUndoBusy] = useState(false);
    /* Ebooku state */
    const [bookQuery, setBookQuery] = useState("");
    const [bookFilter, setBookFilter] = useState("all");
    const [sortMode, setSortMode] = useState("top");
    const [reviews, setReviews] = useState(SEED_REVIEWS);
    const [removedBookIds, setRemovedBookIds] = useState(new Set());
    const [savedBookIds, setSavedBookIds] = useState(new Set());
    const [authorNetworked, setAuthorNetworked] = useState(false);
    /* Find'em state */
    const [selectedInterestId, setSelectedInterestId] = useState(INTERESTS[0].id);
    const [findemQuery, setFindemQuery] = useState("");
    const [findemSort, setFindemSort] = useState("active");
    const [createdGroups, setCreatedGroups] = useState([]);
    const [createGroupSheet, setCreateGroupSheet] = useState(null);
    const [draftGroupName, setDraftGroupName] = useState("");
    const [draftInterestId, setDraftInterestId] = useState(INTERESTS[0].id);
    const [createGroupBusy, setCreateGroupBusy] = useState(false);
    /* Suggy state */
    const [suggyTab, setSuggyTab] = useState("passed");
    const [suggyQuery, setSuggyQuery] = useState("");
    const [selectedSignalId, setSelectedSignalId] = useState(SIGNALS[0].id);
    const [votes, setVotes] = useState(() => Object.fromEntries(SIGNALS.map((s) => [s.id, s.initialVote])));
    const [joinedGroups, setJoinedGroups] = useState(() => new Set(SIGNALS.filter((s) => s.initiallyJoined).map((s) => s.group)));
    const [savedSignalIds, setSavedSignalIds] = useState(new Set());
    const [addedComments, setAddedComments] = useState({});
    const [expandedSignals, setExpandedSignals] = useState(new Set());
    const [carouselIndex, setCarouselIndex] = useState({});
    const [lightbox, setLightbox] = useState(null);
    const [signalMenuId, setSignalMenuId] = useState(null);
    const [droppingIds, setDroppingIds] = useState(new Set());
    const [suggyBusy, setSuggyBusy] = useState(new Set());
    const [commentDraft, setCommentDraft] = useState("");
    const [commentBusy, setCommentBusy] = useState(false);
    const [suggestOpen, setSuggestOpen] = useState(false);
    const [suggestGroup, setSuggestGroup] = useState("");
    const [suggestTitle, setSuggestTitle] = useState("");
    const [suggestBody, setSuggestBody] = useState("");
    const [suggestTags, setSuggestTags] = useState("");
    const [suggestBusy, setSuggestBusy] = useState(false);
    const [summaryBookId, setSummaryBookId] = useState(null);
    const [removeBookId, setRemoveBookId] = useState(null);
    const [reviewBookId, setReviewBookId] = useState(null);
    const [draftRating, setDraftRating] = useState(0);
    const [draftText, setDraftText] = useState("");
    const [reviewBusy, setReviewBusy] = useState(false);
    const [aboutExpanded, setAboutExpanded] = useState(false);
    const [bookUndo, setBookUndo] = useState(null);
    const [bookUndoBusy, setBookUndoBusy] = useState(false);
    const [bookBusy, setBookBusy] = useState(new Set());
    const removalIds = useRef(new Map());
    const additionIds = useRef(new Map());
    const removedBookRecordIds = useRef(new Map());
    const savedBookRecordIds = useRef(new Map());
    const authorNetworkRecordId = useRef(null);
    const voteRecordIds = useRef(new Map());
    const joinedRecordIds = useRef(new Map());
    const savedSignalRecordIds = useRef(new Map());
    const scrollRef = useRef(null);
    const detailScrollRef = useRef(null);
    const interestScrollRef = useRef(null);
    const reviewsRef = useRef(null);
    const tabsRef = useRef(null);
    const toastTimer = useRef(undefined);
    const undoTimer = useRef(undefined);
    const drawerTimer = useRef(undefined);
    const photoUndoTimer = useRef(undefined);
    const bookUndoTimer = useRef(undefined);
    useEffect(() => () => {
        window.clearTimeout(toastTimer.current);
        window.clearTimeout(undoTimer.current);
        window.clearTimeout(drawerTimer.current);
        window.clearTimeout(photoUndoTimer.current);
        window.clearTimeout(bookUndoTimer.current);
    }, []);
    /* Load saved state on startup. If the records API is unavailable
       (build preview), keep the real starting data rather than crashing. */
    useEffect(() => {
        let cancelled = false;
        const collections = [
            REMOVALS_COLLECTION,
            ADDITIONS_COLLECTION,
            REVIEWS_COLLECTION,
            REVIEW_DELETIONS_COLLECTION,
            REMOVED_BOOKS_COLLECTION,
            SAVED_BOOKS_COLLECTION,
            AUTHOR_NETWORK_COLLECTION,
            FINDEM_GROUPS_COLLECTION,
            SUGGY_VOTES_COLLECTION,
            SUGGY_JOINED_COLLECTION,
            SUGGY_SAVED_COLLECTION,
            SUGGY_COMMENTS_COLLECTION,
        ];
        Promise.allSettled(collections.map((collection) => recordsApi("records.list", { collection }))).then((results) => {
            if (cancelled)
                return;
            const read = (i) => results[i].status === "fulfilled"
                ? (results[i].value?.records ?? [])
                : [];
            const [removals, additions, savedReviews, reviewDeletions, removedBooks, savedBooks, authorNet, findemGroups, suggyVotes, suggyJoined, suggySaved, suggyComments] = collections.map((_, i) => read(i));
            if (removals.length > 0 || additions.length > 0) {
                const removedHandles = new Set();
                for (const r of removals) {
                    if (typeof r.value?.handle === "string") {
                        removedHandles.add(r.value.handle);
                        removalIds.current.set(r.value.handle, r.id);
                    }
                }
                const addedHandles = [];
                for (const r of [...additions].sort((a, b) => String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")))) {
                    if (typeof r.value?.handle === "string" && !addedHandles.includes(r.value.handle)) {
                        addedHandles.push(r.value.handle);
                        additionIds.current.set(r.value.handle, r.id);
                    }
                }
                const joined = addedHandles
                    .map((h) => SUGGESTED_ACCOUNTS.find((a) => a.handle === h))
                    .filter((a) => !!a && !removedHandles.has(a.handle));
                setAccounts([
                    ...NETWORKED_ACCOUNTS.filter((a) => !removedHandles.has(a.handle)),
                    ...joined,
                ]);
                setSuggested(SUGGESTED_ACCOUNTS.filter((a) => !addedHandles.includes(a.handle) && !removedHandles.has(a.handle)));
            }
            if (savedReviews.length > 0 || reviewDeletions.length > 0) {
                const deletedSeedBooks = new Set(reviewDeletions
                    .map((r) => r.value?.bookId)
                    .filter((v) => typeof v === "string"));
                const written = [...savedReviews]
                    .sort((a, b) => String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")))
                    .filter((r) => typeof r.value?.bookId === "string" &&
                    BOOKS.some((b) => b.id === r.value.bookId) &&
                    typeof r.value?.rating === "number")
                    .map((r) => ({
                    key: `record-${r.id}`,
                    bookId: r.value.bookId,
                    author: "You",
                    date: "Today",
                    rating: Math.min(5, Math.max(1, Math.round(r.value.rating))),
                    text: typeof r.value.text === "string" && r.value.text ? r.value.text : undefined,
                    yours: true,
                    recordId: r.id,
                }));
                setReviews([
                    ...SEED_REVIEWS.filter((r) => !(r.seed && r.yours && deletedSeedBooks.has(r.bookId))),
                    ...written,
                ]);
            }
            if (removedBooks.length > 0) {
                const ids = new Set();
                for (const r of removedBooks) {
                    if (typeof r.value?.bookId === "string" && BOOKS.some((b) => b.id === r.value.bookId)) {
                        ids.add(r.value.bookId);
                        removedBookRecordIds.current.set(r.value.bookId, r.id);
                    }
                }
                setRemovedBookIds(ids);
            }
            if (savedBooks.length > 0) {
                const ids = new Set();
                for (const r of savedBooks) {
                    if (typeof r.value?.bookId === "string" && BOOKS.some((b) => b.id === r.value.bookId)) {
                        ids.add(r.value.bookId);
                        savedBookRecordIds.current.set(r.value.bookId, r.id);
                    }
                }
                setSavedBookIds(ids);
            }
            if (findemGroups.length > 0) {
                setCreatedGroups([...findemGroups]
                    .sort((a, b) => String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")))
                    .filter((r) => typeof r.value?.interestId === "string" &&
                    INTERESTS.some((i) => i.id === r.value.interestId) &&
                    typeof r.value?.name === "string" &&
                    r.value.name.trim().length > 0)
                    .map((r) => ({
                    key: `record-${r.id}`,
                    interestId: r.value.interestId,
                    name: r.value.name.trim(),
                    recordId: r.id,
                })));
            }
            if (suggyVotes.length > 0) {
                setVotes((prev) => {
                    const next = { ...prev };
                    for (const r of suggyVotes) {
                        if (typeof r.value?.signalId === "string" &&
                            SIGNALS.some((s) => s.id === r.value.signalId) &&
                            (r.value.vote === "up" || r.value.vote === "down")) {
                            next[r.value.signalId] = r.value.vote;
                            voteRecordIds.current.set(r.value.signalId, r.id);
                        }
                    }
                    return next;
                });
            }
            if (suggyJoined.length > 0) {
                setJoinedGroups((prev) => {
                    const next = new Set(prev);
                    for (const r of suggyJoined) {
                        if (typeof r.value?.group === "string" && SUGGY_GROUPS.includes(r.value.group)) {
                            next.add(r.value.group);
                            joinedRecordIds.current.set(r.value.group, r.id);
                        }
                    }
                    return next;
                });
            }
            if (suggySaved.length > 0) {
                const ids = new Set();
                for (const r of suggySaved) {
                    if (typeof r.value?.signalId === "string" && SIGNALS.some((s) => s.id === r.value.signalId)) {
                        ids.add(r.value.signalId);
                        savedSignalRecordIds.current.set(r.value.signalId, r.id);
                    }
                }
                setSavedSignalIds(ids);
            }
            if (suggyComments.length > 0) {
                const bySignal = {};
                for (const r of [...suggyComments].sort((a, b) => String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")))) {
                    if (typeof r.value?.signalId === "string" &&
                        SIGNALS.some((s) => s.id === r.value.signalId) &&
                        typeof r.value?.text === "string" &&
                        r.value.text.trim()) {
                        (bySignal[r.value.signalId] ??= []).push({ key: `record-${r.id}`, text: r.value.text });
                    }
                }
                setAddedComments(bySignal);
            }
            if (authorNet.length > 0) {
                authorNetworkRecordId.current = authorNet[0].id;
                setAuthorNetworked(true);
            }
        });
        return () => {
            cancelled = true;
        };
    }, []);
    const clearBookUndo = () => {
        setBookUndo(null);
        window.clearTimeout(bookUndoTimer.current);
    };
    const showToast = (msg) => {
        setPhotoUndo(null);
        window.clearTimeout(photoUndoTimer.current);
        clearBookUndo();
        setToast(msg);
        window.clearTimeout(toastTimer.current);
        toastTimer.current = window.setTimeout(() => setToast(null), 2400);
    };
    const armBookUndo = (next) => {
        setToast(null);
        setPhotoUndo(null);
        window.clearTimeout(photoUndoTimer.current);
        setUndo(null);
        window.clearTimeout(undoTimer.current);
        setBookUndo(next);
        window.clearTimeout(bookUndoTimer.current);
        bookUndoTimer.current = window.setTimeout(() => setBookUndo(null), 6000);
    };
    const openDrawer = () => {
        window.clearTimeout(drawerTimer.current);
        setDrawer("open");
    };
    const closeDrawer = () => {
        if (drawer !== "open")
            return;
        setDrawer("closing");
        window.clearTimeout(drawerTimer.current);
        drawerTimer.current = window.setTimeout(() => setDrawer("closed"), 280);
    };
    const goProfile = () => {
        setScreen("profile");
        setDrawerActive("Home");
    };
    const goEbooku = () => {
        setScreen("ebooku");
        setDrawerActive("Ebooku");
    };
    const goFindem = () => {
        setScreen("findem");
        setDrawerActive("Find'em");
    };
    const openInterest = (interestId) => {
        setSelectedInterestId(interestId);
        setScreen("interest");
        setDrawerActive("Find'em");
        requestAnimationFrame(() => interestScrollRef.current?.scrollTo({ top: 0 }));
    };
    const openCreateGroup = (interestId, fromInterest = false) => {
        setDraftGroupName("");
        setDraftInterestId(interestId ?? INTERESTS[0].id);
        setCreateGroupSheet({ fromInterest });
    };
    const submitCreateGroup = async () => {
        const name = draftGroupName.trim();
        const interest = INTERESTS.find((i) => i.id === draftInterestId);
        if (!name || !interest || createGroupBusy)
            return;
        setCreateGroupBusy(true);
        try {
            const record = (await recordsApi("records.create", {
                collection: FINDEM_GROUPS_COLLECTION,
                value: { interestId: interest.id, name },
                idempotency_key: `findem-group-${interest.id}-${Date.now()}`,
            }));
            setCreatedGroups((prev) => [
                ...prev,
                { key: `record-${record.id}`, interestId: interest.id, name, recordId: record.id },
            ]);
            const fromInterest = createGroupSheet?.fromInterest ?? false;
            setCreateGroupSheet(null);
            if (fromInterest)
                openInterest(interest.id);
            showToast(`Group created in ${interest.name}`);
        }
        catch {
            showToast("Couldn't create the group — try again");
        }
        setCreateGroupBusy(false);
    };
    const goSuggy = () => {
        setScreen("suggy");
        setDrawerActive("Suggy");
    };
    const openSignal = (signalId) => {
        setSelectedSignalId(signalId);
        setCommentDraft("");
        setSignalMenuId(null);
        setScreen("signal");
        setDrawerActive("Suggy");
    };
    const signalCounts = (signal, vote = votes[signal.id] ?? null) => {
        const up = signal.baseUp + (vote === "up" ? 1 : 0);
        const down = signal.baseDown + (vote === "down" ? 1 : 0);
        const rate = Math.round((up / (up + down)) * 100);
        return { up, down, rate, total: up + down };
    };
    const setSuggyBusyKey = (key, busy) => setSuggyBusy((prev) => {
        const next = new Set(prev);
        if (busy)
            next.add(key);
        else
            next.delete(key);
        return next;
    });
    const castVote = async (signal, tapped) => {
        const key = `vote-${signal.id}`;
        if (suggyBusy.has(key))
            return;
        const prevVote = votes[signal.id] ?? null;
        const nextVote = prevVote === tapped ? null : tapped;
        setVotes((prev) => ({ ...prev, [signal.id]: nextVote }));
        const { rate } = signalCounts(signal, nextVote);
        const dropped = rate < 80;
        if (dropped) {
            setDroppingIds((prev) => new Set(prev).add(signal.id));
            showToast("Dropped below 80%. Removed from showcase.");
            window.setTimeout(() => {
                setDroppingIds((prev) => {
                    const next = new Set(prev);
                    next.delete(signal.id);
                    return next;
                });
                setScreen((current) => (current === "signal" ? "suggy" : current));
            }, 550);
        }
        setSuggyBusyKey(key, true);
        try {
            const existingId = voteRecordIds.current.get(signal.id);
            if (nextVote === null) {
                if (existingId) {
                    await recordsApi("records.delete", { collection: SUGGY_VOTES_COLLECTION, id: existingId });
                    voteRecordIds.current.delete(signal.id);
                }
            }
            else if (existingId) {
                await recordsApi("records.replace", {
                    collection: SUGGY_VOTES_COLLECTION,
                    id: existingId,
                    value: { signalId: signal.id, vote: nextVote },
                });
            }
            else {
                const record = (await recordsApi("records.create", {
                    collection: SUGGY_VOTES_COLLECTION,
                    value: { signalId: signal.id, vote: nextVote },
                    idempotency_key: `suggy-vote-${signal.id}-${Date.now()}`,
                }));
                voteRecordIds.current.set(signal.id, record.id);
            }
        }
        catch {
            setVotes((prev) => ({ ...prev, [signal.id]: prevVote }));
            setDroppingIds((prev) => {
                const next = new Set(prev);
                next.delete(signal.id);
                return next;
            });
            showToast("Couldn't save your vote — try again");
        }
        setSuggyBusyKey(key, false);
    };
    const joinSignalGroup = async (signal) => {
        const key = `join-${signal.group}`;
        if (joinedGroups.has(signal.group) || suggyBusy.has(key))
            return;
        setJoinedGroups((prev) => new Set(prev).add(signal.group));
        setSuggyBusyKey(key, true);
        try {
            const record = (await recordsApi("records.create", {
                collection: SUGGY_JOINED_COLLECTION,
                value: { group: signal.group },
                idempotency_key: `suggy-join-${signal.group}-${Date.now()}`,
            }));
            joinedRecordIds.current.set(signal.group, record.id);
            showToast(`Joined ${signal.group}`);
        }
        catch {
            setJoinedGroups((prev) => {
                const next = new Set(prev);
                next.delete(signal.group);
                return next;
            });
            showToast(`Couldn't join ${signal.group} — try again`);
        }
        setSuggyBusyKey(key, false);
    };
    const toggleSavedSignal = async (signal) => {
        const key = `save-signal-${signal.id}`;
        if (suggyBusy.has(key))
            return;
        const wasSaved = savedSignalIds.has(signal.id);
        setSavedSignalIds((prev) => {
            const next = new Set(prev);
            if (wasSaved)
                next.delete(signal.id);
            else
                next.add(signal.id);
            return next;
        });
        setSuggyBusyKey(key, true);
        try {
            if (wasSaved) {
                const recordId = savedSignalRecordIds.current.get(signal.id);
                if (recordId) {
                    await recordsApi("records.delete", { collection: SUGGY_SAVED_COLLECTION, id: recordId });
                    savedSignalRecordIds.current.delete(signal.id);
                }
                showToast("Removed from saved");
            }
            else {
                const record = (await recordsApi("records.create", {
                    collection: SUGGY_SAVED_COLLECTION,
                    value: { signalId: signal.id, title: signal.title },
                    idempotency_key: `suggy-save-${signal.id}-${Date.now()}`,
                }));
                savedSignalRecordIds.current.set(signal.id, record.id);
                showToast("Signal saved");
            }
        }
        catch {
            setSavedSignalIds((prev) => {
                const next = new Set(prev);
                if (wasSaved)
                    next.add(signal.id);
                else
                    next.delete(signal.id);
                return next;
            });
            showToast("Couldn't update saved signals — try again");
        }
        setSuggyBusyKey(key, false);
    };
    const submitSignalComment = async (signal) => {
        const text = commentDraft.trim();
        if (!text || commentBusy)
            return;
        const tempKey = `temp-${Date.now()}`;
        setAddedComments((prev) => ({
            ...prev,
            [signal.id]: [...(prev[signal.id] ?? []), { key: tempKey, text }],
        }));
        setCommentDraft("");
        setCommentBusy(true);
        try {
            const record = (await recordsApi("records.create", {
                collection: SUGGY_COMMENTS_COLLECTION,
                value: { signalId: signal.id, text },
                idempotency_key: `suggy-comment-${signal.id}-${tempKey}`,
            }));
            setAddedComments((prev) => ({
                ...prev,
                [signal.id]: (prev[signal.id] ?? []).map((c) => c.key === tempKey ? { key: `record-${record.id}`, text } : c),
            }));
        }
        catch {
            setAddedComments((prev) => ({
                ...prev,
                [signal.id]: (prev[signal.id] ?? []).filter((c) => c.key !== tempKey),
            }));
            setCommentDraft(text);
            showToast("Couldn't post your comment — try again");
        }
        setCommentBusy(false);
    };
    const submitSuggestion = async () => {
        if (!suggestGroup || !suggestTitle.trim() || !suggestBody.trim() || suggestBusy)
            return;
        setSuggestBusy(true);
        try {
            await recordsApi("records.create", {
                collection: SUGGY_SUGGESTIONS_COLLECTION,
                value: {
                    group: suggestGroup,
                    title: suggestTitle.trim(),
                    body: suggestBody.trim(),
                    tags: suggestTags.trim(),
                },
                idempotency_key: `suggy-suggestion-${Date.now()}`,
            });
            const group = suggestGroup;
            setSuggestOpen(false);
            setSuggestGroup("");
            setSuggestTitle("");
            setSuggestBody("");
            setSuggestTags("");
            showToast(`Sent to ${group} for voting. It will appear here if it passes 80%.`);
        }
        catch {
            showToast("Couldn't send your suggestion — try again");
        }
        setSuggestBusy(false);
    };
    const copySignalLink = (signal) => {
        const ta = document.createElement("textarea");
        ta.value = signal.title;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand("copy");
        }
        catch {
            /* toast below still reflects the demo action */
        }
        document.body.removeChild(ta);
        showToast("Link copied");
    };
    const openBook = (bookId) => {
        setSelectedBookId(bookId);
        setAboutExpanded(false);
        setScreen("book");
        setDrawerActive("Ebooku");
        requestAnimationFrame(() => detailScrollRef.current?.scrollTo({ top: 0 }));
    };
    const selectDrawerItem = (label) => {
        closeDrawer();
        if (label === "Ebooku") {
            goEbooku();
        }
        else if (label === "Suggy") {
            goSuggy();
        }
        else if (label === "Find'em") {
            goFindem();
        }
        else if (label === "Home") {
            goProfile();
        }
        else {
            setDrawerActive(label);
            showToast(label);
        }
    };
    const demoDrawerAction = (label) => {
        closeDrawer();
        showToast(label);
    };
    const armUndo = (next) => {
        setPhotoUndo(null);
        window.clearTimeout(photoUndoTimer.current);
        clearBookUndo();
        setUndo(next);
        window.clearTimeout(undoTimer.current);
        undoTimer.current = window.setTimeout(() => setUndo(null), 4500);
    };
    const removePhoto = (kind) => {
        setPhotoSheet(null);
        if (kind === "profile")
            setAvatarRemoved(true);
        else
            setBannerRemoved(true);
        setToast(null);
        setUndo(null);
        window.clearTimeout(undoTimer.current);
        clearBookUndo();
        setPhotoUndo({
            kind,
            message: kind === "profile" ? "Profile photo removed" : "Banner photo removed",
        });
        window.clearTimeout(photoUndoTimer.current);
        photoUndoTimer.current = window.setTimeout(() => setPhotoUndo(null), 4500);
    };
    const undoPhotoRemoval = () => {
        if (!photoUndo)
            return;
        if (photoUndo.kind === "profile")
            setAvatarRemoved(false);
        else
            setBannerRemoved(false);
        setPhotoUndo(null);
        window.clearTimeout(photoUndoTimer.current);
    };
    const jumpToTab = (next) => {
        setTab(next);
        requestAnimationFrame(() => {
            const c = scrollRef.current;
            const t = tabsRef.current;
            if (c && t)
                c.scrollTo({ top: Math.max(0, t.offsetTop), behavior: "smooth" });
        });
    };
    const copyLink = () => {
        const ta = document.createElement("textarea");
        ta.value = "@scorptec_comps";
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand("copy");
        }
        catch {
            /* confirmation below still reflects the demo action */
        }
        document.body.removeChild(ta);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };
    const removeAccount = async (account, verb) => {
        if (removing.has(account.handle))
            return;
        const fromSuggested = SUGGESTED_ACCOUNTS.some((a) => a.handle === account.handle);
        const origIndex = accounts.findIndex((a) => a.handle === account.handle);
        setRemoving((prev) => new Set(prev).add(account.handle));
        const collapse = new Promise((resolve) => window.setTimeout(resolve, 300));
        let record;
        let additionDeleted = false;
        try {
            const additionId = additionIds.current.get(account.handle);
            if (fromSuggested && additionId) {
                await recordsApi("records.delete", {
                    collection: ADDITIONS_COLLECTION,
                    id: additionId,
                });
                additionDeleted = true;
                additionIds.current.delete(account.handle);
            }
            record = (await recordsApi("records.create", {
                collection: REMOVALS_COLLECTION,
                value: { handle: account.handle, name: account.name },
                idempotency_key: `remove-${account.handle}-${Date.now()}`,
            }));
        }
        catch {
            if (additionDeleted) {
                try {
                    const restored = (await recordsApi("records.create", {
                        collection: ADDITIONS_COLLECTION,
                        value: { handle: account.handle, name: account.name },
                        idempotency_key: `add-${account.handle}-${Date.now()}`,
                    }));
                    additionIds.current.set(account.handle, restored.id);
                }
                catch {
                    /* nothing more we can do; the row stays put either way */
                }
            }
            await collapse;
            setRemoving((prev) => {
                const next = new Set(prev);
                next.delete(account.handle);
                return next;
            });
            showToast(`Couldn't ${verb === "Blocked" ? "block" : "denetwork"} ${account.handle} — try again`);
            return;
        }
        removalIds.current.set(account.handle, record.id);
        await collapse;
        setAccounts((prev) => prev.filter((a) => a.handle !== account.handle));
        setRemoving((prev) => {
            const next = new Set(prev);
            next.delete(account.handle);
            return next;
        });
        armUndo({
            message: `${verb} ${account.handle}`,
            account,
            kind: "remove",
            origIndex,
            removalRecordId: record.id,
            fromSuggested,
        });
    };
    const networkAccount = async (account) => {
        if (joining.has(account.handle))
            return;
        const origIndex = suggested.findIndex((a) => a.handle === account.handle);
        setJoining((prev) => new Set(prev).add(account.handle));
        const collapse = new Promise((resolve) => window.setTimeout(resolve, 300));
        let record;
        try {
            record = (await recordsApi("records.create", {
                collection: ADDITIONS_COLLECTION,
                value: { handle: account.handle, name: account.name },
                idempotency_key: `add-${account.handle}-${Date.now()}`,
            }));
        }
        catch {
            await collapse;
            setJoining((prev) => {
                const next = new Set(prev);
                next.delete(account.handle);
                return next;
            });
            showToast(`Couldn't network with ${account.handle} — try again`);
            return;
        }
        additionIds.current.set(account.handle, record.id);
        await collapse;
        setSuggested((prev) => prev.filter((a) => a.handle !== account.handle));
        setAccounts((prev) => prev.some((a) => a.handle === account.handle) ? prev : [...prev, account]);
        setJoining((prev) => {
            const next = new Set(prev);
            next.delete(account.handle);
            return next;
        });
        armUndo({
            message: `Networked with ${account.handle}`,
            account,
            kind: "network",
            origIndex,
            additionRecordId: record.id,
            fromSuggested: true,
        });
    };
    const undoAction = async () => {
        if (!undo || undoBusy)
            return;
        const { account, kind, origIndex, removalRecordId, additionRecordId, fromSuggested } = undo;
        setUndoBusy(true);
        try {
            if (kind === "network") {
                if (additionRecordId) {
                    await recordsApi("records.delete", {
                        collection: ADDITIONS_COLLECTION,
                        id: additionRecordId,
                    });
                    additionIds.current.delete(account.handle);
                }
                setAccounts((prev) => prev.filter((a) => a.handle !== account.handle));
                setSuggested((prev) => {
                    if (prev.some((a) => a.handle === account.handle))
                        return prev;
                    const next = [...prev];
                    next.splice(Math.min(Math.max(origIndex, 0), next.length), 0, account);
                    return next;
                });
            }
            else {
                if (removalRecordId) {
                    await recordsApi("records.delete", {
                        collection: REMOVALS_COLLECTION,
                        id: removalRecordId,
                    });
                    removalIds.current.delete(account.handle);
                }
                if (fromSuggested) {
                    const restored = (await recordsApi("records.create", {
                        collection: ADDITIONS_COLLECTION,
                        value: { handle: account.handle, name: account.name },
                        idempotency_key: `add-${account.handle}-${Date.now()}`,
                    }));
                    additionIds.current.set(account.handle, restored.id);
                }
                setAccounts((prev) => {
                    if (prev.some((a) => a.handle === account.handle))
                        return prev;
                    const next = [...prev];
                    next.splice(Math.min(Math.max(origIndex, 0), next.length), 0, account);
                    return next;
                });
            }
        }
        catch {
            setUndoBusy(false);
            showToast(`Couldn't undo for ${account.handle} — try again`);
            return;
        }
        setUndoBusy(false);
        setUndo(null);
        window.clearTimeout(undoTimer.current);
    };
    /* ── Ebooku derived data ── */
    const bookReviews = (bookId) => reviews.filter((r) => r.bookId === bookId);
    const ratingStats = (book) => {
        const list = bookReviews(book.id);
        const count = book.hiddenRatingCount + list.length;
        const sum = book.hiddenRatingSum + list.reduce((acc, r) => acc + r.rating, 0);
        const distribution = [5, 4, 3, 2, 1].map((stars) => ({
            stars,
            count: list.filter((r) => r.rating === stars).length +
                (stars === 5 ? book.hiddenRatingCount : 0),
        }));
        return { count, average: count > 0 ? sum / count : 0, distribution };
    };
    const visibleBooks = BOOKS.filter((b) => !removedBookIds.has(b.id));
    const bookSearch = bookQuery.trim().toLowerCase().replace(/^#/, "");
    const filteredBooks = visibleBooks
        .filter((book) => {
        if (bookFilter === "free" && book.price !== 0)
            return false;
        if (bookFilter === "paid" && book.price === 0)
            return false;
        if (bookFilter === "top" && ratingStats(book).count === 0)
            return false;
        if (!bookSearch)
            return true;
        return [book.title, book.author, book.description, ...book.tags]
            .join(" ")
            .toLowerCase()
            .replace(/#/g, "")
            .includes(bookSearch);
    })
        .sort((a, b) => {
        if (sortMode === "priceAsc")
            return a.price - b.price || a.title.localeCompare(b.title);
        if (sortMode === "priceDesc")
            return b.price - a.price || a.title.localeCompare(b.title);
        const sa = ratingStats(a);
        const sb = ratingStats(b);
        return sb.average - sa.average || sb.count - sa.count || a.title.localeCompare(b.title);
    });
    const featuredBook = visibleBooks.find((b) => b.id === "company-builder");
    const showFeatured = bookFilter === "all" && !bookQuery.trim() && !!featuredBook;
    const selectedBook = BOOKS.find((b) => b.id === selectedBookId) ?? BOOKS[0];
    const summaryBook = BOOKS.find((b) => b.id === summaryBookId) ?? null;
    const removeBook = BOOKS.find((b) => b.id === removeBookId) ?? null;
    const reviewBook = BOOKS.find((b) => b.id === reviewBookId) ?? null;
    const sortLabels = {
        top: "Top rated",
        priceAsc: "Price: Low to high",
        priceDesc: "Price: High to low",
    };
    const cycleSort = () => setSortMode((prev) => prev === "top" ? "priceAsc" : prev === "priceAsc" ? "priceDesc" : "top");
    const setBusyKey = (key, busy) => setBookBusy((prev) => {
        const next = new Set(prev);
        if (busy)
            next.add(key);
        else
            next.delete(key);
        return next;
    });
    const toggleSavedBook = async (book) => {
        const key = `save-${book.id}`;
        if (bookBusy.has(key))
            return;
        setBusyKey(key, true);
        try {
            if (savedBookIds.has(book.id)) {
                const recordId = savedBookRecordIds.current.get(book.id);
                if (recordId) {
                    await recordsApi("records.delete", { collection: SAVED_BOOKS_COLLECTION, id: recordId });
                    savedBookRecordIds.current.delete(book.id);
                }
                setSavedBookIds((prev) => {
                    const next = new Set(prev);
                    next.delete(book.id);
                    return next;
                });
                showToast(`Removed “${book.title}” from saved`);
            }
            else {
                const record = (await recordsApi("records.create", {
                    collection: SAVED_BOOKS_COLLECTION,
                    value: { bookId: book.id, title: book.title },
                    idempotency_key: `save-book-${book.id}-${Date.now()}`,
                }));
                savedBookRecordIds.current.set(book.id, record.id);
                setSavedBookIds((prev) => new Set(prev).add(book.id));
                showToast(`Saved “${book.title}”`);
            }
        }
        catch {
            showToast(`Couldn't update saved books — try again`);
        }
        setBusyKey(key, false);
    };
    const toggleAuthorNetwork = async () => {
        const key = "author-network";
        if (bookBusy.has(key))
            return;
        setBusyKey(key, true);
        try {
            if (authorNetworked) {
                if (authorNetworkRecordId.current) {
                    await recordsApi("records.delete", {
                        collection: AUTHOR_NETWORK_COLLECTION,
                        id: authorNetworkRecordId.current,
                    });
                    authorNetworkRecordId.current = null;
                }
                setAuthorNetworked(false);
                showToast("Denetworked Captain Levi");
            }
            else {
                const record = (await recordsApi("records.create", {
                    collection: AUTHOR_NETWORK_COLLECTION,
                    value: { handle: "@captain_levi", name: "Captain Levi" },
                    idempotency_key: `author-network-${Date.now()}`,
                }));
                authorNetworkRecordId.current = record.id;
                setAuthorNetworked(true);
                showToast("Networked with Captain Levi");
            }
        }
        catch {
            showToast("Couldn't update networking — try again");
        }
        setBusyKey(key, false);
    };
    const confirmRemoveBook = async (book) => {
        const key = `remove-${book.id}`;
        if (bookBusy.has(key))
            return;
        setBusyKey(key, true);
        try {
            const record = (await recordsApi("records.create", {
                collection: REMOVED_BOOKS_COLLECTION,
                value: { bookId: book.id, title: book.title },
                idempotency_key: `remove-book-${book.id}-${Date.now()}`,
            }));
            removedBookRecordIds.current.set(book.id, record.id);
            setRemovedBookIds((prev) => new Set(prev).add(book.id));
            setRemoveBookId(null);
            goEbooku();
            armBookUndo({
                kind: "removeBook",
                message: `Removed “${book.title}”`,
                book,
                recordId: record.id,
            });
        }
        catch {
            showToast(`Couldn't remove “${book.title}” — try again`);
        }
        setBusyKey(key, false);
    };
    const deleteReview = async (review) => {
        const key = `delete-review-${review.key}`;
        if (bookBusy.has(key))
            return;
        const origIndex = reviews.findIndex((r) => r.key === review.key);
        setBusyKey(key, true);
        try {
            let deletionRecordId;
            if (review.recordId) {
                await recordsApi("records.delete", {
                    collection: REVIEWS_COLLECTION,
                    id: review.recordId,
                });
            }
            else if (review.seed) {
                const record = (await recordsApi("records.create", {
                    collection: REVIEW_DELETIONS_COLLECTION,
                    value: { bookId: review.bookId },
                    idempotency_key: `delete-seed-review-${review.bookId}-${Date.now()}`,
                }));
                deletionRecordId = record.id;
            }
            setReviews((prev) => prev.filter((r) => r.key !== review.key));
            armBookUndo({
                kind: "deleteReview",
                message: "Review deleted",
                review,
                origIndex,
                deletionRecordId,
            });
        }
        catch {
            showToast("Couldn't delete your review — try again");
        }
        setBusyKey(key, false);
    };
    const submitReview = async () => {
        if (!reviewBook || draftRating === 0 || reviewBusy)
            return;
        setReviewBusy(true);
        try {
            const record = (await recordsApi("records.create", {
                collection: REVIEWS_COLLECTION,
                value: { bookId: reviewBook.id, rating: draftRating, text: draftText.trim() },
                idempotency_key: `review-${reviewBook.id}-${Date.now()}`,
            }));
            setReviews((prev) => [
                ...prev,
                {
                    key: `record-${record.id}`,
                    bookId: reviewBook.id,
                    author: "You",
                    date: "Today",
                    rating: draftRating,
                    text: draftText.trim() || undefined,
                    yours: true,
                    recordId: record.id,
                },
            ]);
            setReviewBookId(null);
            showToast("Review posted");
        }
        catch {
            showToast("Couldn't post your review — try again");
        }
        setReviewBusy(false);
    };
    const undoBookAction = async () => {
        if (!bookUndo || bookUndoBusy)
            return;
        setBookUndoBusy(true);
        try {
            if (bookUndo.kind === "removeBook") {
                await recordsApi("records.delete", {
                    collection: REMOVED_BOOKS_COLLECTION,
                    id: bookUndo.recordId,
                });
                removedBookRecordIds.current.delete(bookUndo.book.id);
                setRemovedBookIds((prev) => {
                    const next = new Set(prev);
                    next.delete(bookUndo.book.id);
                    return next;
                });
            }
            else {
                const { review, origIndex, deletionRecordId } = bookUndo;
                let restored = review;
                if (deletionRecordId) {
                    await recordsApi("records.delete", {
                        collection: REVIEW_DELETIONS_COLLECTION,
                        id: deletionRecordId,
                    });
                }
                else if (review.recordId) {
                    const record = (await recordsApi("records.create", {
                        collection: REVIEWS_COLLECTION,
                        value: { bookId: review.bookId, rating: review.rating, text: review.text ?? "" },
                        idempotency_key: `review-${review.bookId}-${Date.now()}`,
                    }));
                    restored = { ...review, key: `record-${record.id}`, recordId: record.id };
                }
                setReviews((prev) => {
                    if (prev.some((r) => r.key === restored.key))
                        return prev;
                    const next = [...prev];
                    next.splice(Math.min(Math.max(origIndex, 0), next.length), 0, restored);
                    return next;
                });
            }
        }
        catch {
            setBookUndoBusy(false);
            showToast("Couldn't undo — try again");
            return;
        }
        setBookUndoBusy(false);
        clearBookUndo();
    };
    /* ── Find'em derived data ── */
    const interestGroupCount = (interest) => interest.baseGroups + createdGroups.filter((g) => g.interestId === interest.id).length;
    const groupCountLabel = (count) => `${count} group${count === 1 ? "" : "s"}`;
    const activeInterests = INTERESTS.filter((i) => interestGroupCount(i) > 0);
    const findemSearch = findemQuery.trim().toLowerCase();
    const findemSearching = findemSearch.length > 0;
    const gridInterests = INTERESTS.filter((i) => !findemSearching ||
        [i.name, i.tagline, i.keywords].join(" ").toLowerCase().includes(findemSearch)).sort((a, b) => findemSort === "az"
        ? a.name.localeCompare(b.name)
        : Number(interestGroupCount(b) > 0) - Number(interestGroupCount(a) > 0) ||
            INTERESTS.indexOf(a) - INTERESTS.indexOf(b));
    const selectedInterest = INTERESTS.find((i) => i.id === selectedInterestId) ?? INTERESTS[0];
    const selectedInterestCount = interestGroupCount(selectedInterest);
    const selectedInterestGroups = [
        ...(selectedInterest.baseGroup
            ? [{ key: `base-${selectedInterest.id}`, ...selectedInterest.baseGroup }]
            : []),
        ...createdGroups
            .filter((g) => g.interestId === selectedInterest.id)
            .map((g) => ({ key: g.key, name: g.name, initials: groupInitials(g.name), sample: false })),
    ];
    /* ── Suggy derived data ── */
    const suggySearch = suggyQuery.trim().toLowerCase().replace(/^#/, "");
    const suggySearching = suggySearch.length > 0;
    const visibleSignals = SIGNALS.filter((signal) => {
        const { rate } = signalCounts(signal);
        if (rate < 80 && !droppingIds.has(signal.id))
            return false;
        if (suggyTab === "myGroups" && !joinedGroups.has(signal.group))
            return false;
        if (!suggySearching)
            return true;
        return [signal.title, signal.body, signal.group, signal.author, ...signal.tags]
            .join(" ")
            .toLowerCase()
            .replace(/#/g, "")
            .includes(suggySearch);
    }).sort((a, b) => {
        if (suggyTab === "topRated") {
            const ca = signalCounts(a);
            const cb = signalCounts(b);
            return cb.rate - ca.rate || cb.total - ca.total;
        }
        if (suggyTab === "newest")
            return a.hoursAgo - b.hoursAgo;
        return SIGNALS.indexOf(a) - SIGNALS.indexOf(b);
    });
    const selectedSignal = SIGNALS.find((s) => s.id === selectedSignalId) ?? SIGNALS[0];
    const lightboxSignal = lightbox ? SIGNALS.find((s) => s.id === lightbox.signalId) ?? null : null;
    const signalCommentTotal = (signal) => signal.commentCount + (addedComments[signal.id]?.length ?? 0);
    const netSearch = netQuery.trim().toLowerCase();
    const searching = netSearch.length > 0;
    const matchesSearch = (a) => !searching ||
        [a.name, a.handle, a.category].some((f) => f.toLowerCase().includes(netSearch));
    const filteredAccounts = accounts.filter(matchesSearch);
    const filteredSuggested = suggested.filter(matchesSearch);
    const sample = mode === "sample";
    const stats = [
        { label: "Groups", value: 1, tab: "groups" },
        { label: "Apps", value: sample ? 6 : 0, tab: "apps" },
        { label: "Books", value: sample ? 6 : 0, tab: "books" },
    ];
    const tabIndex = TABS.findIndex((t) => t.id === tab);
    const toastBottom = screen === "book" ? "bottom-24" : "bottom-6";
    return (_jsxs("div", { "data-safe-area-inset-root": true, className: "h-[100dvh] overflow-x-clip bg-[var(--page)] text-[var(--ink)]", style: { boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }, children: [_jsxs("div", { "aria-hidden": true, className: "pointer-events-none fixed inset-0 hidden lg:block", children: [_jsx("div", { className: "absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-[#fe2c55] opacity-[0.10] blur-[120px]" }), _jsx("div", { className: "absolute right-[8%] top-10 h-80 w-80 rounded-full bg-[#25f4ee] opacity-[0.10] blur-[120px]" })] }), _jsxs("div", { className: "relative mx-auto flex h-full w-full max-w-6xl lg:items-stretch", children: [_jsxs("aside", { className: "no-scrollbar hidden w-[420px] shrink-0 flex-col overflow-y-auto px-10 py-10 lg:flex xl:px-14", children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("span", { className: "flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--accent)] text-lg font-extrabold leading-none text-white", children: "%" }), _jsx("span", { className: "text-sm font-bold tracking-wide", children: "De\u2019System" })] }), _jsxs("h1", { className: "mt-7 text-[clamp(2rem,3.4vw,2.9rem)] font-extrabold leading-[1.08] tracking-tight", children: ["De\u2019System profile,", _jsx("br", {}), "Ebooku, Find\u2019em & Suggy"] }), _jsx("p", { className: "mt-4 max-w-sm text-[15px] leading-relaxed text-[var(--muted)]", children: "The Scorptec Comps profile in TikTok\u2019s dark palette, with the Ebooku book store, the redesigned Find\u2019em interest finder and the Suggy Signal Feed behind the drawer \u2014 passed group signals only, double-chevron votes, honeycomb Pass Meters \u2014 all in this project\u2019s charcoal, silver and honeycomb style." }), _jsx("ol", { className: "mt-6 space-y-3", children: NOTES.map((n, i) => (_jsxs("li", { className: "flex gap-4", children: [_jsx("span", { className: "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--line-strong)] text-[11px] font-bold text-[var(--muted)]", children: i + 1 }), _jsxs("div", { children: [_jsx("p", { className: "text-sm font-bold", children: n.title }), _jsx("p", { className: "mt-0.5 max-w-sm text-[13px] leading-relaxed text-[var(--muted)]", children: n.body })] })] }, n.title))) }), _jsx("p", { className: "mt-6 text-xs leading-relaxed text-[var(--faint)]", children: "Use the content toggle above the phone to preview the profile grid with sample content \u2014 the default view uses the profile\u2019s real data." }), _jsxs("div", { className: "mt-6 border-t border-[var(--line)] pt-4", children: [_jsx("p", { className: "text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--faint)]", children: "Research sources" }), _jsx("ul", { className: "mt-2.5 space-y-1.5", children: RESEARCH_SOURCES.map((source) => (_jsx("li", { children: _jsx("a", { href: source.href, target: "_blank", rel: "noopener", className: "text-[12.5px] font-medium leading-snug text-[var(--muted)] underline decoration-white/20 underline-offset-2 hover:text-white", children: source.name }) }, source.href))) })] })] }), _jsxs("main", { className: "flex min-h-0 min-w-0 flex-1 flex-col items-center", children: [_jsx("div", { className: "flex shrink-0 flex-wrap items-center justify-center gap-2 px-3 py-2.5 sm:py-4", children: _jsx("div", { className: "flex items-center gap-1 rounded-full border border-[var(--toggle-border)] bg-[var(--toggle-bg)] p-1", children: [
                                        { id: "current", label: "Current data" },
                                        { id: "sample", label: "With content (sample)" },
                                    ].map((o) => (_jsx("button", { type: "button", onClick: () => setMode(o.id), "aria-pressed": mode === o.id, className: `whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold ${mode === o.id
                                            ? "bg-[var(--toggle-active-bg)] text-[var(--toggle-active-ink)]"
                                            : "text-[var(--muted)] hover:text-[var(--ink)]"}`, children: o.label }, o.id))) }) }), _jsxs("a", { href: RESEARCH_SOURCES[0].href, target: "_blank", rel: "noopener", className: "shrink-0 px-4 pb-2 text-center text-[11px] font-medium leading-snug text-[var(--faint)] underline decoration-white/20 underline-offset-2 hover:text-white sm:pb-3", children: ["Research: ", RESEARCH_SOURCES[0].name] }), _jsx("div", { className: "flex min-h-0 w-full flex-1 justify-center sm:pb-6 lg:pb-8", children: _jsxs("div", { className: "relative h-full w-full max-w-[390px] overflow-hidden bg-[var(--phone)] text-[var(--ink)] sm:rounded-[44px] sm:border sm:border-[var(--frame-border)]", style: { boxShadow: "var(--frame-shadow)" }, children: [_jsxs("div", { ref: scrollRef, className: `no-scrollbar h-full overflow-y-auto pb-12 ${screen === "profile" ? "" : "hidden"}`, children: [_jsxs("div", { className: "relative h-[200px] overflow-hidden", children: [bannerRemoved ? (_jsx("div", { "aria-hidden": true, className: "absolute inset-0", style: { background: "linear-gradient(155deg,#2e2e34 0%,#17171b 55%,#000000 100%)" } })) : (_jsx("img", { src: bannerUrl, alt: "Laptop with glowing circuit traces", className: "absolute inset-0 h-full w-full object-cover object-center" })), _jsx(CameraEditButton, { label: "Edit banner photo", size: 36, glyph: 19, className: "absolute bottom-[83px] right-3 z-10", onClick: () => setPhotoSheet("banner") }), _jsx("div", { "aria-hidden": true, className: "absolute inset-x-0 top-0 h-20", style: { background: "linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0))" } }), _jsx(HoneycombFade, {}), _jsxs("div", { className: "relative z-10 flex h-[52px] items-center justify-between px-3 text-white", children: [_jsx("button", { type: "button", "aria-label": "Open menu", onClick: openDrawer, className: "flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm active:bg-black/55", children: _jsx(Menu, { size: 21, strokeWidth: 2.1 }) }), _jsx("button", { type: "button", "aria-label": "Share profile", onClick: () => setSheet("share"), className: "flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm active:bg-black/55", children: _jsx(Share2, { size: 20, strokeWidth: 2.1 }) })] })] }), _jsxs("div", { className: "relative z-10 -mt-[52px] flex flex-col items-center px-6", children: [_jsxs("div", { className: "relative", style: { filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.18))" }, children: [_jsx("div", { className: "octagon flex h-[104px] w-[104px] items-center justify-center bg-[var(--avatar-halo)]", children: _jsx("div", { className: "octagon h-24 w-24 overflow-hidden bg-black", children: avatarRemoved ? (_jsx("div", { className: "flex h-full w-full items-center justify-center text-[30px] font-extrabold tracking-tight text-white", style: { background: "linear-gradient(150deg,#3a3a41 0%,#1c1c21 60%,#101013 100%)" }, children: "SC" })) : (_jsx("img", { src: avatarUrl, alt: "Scorptec Comps", className: "h-full w-full scale-[1.18] object-cover" })) }) }), _jsx(CameraEditButton, { label: "Edit profile photo", size: 32, glyph: 17, className: "absolute -bottom-[2px] -right-[2px] z-10", onClick: () => setPhotoSheet("profile") })] }), _jsx("h2", { className: "mt-3 whitespace-nowrap text-[29px] font-extrabold leading-tight tracking-tight", children: "Scorptec Comps" }), _jsx("p", { className: "mt-0.5 text-[14px] font-medium text-[var(--muted)]", children: "@scorptec_comps" }), _jsx("p", { className: "mt-2.5 rounded-full bg-[var(--chip)] px-3 py-1 text-[11.5px] font-semibold text-[var(--chip-ink)]", children: "Business & Startups" })] }), _jsx("div", { className: "mx-auto mt-5 grid w-full max-w-[320px] grid-cols-3", children: stats.map((s) => (_jsxs("button", { type: "button", onClick: () => jumpToTab(s.tab), className: "flex flex-col items-center py-1 active:opacity-60", children: [_jsx("span", { className: "text-[19px] font-extrabold leading-tight", children: s.value }), _jsx("span", { className: "text-[12.5px] font-medium text-[var(--muted)]", children: s.label })] }, s.label))) }), _jsxs("div", { className: "mt-4 flex items-stretch gap-1.5 px-6", children: [_jsxs("button", { type: "button", onClick: () => setNetworked((n) => !n), "aria-pressed": networked, className: "relative h-11 flex-[1.35] overflow-hidden rounded-[13px] text-[15px] font-bold text-white active:brightness-125", children: [_jsx("span", { "aria-hidden": true, className: `network-swirl ${networked ? "network-swirl-calm" : ""}` }), _jsx("span", { "aria-hidden": true, className: "absolute inset-[1.5px] overflow-hidden rounded-[11.5px] bg-[#1c1c21]", children: _jsx(NetworkWeb, {}) }), _jsxs("span", { className: "relative z-10 flex h-full items-center justify-center gap-1.5", children: [networked && _jsx(Check, { size: 16, strokeWidth: 3 }), networked ? "Networked" : "Network"] })] }), _jsxs("button", { type: "button", onClick: () => showToast("Messaging is a demo action"), className: "flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[13px] bg-[var(--btn)] text-[15px] font-bold text-[var(--ink)] active:bg-[var(--btn-active)]", children: [_jsx(MessageCircle, { size: 18, strokeWidth: 2.2 }), "Message"] }), _jsxs("button", { type: "button", "aria-label": `Networked with ${accounts.length} accounts`, onClick: () => {
                                                                setNetQuery("");
                                                                setSheet("networked");
                                                            }, className: "flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[13px] border border-white/25 bg-[#1c1c21] px-3.5 text-[15px] font-bold text-white transition hover:border-white/45 hover:bg-[#26262d] active:bg-[#32323a]", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex", children: _jsx(SpiderWebIcon, { size: 21 }) }), accounts.length] })] }), _jsxs("div", { className: "px-8 pt-4 text-center", children: [_jsx("p", { className: "text-[14.5px] font-medium leading-snug", children: "I love Computers \uD83D\uDCBB\u2764\uFE0F" }), _jsx("p", { className: "mt-1 text-[14px] leading-snug text-[var(--ink-soft)]", children: "\uD83C\uDFAF Elevate My Scorptec Company into greater heights." })] }), _jsx("div", { className: "no-scrollbar mt-4 overflow-x-auto", children: _jsxs("div", { className: "mx-auto flex w-max max-w-none items-center gap-2 px-4", children: [_jsx("button", { type: "button", onClick: () => jumpToTab("groups"), className: "flex shrink-0 items-center rounded-full bg-[var(--chip)] px-3 py-1.5 text-[12px] font-semibold text-[var(--chip-ink)] active:bg-[var(--btn-active)]", children: "TaskNova" }), _jsx("span", { className: "shrink-0 rounded-full bg-[var(--chip)] px-3 py-1.5 text-[12px] font-semibold text-[var(--chip-ink)]", children: "Business & Startups" })] }) }), _jsx("div", { ref: tabsRef, className: "sticky top-0 z-20 mt-4 border-b border-[var(--line)] bg-[var(--phone)]", children: _jsxs("div", { className: "relative grid grid-cols-3", children: [TABS.map(({ id, label, Icon }) => (_jsxs("button", { type: "button", onClick: () => setTab(id), "aria-pressed": tab === id, "aria-label": label, className: `flex flex-col items-center gap-0.5 pb-2 pt-2.5 ${tab === id ? "text-[var(--ink)]" : "text-[var(--tab-inactive)]"}`, children: [_jsx(Icon, { size: 22, strokeWidth: tab === id ? 2.4 : 2 }), _jsx("span", { className: "text-[10.5px] font-semibold", children: label })] }, id))), _jsx("span", { "aria-hidden": true, className: "absolute bottom-0 left-0 h-[2.5px] w-1/3 transition-transform duration-300 ease-out", style: { transform: `translateX(${tabIndex * 100}%)` }, children: _jsx("span", { className: "mx-auto block h-full w-10 bg-[var(--ink)]" }) })] }) }), _jsxs("div", { className: "anim-tab", children: [tab === "apps" && (_jsxs("section", { children: [sample && (_jsxs("div", { className: "flex items-center justify-between px-4 pb-2 pt-3", children: [_jsx("h2", { className: "text-[14px] font-bold", children: "Apps" }), _jsx("button", { type: "button", onClick: () => showToast("All apps is a demo action"), className: "text-[13px] font-semibold text-[var(--muted)]", children: "All apps \u203A" })] })), sample ? (_jsx("div", { className: "grid grid-cols-3 gap-[2px]", children: SAMPLE_APPS.map((a) => (_jsxs("button", { type: "button", onClick: () => showToast(`“${a.name}” is a sample tile`), className: "relative aspect-[3/4] overflow-hidden text-left", style: { background: a.bg }, children: [_jsx("span", { className: "absolute inset-0 flex items-center justify-center text-[26px] font-extrabold tracking-tight text-white/90", children: a.mark }), _jsxs("span", { className: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 pb-1.5 pt-6", children: [_jsx("span", { className: "block truncate text-[11px] font-bold leading-tight text-white", children: a.name }), _jsxs("span", { className: "mt-0.5 flex items-center gap-1 text-[10.5px] font-semibold text-white/85", children: [_jsx(Play, { size: 10, className: "fill-white" }), " ", a.views] })] })] }, a.name))) })) : (_jsx(EmptyTab, { Icon: LayoutGrid, cardTitle: "Upload your first app", cardSubtitle: "Showcase it on your profile", cardAction: "Upload", emptyTitle: "No apps yet", emptySubtitle: "Apps you upload will appear here.", onCard: () => showToast("Upload your first app") }))] })), tab === "books" && (_jsxs("section", { children: [sample && (_jsxs("div", { className: "flex items-center justify-between px-4 pb-2 pt-3", children: [_jsx("h2", { className: "text-[14px] font-bold", children: "Books" }), _jsx("button", { type: "button", onClick: () => showToast("All books is a demo action"), className: "text-[13px] font-semibold text-[var(--muted)]", children: "All books \u203A" })] })), sample ? (_jsx("div", { className: "grid grid-cols-3 gap-[2px]", children: SAMPLE_BOOKS.map((b) => (_jsxs("button", { type: "button", onClick: () => showToast(`“${b.name}” is a sample tile`), className: "relative aspect-[3/4] overflow-hidden text-left", style: { background: b.bg }, children: [_jsx("span", { "aria-hidden": true, className: "absolute inset-y-0 left-[7px] w-px bg-white/25" }), _jsxs("span", { className: "absolute inset-x-0 top-0 px-3.5 pt-3", children: [_jsx(BookOpen, { size: 15, className: "text-white/70" }), _jsx("span", { className: "mt-2 block text-[12.5px] font-extrabold leading-tight text-white [overflow-wrap:anywhere]", children: b.name }), _jsx("span", { className: "mt-1 block text-[9.5px] font-semibold uppercase tracking-wider text-white/60", children: "Scorptec Comps" })] }), _jsxs("span", { className: "absolute bottom-1.5 left-2 flex items-center gap-1 text-[10.5px] font-semibold text-white/85", children: [_jsx(Play, { size: 10, className: "fill-white" }), " ", b.views] })] }, b.name))) })) : (_jsx(EmptyTab, { Icon: BookOpen, cardTitle: "Upload your first book", cardSubtitle: "Publish it for readers in your network", cardAction: "Upload", emptyTitle: "No books yet", emptySubtitle: "Books you upload will appear here.", onCard: () => showToast("Upload your first book") }))] })), tab === "groups" && (_jsx("section", { className: "px-4 pt-2", children: _jsxs("button", { type: "button", onClick: () => showToast("Opening TaskNova is a demo action"), className: "flex w-full items-center gap-3 py-3 text-left active:opacity-70", children: [_jsx("span", { className: "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-[16px] font-extrabold text-white", style: { background: "linear-gradient(140deg,#fe2c55,#25c4ee)" }, children: "TN" }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[15.5px] font-bold", children: "TaskNova" }), _jsx("span", { className: "mt-0.5 block text-[13px] text-[var(--muted)]", children: "Group" })] }), _jsx("span", { className: "shrink-0 rounded-[4px] bg-[var(--btn)] px-5 py-2 text-[13.5px] font-bold text-[var(--ink)]", children: "View" })] }) }))] }, `${tab}-${mode}`)] }), _jsxs("div", { className: `no-scrollbar h-full overflow-y-auto pb-10 ${screen === "ebooku" ? "" : "hidden"}`, children: [_jsx("div", { className: "flex h-[52px] items-center px-3", children: _jsx("button", { type: "button", "aria-label": "Open menu", onClick: openDrawer, className: "flex h-9 w-9 items-center justify-center rounded-full text-white active:bg-white/10", children: _jsx(Menu, { size: 21, strokeWidth: 2.1 }) }) }), _jsxs("div", { className: "px-4", children: [_jsxs("nav", { "aria-label": "Breadcrumb", className: "flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)]", children: [_jsx("button", { type: "button", onClick: goProfile, className: "active:text-white", children: "Home" }), _jsx(ChevronRight, { size: 14, className: "text-[var(--faint)]" }), _jsx("span", { className: "text-white", children: "Ebooku" })] }), _jsxs("div", { className: "mt-2.5 flex items-start justify-between gap-3", children: [_jsx("h2", { className: "text-[34px] font-extrabold leading-none tracking-tight", children: "Ebooku" }), _jsxs("button", { type: "button", onClick: () => showToast("Upload a book"), className: "flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13.5px] font-bold text-black active:bg-[#d9d9de]", children: [_jsx(Upload, { size: 15, strokeWidth: 2.4 }), "Upload"] })] }), _jsx("p", { className: "mt-2 max-w-[290px] text-[14px] leading-snug text-[var(--muted)]", children: "Books from members. Free or paid. Read and review." }), _jsxs("div", { className: "mt-4 flex h-11 items-center gap-2.5 rounded-[13px] border border-white/10 bg-[#17171b] px-3.5", children: [_jsx(Search, { size: 18, strokeWidth: 2.2, className: "shrink-0 text-[var(--muted)]" }), _jsx("input", { type: "text", value: bookQuery, onChange: (e) => setBookQuery(e.target.value), placeholder: "Search title, author, or tag", "aria-label": "Search title, author, or tag", className: "min-w-0 flex-1 bg-transparent text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), bookQuery && (_jsx("button", { type: "button", "aria-label": "Clear search", onClick: () => setBookQuery(""), className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--muted)] active:bg-white/20", children: _jsx(X, { size: 14, strokeWidth: 2.6 }) }))] }), _jsxs("div", { className: "mt-3 flex items-center gap-2", children: [[
                                                                    { id: "all", label: "All" },
                                                                    { id: "free", label: "Free" },
                                                                    { id: "paid", label: "Paid" },
                                                                    { id: "top", label: "Top rated" },
                                                                ].map((f) => (_jsx("button", { type: "button", onClick: () => setBookFilter(f.id), "aria-pressed": bookFilter === f.id, className: `shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-[12.5px] font-bold ${bookFilter === f.id
                                                                        ? "bg-white text-black"
                                                                        : "border border-white/15 bg-[#141416] text-[#d8d8de] active:bg-[#222228]"}`, children: f.label }, f.id))), _jsxs("button", { type: "button", onClick: cycleSort, "aria-label": `Sort: ${sortLabels[sortMode]}. Tap to change sort`, className: "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-[rgba(212,212,222,0.35)] bg-[#1c1c21] px-2 py-2 text-[11.5px] font-bold text-white active:bg-[#26262d]", children: [_jsx(ArrowUpDown, { size: 13, strokeWidth: 2.4, className: "shrink-0" }), _jsx("span", { className: "truncate", children: sortLabels[sortMode] })] })] }), showFeatured && featuredBook && (_jsxs("article", { onClick: () => openBook(featuredBook.id), className: "relative mt-4 cursor-pointer overflow-hidden rounded-[16px] border border-[rgba(212,212,222,0.22)] bg-[#141416]", children: [_jsx("img", { src: featuredBook.cover, alt: "", "aria-hidden": true, className: "absolute inset-0 h-full w-full scale-150 object-cover opacity-35 blur-2xl" }), _jsx("div", { "aria-hidden": true, className: "absolute inset-0 bg-black/45" }), _jsx(HoneycombFade, {}), _jsxs("div", { className: "relative z-10 p-4", children: [_jsxs("div", { className: "flex gap-4", children: [_jsx(BookCover, { book: featuredBook, className: "h-[128px] w-[92px]" }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("p", { className: "flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#d8d8de]", children: [_jsx(Sparkles, { size: 13, strokeWidth: 2.2 }), "Featured in Ebooku"] }), _jsx("h3", { className: "mt-1.5 text-[19px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: featuredBook.title }), _jsx("p", { className: "mt-1 text-[13px] font-medium text-[var(--muted)]", children: featuredBook.author }), _jsx(RatingLine, { book: featuredBook, stats: ratingStats(featuredBook), className: "mt-2" }), _jsx("p", { className: "mt-1.5 text-[16px] font-extrabold", children: priceLabel(featuredBook) })] })] }), _jsxs("div", { className: "mt-4 flex gap-2", children: [_jsx("button", { type: "button", onClick: (e) => {
                                                                                        e.stopPropagation();
                                                                                        setSummaryBookId(featuredBook.id);
                                                                                    }, className: "h-10 flex-1 rounded-full border border-[rgba(212,212,222,0.45)] bg-black/35 text-[13.5px] font-bold text-white backdrop-blur-sm active:bg-black/55", children: "Summary" }), _jsx("button", { type: "button", onClick: (e) => {
                                                                                        e.stopPropagation();
                                                                                        openBook(featuredBook.id);
                                                                                    }, className: "h-10 flex-1 rounded-full bg-white text-[13.5px] font-bold text-black active:bg-[#d9d9de]", children: "View book" })] })] })] })), _jsxs("div", { className: "mt-5 flex items-baseline justify-between gap-3", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "Books from members" }), _jsxs("p", { className: "shrink-0 text-[12.5px] font-semibold text-[var(--muted)]", children: [filteredBooks.length, " ", filteredBooks.length === 1 ? "book" : "books"] })] }), filteredBooks.length === 0 ? (_jsxs("div", { className: "flex flex-col items-center px-6 py-12 text-center", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex opacity-60", children: _jsx(SpiderWebIcon, { size: 38 }) }), _jsx("p", { className: "mt-4 text-[15px] font-bold [overflow-wrap:anywhere]", children: bookQuery.trim()
                                                                        ? `No books match “${bookQuery.trim()}”`
                                                                        : "No books match" }), _jsx("button", { type: "button", onClick: () => {
                                                                        setBookQuery("");
                                                                        setBookFilter("all");
                                                                    }, className: "mt-4 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-black active:bg-[#d9d9de]", children: "Clear search" })] })) : (_jsx("div", { className: "mt-3 space-y-3", children: filteredBooks.map((book) => (_jsxs("article", { onClick: () => openBook(book.id), className: "cursor-pointer rounded-[16px] border border-white/[0.08] bg-[#121214] p-3.5 active:bg-[#17171b]", children: [_jsxs("div", { className: "flex gap-3.5", children: [_jsx(BookCover, { book: book, className: "h-[108px] w-[78px]" }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("div", { className: "flex items-start justify-between gap-2", children: [_jsx("h3", { className: "min-w-0 text-[16.5px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: book.title }), _jsx("span", { className: `shrink-0 rounded-full px-2.5 py-1 text-[12px] font-extrabold ${book.price === 0
                                                                                                    ? "bg-white text-black"
                                                                                                    : "border border-[rgba(212,212,222,0.35)] bg-[#1c1c21] text-white"}`, children: priceLabel(book) })] }), _jsxs("div", { className: "mt-1.5 flex items-center gap-1.5", children: [_jsx(OctagonInitials, { initials: "CL", size: 20 }), _jsx("span", { className: "text-[12.5px] font-semibold text-[#d8d8de]", children: book.author })] }), _jsx(RatingLine, { book: book, stats: ratingStats(book), className: "mt-1.5" }), _jsx("p", { className: "mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-[var(--muted)]", children: book.description })] })] }), _jsx("div", { className: "mt-3 flex flex-wrap gap-1.5", children: book.tags.map((tag) => (_jsx("button", { type: "button", "aria-label": `Filter by ${tag}`, onClick: (e) => {
                                                                                e.stopPropagation();
                                                                                setBookQuery(tag);
                                                                            }, className: "rounded-full border border-white/12 bg-[#1a1a1e] px-2.5 py-1 text-[11.5px] font-semibold text-[#c9c9d1] active:bg-[#26262d]", children: tag }, tag))) }), _jsxs("div", { className: "mt-3 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3", children: [_jsx("span", { className: "text-[11.5px] font-semibold text-[var(--faint)]", children: "Your listing" }), _jsx("button", { type: "button", onClick: (e) => {
                                                                                    e.stopPropagation();
                                                                                    setSummaryBookId(book.id);
                                                                                }, className: "rounded-full border border-[rgba(212,212,222,0.4)] bg-[#1c1c21] px-3.5 py-1.5 text-[12px] font-bold text-white active:bg-[#26262d]", children: "Summary" })] })] }, book.id))) }))] })] }), _jsxs("div", { className: `no-scrollbar h-full overflow-y-auto pb-10 ${screen === "findem" ? "" : "hidden"}`, children: [_jsx("div", { className: "flex h-[52px] items-center px-3", children: _jsx("button", { type: "button", "aria-label": "Open menu", onClick: openDrawer, className: "flex h-9 w-9 items-center justify-center rounded-full text-white active:bg-white/10", children: _jsx(Menu, { size: 21, strokeWidth: 2.1 }) }) }), _jsxs("div", { className: "px-4", children: [_jsxs("nav", { "aria-label": "Breadcrumb", className: "flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)]", children: [_jsx("button", { type: "button", onClick: goProfile, className: "active:text-white", children: "Home" }), _jsx(ChevronRight, { size: 14, className: "text-[var(--faint)]" }), _jsx("span", { className: "text-white", children: "Find\u2019em" })] }), _jsxs("div", { className: "mt-2 flex items-start justify-between gap-3", children: [_jsx("h2", { className: "text-[34px] font-extrabold leading-none tracking-tight", children: "Find\u2019em" }), _jsxs("button", { type: "button", onClick: () => openCreateGroup(), className: "flex shrink-0 items-center gap-1 rounded-full bg-white px-4 py-2.5 text-[13.5px] font-bold text-black active:bg-[#d9d9de]", children: [_jsx(Plus, { size: 15, strokeWidth: 2.6 }), "Create"] })] }), _jsx("p", { className: "mt-1.5 text-[14px] leading-snug text-[var(--muted)]", children: "Pick your interest. Enter or create." }), _jsxs("div", { className: "mt-3.5 flex h-11 items-center gap-2.5 rounded-[13px] border border-white/10 bg-[#17171b] px-3.5", children: [_jsx(Search, { size: 18, strokeWidth: 2.2, className: "shrink-0 text-[var(--muted)]" }), _jsx("input", { type: "text", value: findemQuery, onChange: (e) => setFindemQuery(e.target.value), placeholder: "Search interests, groups, or people", "aria-label": "Search interests, groups, or people", className: "min-w-0 flex-1 bg-transparent text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), findemQuery && (_jsx("button", { type: "button", "aria-label": "Clear search", onClick: () => setFindemQuery(""), className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--muted)] active:bg-white/20", children: _jsx(X, { size: 14, strokeWidth: 2.6 }) }))] }), !findemSearching && (_jsxs(_Fragment, { children: [_jsx("h3", { className: "mt-5 text-[16px] font-extrabold", children: "Active in De\u2019System" }), _jsx("div", { className: "mt-3 space-y-2.5", children: activeInterests.map((interest) => (_jsxs("button", { type: "button", onClick: () => openInterest(interest.id), "aria-label": `Enter ${interest.name}`, className: "relative block w-full overflow-hidden rounded-[16px] border border-white/[0.09] bg-[#121214] p-4 text-left transition active:scale-[0.99] active:bg-[#17171b]", children: [_jsx(HoneycombFade, {}), _jsxs("span", { className: "relative z-10 flex items-center gap-3.5", children: [_jsx(InterestIconTile, { interest: interest, size: 52 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-[16px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: interest.name }), _jsx("span", { className: "mt-0.5 block text-[12.5px] font-medium text-[var(--muted)]", children: interest.tagline }), _jsxs("span", { className: "mt-2 flex flex-wrap items-center gap-2", children: [_jsx(AvatarStack, {}), _jsx(LiveDot, {}), _jsxs("span", { className: "text-[12px] font-bold text-[#d8d8de]", children: [groupCountLabel(interestGroupCount(interest)), " \u00B7 Active this week"] })] })] }), _jsx("span", { className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[rgba(212,212,222,0.35)] bg-[#1c1c21] text-white", children: _jsx(ChevronRight, { size: 18, strokeWidth: 2.4 }) })] })] }, interest.id))) })] })), _jsxs("div", { className: "mt-6 flex items-center justify-between gap-3", children: [_jsx("h3", { className: "min-w-0 text-[16px] font-extrabold", children: findemSearching
                                                                        ? `${gridInterests.length} ${gridInterests.length === 1 ? "result" : "results"}`
                                                                        : "All interests" }), _jsx("div", { className: "flex shrink-0 items-center gap-0.5 rounded-full border border-white/10 bg-[#141416] p-0.5", children: [
                                                                        { id: "active", label: "Active first" },
                                                                        { id: "az", label: "A–Z" },
                                                                    ].map((o) => (_jsx("button", { type: "button", onClick: () => setFindemSort(o.id), "aria-pressed": findemSort === o.id, className: `whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11.5px] font-bold ${findemSort === o.id ? "bg-white text-black" : "text-[var(--muted)] active:text-white"}`, children: o.label }, o.id))) })] }), gridInterests.length === 0 ? (_jsxs("div", { className: "flex flex-col items-center px-6 py-12 text-center", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex opacity-60", children: _jsx(SpiderWebIcon, { size: 38 }) }), _jsx("p", { className: "mt-4 text-[15px] font-bold [overflow-wrap:anywhere]", children: `No interests match “${findemQuery.trim()}”` }), _jsx("button", { type: "button", onClick: () => setFindemQuery(""), className: "mt-4 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-black active:bg-[#d9d9de]", children: "Clear search" })] })) : (_jsx("div", { className: "mt-3 grid grid-cols-2 gap-2.5", children: gridInterests.map((interest) => {
                                                                const count = interestGroupCount(interest);
                                                                return (_jsxs("button", { type: "button", onClick: () => openInterest(interest.id), "aria-label": `Enter ${interest.name}`, className: "relative flex min-h-[136px] flex-col overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#121214] p-3.5 text-left transition active:scale-[0.98] active:bg-[#17171b]", children: [count === 0 && (_jsx("span", { "aria-hidden": true, className: "absolute -bottom-3 -right-3 opacity-[0.08]", children: _jsx(SpiderWebIcon, { size: 64 }) })), _jsx(InterestIconTile, { interest: interest, size: 40 }), _jsx("span", { className: "relative z-10 mt-2.5 block text-[15px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: interest.name }), _jsx("span", { className: "relative z-10 mt-1 block text-[11.5px] font-medium leading-snug text-[var(--muted)]", children: interest.tagline }), _jsx("span", { className: "relative z-10 mt-auto flex items-center gap-1.5 pt-2.5", children: count > 0 ? (_jsxs(_Fragment, { children: [_jsx(LiveDot, {}), _jsx("span", { className: "text-[12px] font-bold text-[#d8d8de]", children: groupCountLabel(count) })] })) : (_jsx("span", { className: "text-[12px] font-extrabold text-[#c9c9d1]", children: "Be first" })) })] }, interest.id));
                                                            }) })), !findemSearching && (_jsxs("div", { className: "mt-5 rounded-[16px] border border-dashed border-[rgba(212,212,222,0.4)] bg-[#141416] p-5 text-center", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex", children: _jsx(SpiderWebIcon, { size: 34 }) }), _jsx("p", { className: "mt-3 text-[16px] font-extrabold", children: "Don\u2019t see your people?" }), _jsx("p", { className: "mx-auto mt-1 max-w-[260px] text-[13px] leading-snug text-[var(--muted)]", children: "Create a group and they will find you." }), _jsx("button", { type: "button", onClick: () => openCreateGroup(), className: "mt-4 h-11 w-full rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de]", children: "Create a group" })] }))] })] }), screen === "interest" && (_jsxs("div", { ref: interestScrollRef, className: "no-scrollbar h-full overflow-y-auto pb-10", children: [_jsxs("div", { className: "relative overflow-hidden", children: [_jsx(HoneycombFade, {}), _jsxs("div", { className: "relative z-10", children: [_jsxs("div", { className: "flex h-[52px] items-center gap-1 px-3", children: [_jsx("button", { type: "button", "aria-label": "Open menu", onClick: openDrawer, className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white active:bg-white/10", children: _jsx(Menu, { size: 20, strokeWidth: 2.1 }) }), _jsxs("button", { type: "button", onClick: goFindem, className: "flex h-9 items-center gap-1 rounded-full bg-white/[0.07] pl-2 pr-3 text-[13.5px] font-bold text-white active:bg-white/[0.14]", children: [_jsx(ArrowLeft, { size: 17, strokeWidth: 2.4 }), "Find\u2019em"] })] }), _jsxs("div", { className: "flex flex-col items-center px-6 pb-8 pt-2 text-center", children: [_jsx(InterestIconTile, { interest: selectedInterest, size: 84 }), _jsx("h2", { className: "mt-4 text-[27px] font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]", children: selectedInterest.name }), _jsx("p", { className: "mt-1.5 text-[14px] font-medium text-[var(--muted)]", children: selectedInterest.tagline }), _jsx("p", { className: "mt-3 flex items-center gap-1.5 rounded-full border border-white/12 bg-black/40 px-3 py-1.5 text-[12px] font-bold text-[#e8e8ec]", children: selectedInterestCount > 0 ? (_jsxs(_Fragment, { children: [_jsx(LiveDot, {}), groupCountLabel(selectedInterestCount), " \u00B7 Active this week"] })) : ("No groups yet") })] })] })] }), selectedInterestCount > 0 ? (_jsxs(_Fragment, { children: [_jsxs("section", { className: "px-4 pt-2", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "Groups" }), _jsx("div", { className: "mt-3 space-y-2.5", children: selectedInterestGroups.map((group) => (_jsxs("div", { className: "rounded-[16px] border border-white/[0.08] bg-[#121214] p-4", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx(OctagonInitials, { initials: group.initials, size: 48 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-[15.5px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: group.name }), group.sample && (_jsx("span", { className: "mt-1 inline-block rounded-full bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-bold text-[#c9c9d1]", children: "Sample preview" }))] }), _jsx("button", { type: "button", onClick: () => showToast(`Opening ${group.name} is a demo action`), className: "shrink-0 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-black active:bg-[#d9d9de]", children: "Enter" })] }), _jsxs("div", { className: "mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3", children: [_jsx(AvatarStack, {}), _jsx(LiveDot, {}), _jsx("span", { className: "text-[12px] font-bold text-[#d8d8de]", children: "Active this week" })] })] }, group.key))) })] }), _jsxs("section", { className: "px-4 pt-6", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "People here" }), _jsxs("div", { className: "mt-2 divide-y divide-white/[0.07]", children: [_jsxs("div", { className: "flex items-center gap-3 py-3", children: [_jsx(OctagonInitials, { initials: "CL", size: 42 }), _jsx("span", { className: "min-w-0 flex-1 truncate text-[14.5px] font-bold", children: "Captain Levi" }), _jsx("span", { className: "shrink-0 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-bold text-[#d8d8de]", children: "You" })] }), _jsxs("div", { className: "flex items-center gap-3 py-3", children: [_jsx("span", { className: "octagon flex h-[42px] w-[42px] shrink-0 items-center justify-center bg-white/35", children: _jsx("span", { className: "octagon block h-[39px] w-[39px] overflow-hidden bg-black", children: _jsx("img", { src: avatarUrl, alt: "Scorptec Comps", className: "h-full w-full scale-[1.18] object-cover" }) }) }), _jsx("span", { className: "min-w-0 flex-1 truncate text-[14.5px] font-bold", children: "Scorptec Comps" }), _jsxs("button", { type: "button", onClick: () => setNetworked((n) => !n), "aria-pressed": networked, className: "relative h-10 w-[124px] shrink-0 overflow-hidden rounded-[12px] text-[13px] font-bold text-white active:brightness-125", children: [_jsx("span", { "aria-hidden": true, className: `network-swirl ${networked ? "network-swirl-calm" : ""}` }), _jsx("span", { "aria-hidden": true, className: "absolute inset-[1.5px] overflow-hidden rounded-[10.5px] bg-[#1c1c21]", children: _jsx(NetworkWeb, {}) }), _jsxs("span", { className: "relative z-10 flex h-full items-center justify-center gap-1.5", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex", children: _jsx(SpiderWebIcon, { size: 17 }) }), networked && _jsx(Check, { size: 14, strokeWidth: 3 }), networked ? "Networked" : "Network"] })] })] })] })] }), _jsx("div", { className: "px-4 pt-5", children: _jsx("button", { type: "button", onClick: () => openCreateGroup(selectedInterest.id, true), className: "h-11 w-full rounded-full border border-[rgba(212,212,222,0.45)] bg-[#1c1c21] text-[14px] font-bold text-white active:bg-[#26262d]", children: "Create another group" }) })] })) : (_jsxs("div", { className: "mx-4 mt-2 flex flex-col items-center rounded-[16px] border border-white/[0.08] bg-[#121214] px-6 py-9 text-center", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex opacity-70", children: _jsx(SpiderWebIcon, { size: 40 }) }), _jsx("p", { className: "mt-4 text-[16px] font-extrabold", children: "No groups yet" }), _jsx("p", { className: "mt-1.5 max-w-[280px] text-[13.5px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]", children: `Be the first founder in ${selectedInterest.name}. Create the group and your people will find you.` }), _jsx("button", { type: "button", onClick: () => openCreateGroup(selectedInterest.id, true), className: "mt-5 h-11 w-full rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de]", children: "Create a group" })] }))] })), screen === "book" && (_jsxs(_Fragment, { children: [_jsxs("div", { ref: detailScrollRef, className: "no-scrollbar h-full overflow-y-auto pb-28", children: [_jsxs("div", { className: "relative overflow-hidden", children: [_jsx("img", { src: selectedBook.cover, alt: "", "aria-hidden": true, className: "absolute inset-0 h-full w-full scale-150 object-cover opacity-40 blur-2xl" }), _jsx("div", { "aria-hidden": true, className: "absolute inset-0 bg-black/55" }), _jsx(HoneycombFade, {}), _jsxs("div", { className: "relative z-10", children: [_jsxs("div", { className: "flex h-[52px] items-center gap-1 px-3", children: [_jsx("button", { type: "button", "aria-label": "Open menu", onClick: openDrawer, className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm active:bg-black/55", children: _jsx(Menu, { size: 20, strokeWidth: 2.1 }) }), _jsxs("button", { type: "button", onClick: goEbooku, className: "flex h-9 items-center gap-1 rounded-full bg-black/35 pl-2 pr-3 text-[13.5px] font-bold text-white backdrop-blur-sm active:bg-black/55", children: [_jsx(ArrowLeft, { size: 17, strokeWidth: 2.4 }), "Ebooku"] }), _jsx("span", { className: "flex-1" }), _jsx("button", { type: "button", "aria-label": savedBookIds.has(selectedBook.id) ? `Remove ${selectedBook.title} from saved` : `Save ${selectedBook.title}`, "aria-pressed": savedBookIds.has(selectedBook.id), onClick: () => toggleSavedBook(selectedBook), className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm active:bg-black/55", children: _jsx(Bookmark, { size: 19, strokeWidth: 2.1, className: savedBookIds.has(selectedBook.id) ? "fill-white" : "" }) })] }), _jsxs("div", { className: "flex flex-col items-center px-6 pb-7 pt-3 text-center", children: [_jsx(BookCover, { book: selectedBook, className: "h-[232px] w-[168px]", large: true }), _jsx("h2", { className: "mt-5 text-[27px] font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]", children: selectedBook.title }), _jsxs("div", { className: "mt-2.5 flex flex-wrap items-center justify-center gap-2", children: [_jsx(OctagonInitials, { initials: "CL", size: 26 }), _jsx("span", { className: "text-[14.5px] font-bold", children: selectedBook.author }), _jsx("span", { className: "rounded-full border border-[rgba(212,212,222,0.4)] bg-black/35 px-2.5 py-1 text-[11px] font-bold text-[#e8e8ec]", children: "Your listing" })] }), _jsx("div", { className: "mt-3.5 flex flex-wrap justify-center gap-1.5", children: selectedBook.vibes.map((vibe) => (_jsx("span", { className: "rounded-full bg-white/[0.09] px-3 py-1.5 text-[12px] font-semibold text-[#e8e8ec] backdrop-blur-sm", children: vibe }, vibe))) }), _jsx("button", { type: "button", onClick: () => reviewsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), "aria-label": "Jump to reviews", className: "mt-4 flex items-center gap-2 active:opacity-60", children: ratingStats(selectedBook).count > 0 ? (_jsxs(_Fragment, { children: [_jsx(Stars, { rating: ratingStats(selectedBook).average, size: 17 }), _jsx("span", { className: "text-[14.5px] font-extrabold", children: formatAverage(ratingStats(selectedBook).average) }), _jsxs("span", { className: "text-[13px] font-semibold text-[var(--muted)]", children: ["(", ratingStats(selectedBook).count, " ", ratingStats(selectedBook).count === 1 ? "review" : "reviews", ")"] })] })) : (_jsx("span", { className: "text-[13.5px] font-semibold text-[#d8d8de]", children: "No ratings yet" })) }), _jsxs("div", { className: "mt-3.5 flex flex-wrap items-center justify-center gap-1.5", children: [_jsx("span", { className: "rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[11.5px] font-extrabold tracking-wide text-white", children: "EPUB" }), selectedBook.tags.map((tag) => (_jsx("button", { type: "button", "aria-label": `Filter by ${tag}`, onClick: () => {
                                                                                                setBookQuery(tag);
                                                                                                goEbooku();
                                                                                            }, className: "rounded-full border border-white/12 bg-black/35 px-2.5 py-1 text-[11.5px] font-semibold text-[#c9c9d1] active:bg-black/55", children: tag }, tag)))] })] })] })] }), _jsxs("section", { className: "mx-4 mt-4 rounded-[16px] border border-white/[0.08] bg-[#121214] p-4", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "About this book" }), _jsx("p", { className: "mt-2 text-[14px] leading-relaxed text-[#d8d8de]", children: selectedBook.description }), aboutExpanded && (_jsx("p", { className: "mt-2.5 text-[14px] leading-relaxed text-[#d8d8de]", children: selectedBook.aboutMore })), _jsx("button", { type: "button", onClick: () => setAboutExpanded((v) => !v), className: "mt-2.5 text-[13px] font-extrabold text-white active:opacity-60", children: aboutExpanded ? "Show less" : "Read more" })] }), _jsxs("section", { className: "mx-4 mt-3 rounded-[16px] border border-white/[0.08] bg-[#121214] p-4", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "Details" }), _jsx("dl", { className: "mt-3 grid grid-cols-2 gap-x-4 gap-y-3.5", children: [
                                                                        { label: "Format", value: "EPUB" },
                                                                        { label: "Price", value: priceLabel(selectedBook) },
                                                                        {
                                                                            label: "Rating",
                                                                            value: ratingStats(selectedBook).count > 0
                                                                                ? `${formatAverage(ratingStats(selectedBook).average)} / 5`
                                                                                : "No ratings yet",
                                                                        },
                                                                        { label: "Reviews", value: String(ratingStats(selectedBook).count) },
                                                                        { label: "Listed by", value: "Captain Levi" },
                                                                    ].map((row) => (_jsxs("div", { children: [_jsx("dt", { className: "text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--faint)]", children: row.label }), _jsx("dd", { className: "mt-0.5 text-[14px] font-bold [overflow-wrap:anywhere]", children: row.value })] }, row.label))) })] }), _jsxs("section", { className: "mx-4 mt-3 rounded-[16px] border border-white/[0.08] bg-[#121214] p-4", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "About the author" }), _jsxs("div", { className: "mt-3 flex items-center gap-3", children: [_jsx(OctagonInitials, { initials: "CL", size: 46 }), _jsx("p", { className: "min-w-0 flex-1 text-[15px] font-extrabold", children: "Captain Levi" })] }), _jsx("p", { className: "mt-3 text-[13.5px] leading-relaxed text-[#c9c9d1]", children: AUTHOR_BIO }), _jsxs("button", { type: "button", onClick: toggleAuthorNetwork, "aria-pressed": authorNetworked, className: "relative mt-4 h-11 w-full overflow-hidden rounded-[13px] text-[14.5px] font-bold text-white active:brightness-125", children: [_jsx("span", { "aria-hidden": true, className: `network-swirl ${authorNetworked ? "network-swirl-calm" : ""}` }), _jsx("span", { "aria-hidden": true, className: "absolute inset-[1.5px] overflow-hidden rounded-[11.5px] bg-[#1c1c21]", children: _jsx(NetworkWeb, {}) }), _jsxs("span", { className: "relative z-10 flex h-full items-center justify-center gap-2", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex", children: _jsx(SpiderWebIcon, { size: 20 }) }), authorNetworked && _jsx(Check, { size: 16, strokeWidth: 3 }), authorNetworked ? "Networked" : "Network"] })] })] }), _jsxs("section", { className: "mx-4 mt-3 rounded-[16px] border border-white/[0.08] bg-[#121214] p-4", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "Your listing" }), _jsx("p", { className: "mt-1 text-[13px] text-[var(--muted)]", children: "This book is listed by you on Ebooku." }), _jsxs("div", { className: "mt-3.5 flex gap-2", children: [_jsxs("button", { type: "button", onClick: () => showToast("Edit listing is a demo action"), className: "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-[rgba(212,212,222,0.4)] bg-[#1c1c21] text-[13px] font-bold text-white active:bg-[#26262d]", children: [_jsx(Pencil, { size: 14, strokeWidth: 2.3 }), "Edit listing"] }), _jsxs("button", { type: "button", onClick: () => setRemoveBookId(selectedBook.id), className: "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#ff5c7a]/50 bg-[#2a1218] text-[13px] font-bold text-[#ff5c7a] active:bg-[#3a1620]", children: [_jsx(Trash2, { size: 14, strokeWidth: 2.3 }), "Remove listing"] })] })] }), _jsxs("section", { ref: reviewsRef, className: "mx-4 mt-3 rounded-[16px] border border-white/[0.08] bg-[#121214] p-4", children: [_jsx("h3", { className: "text-[16px] font-extrabold", children: "Reviews" }), ratingStats(selectedBook).count > 0 ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "mt-3 flex items-center gap-3", children: [_jsx("span", { className: "text-[38px] font-extrabold leading-none", children: formatAverage(ratingStats(selectedBook).average) }), _jsxs("span", { children: [_jsx(Stars, { rating: ratingStats(selectedBook).average, size: 16 }), _jsxs("span", { className: "mt-1 block text-[12.5px] font-semibold text-[var(--muted)]", children: [ratingStats(selectedBook).count, " ", ratingStats(selectedBook).count === 1 ? "review" : "reviews"] })] })] }), _jsx("div", { className: "mt-4 space-y-1.5", children: ratingStats(selectedBook).distribution.map(({ stars, count }) => (_jsxs("div", { className: "flex items-center gap-2.5 text-[12px] font-semibold text-[var(--muted)]", children: [_jsx("span", { className: "w-3 text-right", children: stars }), _jsx("span", { className: "h-[7px] flex-1 overflow-hidden rounded-full bg-white/[0.09]", children: _jsx("span", { className: "block h-full rounded-full bg-[#d8d8de] transition-all duration-300", style: {
                                                                                                width: `${ratingStats(selectedBook).count ? (count / ratingStats(selectedBook).count) * 100 : 0}%`,
                                                                                            } }) }), _jsx("span", { className: "w-4", children: count })] }, stars))) })] })) : (_jsxs("div", { className: "flex flex-col items-center px-4 py-6 text-center", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex opacity-60", children: _jsx(SpiderWebIcon, { size: 34 }) }), _jsx("p", { className: "mt-3 text-[14.5px] font-bold", children: "No ratings yet" }), _jsx("p", { className: "mt-1 text-[13px] text-[var(--muted)]", children: "Be the first to review" })] })), bookReviews(selectedBook.id).length > 0 && (_jsx("div", { className: "mt-4 space-y-3 border-t border-white/[0.07] pt-4", children: bookReviews(selectedBook.id).map((review) => review.yours ? (_jsxs("div", { className: "rounded-[14px] border border-[rgba(212,212,222,0.25)] bg-[#17171b] p-3.5", children: [_jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsx("p", { className: "text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#d8d8de]", children: "Your review" }), _jsx("p", { className: "shrink-0 text-[12px] font-medium text-[var(--muted)]", children: review.date })] }), _jsxs("div", { className: "mt-2 flex items-center gap-2", children: [_jsx(Stars, { rating: review.rating, size: 15 }), _jsxs("span", { className: "text-[12.5px] font-semibold text-[var(--muted)]", children: [review.rating, "/5"] })] }), review.text && (_jsx("p", { className: "mt-2 text-[13.5px] leading-relaxed text-[#d8d8de] [overflow-wrap:anywhere]", children: review.text })), _jsxs("div", { className: "mt-2.5 flex gap-4", children: [_jsx("button", { type: "button", onClick: () => showToast("Edit review is a demo action"), className: "text-[13px] font-bold text-white active:opacity-60", children: "Edit" }), _jsx("button", { type: "button", onClick: () => deleteReview(review), className: "text-[13px] font-bold text-[#ff5c7a] active:opacity-60", children: "Delete" })] })] }, review.key)) : (_jsxs("div", { className: "flex gap-3", children: [_jsx(OctagonInitials, { initials: review.initials ?? "SC", size: 38 }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("div", { className: "flex items-baseline justify-between gap-3", children: [_jsx("p", { className: "min-w-0 truncate text-[14px] font-extrabold", children: review.author }), _jsx("p", { className: "shrink-0 text-[12px] font-medium text-[var(--muted)]", children: review.date })] }), _jsxs("div", { className: "mt-1 flex items-center gap-2", children: [_jsx(Stars, { rating: review.rating, size: 14 }), _jsxs("span", { className: "text-[12px] font-semibold text-[var(--muted)]", children: [review.rating, "/5"] })] }), review.text && (_jsx("p", { className: "mt-1.5 text-[13.5px] leading-relaxed text-[#d8d8de] [overflow-wrap:anywhere]", children: review.text }))] })] }, review.key))) })), !bookReviews(selectedBook.id).some((r) => r.yours) && (_jsx("button", { type: "button", onClick: () => {
                                                                        setDraftRating(0);
                                                                        setDraftText("");
                                                                        setReviewBookId(selectedBook.id);
                                                                    }, className: "mt-4 h-11 w-full rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de]", children: "Write a review" }))] }), visibleBooks.filter((b) => b.id !== selectedBook.id).length > 0 && (_jsxs("section", { className: "mt-5", children: [_jsx("h3", { className: "px-4 text-[16px] font-extrabold", children: "More from Captain Levi" }), _jsx("div", { className: "no-scrollbar mt-3 overflow-x-auto", children: _jsx("div", { className: "flex w-max gap-3 px-4", children: visibleBooks
                                                                            .filter((b) => b.id !== selectedBook.id)
                                                                            .map((book) => (_jsxs("button", { type: "button", onClick: () => openBook(book.id), className: "w-[118px] shrink-0 text-left active:opacity-70", children: [_jsx(BookCover, { book: book, className: "h-[162px] w-[118px]" }), _jsx("span", { className: "mt-2 block text-[13px] font-bold leading-tight [overflow-wrap:anywhere]", children: book.title }), _jsx("span", { className: "mt-0.5 block text-[12.5px] font-semibold text-[var(--muted)]", children: priceLabel(book) })] }, book.id))) }) })] }))] }), _jsx("div", { className: "absolute inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/92 px-4 pb-5 pt-3 backdrop-blur-md", children: _jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("span", { className: "shrink-0 text-[18px] font-extrabold", children: priceLabel(selectedBook) }), _jsx("button", { type: "button", onClick: () => setSummaryBookId(selectedBook.id), className: "h-11 flex-1 rounded-full border border-[rgba(212,212,222,0.45)] bg-[#1c1c21] text-[14px] font-bold text-white active:bg-[#26262d]", children: "Summary" }), _jsxs("button", { type: "button", onClick: () => showToast(`Downloading “${selectedBook.title}” is a demo action`), className: "flex h-11 flex-[1.2] items-center justify-center gap-1.5 rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de]", children: [_jsx(Download, { size: 16, strokeWidth: 2.5 }), "Download"] })] }) })] })), _jsxs("div", { className: `no-scrollbar h-full overflow-y-auto pb-10 ${screen === "suggy" ? "" : "hidden"}`, children: [_jsx("div", { className: "flex h-[52px] items-center px-3", children: _jsx("button", { type: "button", "aria-label": "Open menu", onClick: openDrawer, className: "flex h-9 w-9 items-center justify-center rounded-full text-white active:bg-white/10", children: _jsx(Menu, { size: 21, strokeWidth: 2.1 }) }) }), _jsxs("div", { className: "px-4", children: [_jsxs("nav", { "aria-label": "Breadcrumb", className: "flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted)]", children: [_jsx("button", { type: "button", onClick: goProfile, className: "active:text-white", children: "Home" }), _jsx(ChevronRight, { size: 14, className: "text-[var(--faint)]" }), _jsx("span", { className: "text-white", children: "Suggy" })] }), _jsxs("div", { className: "mt-2 flex items-start justify-between gap-3", children: [_jsx("h2", { className: "text-[34px] font-extrabold leading-none tracking-tight", children: "Suggy" }), _jsxs("button", { type: "button", onClick: () => setSuggestOpen(true), className: "flex shrink-0 items-center gap-1 rounded-full bg-white px-4 py-2.5 text-[13.5px] font-bold text-black active:bg-[#d9d9de]", children: [_jsx(Plus, { size: 15, strokeWidth: 2.6 }), "Suggest"] })] }), _jsx("p", { className: "mt-1.5 text-[14px] leading-snug text-[var(--muted)]", children: "Passed group signals only. 80% up to enter." }), _jsxs("div", { className: "mt-3.5 flex h-11 items-center gap-2.5 rounded-[13px] border border-white/10 bg-[#17171b] px-3.5", children: [_jsx(Search, { size: 18, strokeWidth: 2.2, className: "shrink-0 text-[var(--muted)]" }), _jsx("input", { type: "text", value: suggyQuery, onChange: (e) => setSuggyQuery(e.target.value), placeholder: "Search signals, groups, or tags", "aria-label": "Search signals, groups, or tags", className: "min-w-0 flex-1 bg-transparent text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), suggyQuery && (_jsx("button", { type: "button", "aria-label": "Clear search", onClick: () => setSuggyQuery(""), className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--muted)] active:bg-white/20", children: _jsx(X, { size: 14, strokeWidth: 2.6 }) }))] }), suggySearching && (_jsxs("p", { className: "mt-2.5 text-[12.5px] font-semibold text-[var(--muted)]", children: [visibleSignals.length, " ", visibleSignals.length === 1 ? "result" : "results"] }))] }), _jsx("div", { className: "sticky top-0 z-20 mt-3 border-b border-white/[0.08] bg-black/95 px-4 py-2 backdrop-blur-md", children: _jsx("div", { className: "flex gap-1.5", children: [
                                                            { id: "passed", label: "Passed" },
                                                            { id: "myGroups", label: "My groups" },
                                                            { id: "topRated", label: "Top rated" },
                                                            { id: "newest", label: "Newest" },
                                                        ].map((t) => (_jsx("button", { type: "button", onClick: () => setSuggyTab(t.id), "aria-pressed": suggyTab === t.id, className: `flex-1 whitespace-nowrap rounded-full px-2 py-2 text-[12.5px] font-bold ${suggyTab === t.id
                                                                ? "bg-white text-black"
                                                                : "border border-white/15 bg-[#141416] text-[#d8d8de] active:bg-[#222228]"}`, children: t.label }, t.id))) }) }), _jsx("div", { className: "px-4 pt-3", children: visibleSignals.length === 0 ? (_jsxs("div", { className: "flex flex-col items-center px-6 py-12 text-center", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex opacity-60", children: _jsx(SpiderWebIcon, { size: 38 }) }), _jsx("p", { className: "mt-4 text-[15px] font-bold [overflow-wrap:anywhere]", children: suggySearching
                                                                    ? `No passed signals match “${suggyQuery.trim()}”`
                                                                    : "No passed signals here yet" }), suggySearching && (_jsx("button", { type: "button", onClick: () => setSuggyQuery(""), className: "mt-4 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-black active:bg-[#d9d9de]", children: "Clear search" }))] })) : (_jsx("div", { className: "space-y-3", children: visibleSignals.map((signal) => {
                                                            const counts = signalCounts(signal);
                                                            const expanded = expandedSignals.has(signal.id);
                                                            const longBody = signal.body.length > 150;
                                                            return (_jsxs("article", { onClick: () => openSignal(signal.id), className: `cursor-pointer rounded-[16px] border border-white/[0.08] bg-[#121214] p-3.5 transition-all duration-500 active:bg-[#17171b] ${droppingIds.has(signal.id) ? "scale-[0.98] opacity-25" : "opacity-100"}`, children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx(OctagonInitials, { initials: signal.groupInitials, size: 40 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { className: "flex items-baseline gap-1.5", children: [_jsx("span", { className: "truncate text-[14.5px] font-extrabold", children: signal.group }), _jsxs("span", { className: "shrink-0 text-[12px] font-medium text-[var(--faint)]", children: ["\u00B7 ", signal.timeLabel] })] }), _jsxs("span", { className: "mt-0.5 block truncate text-[12.5px] font-medium text-[var(--muted)]", children: ["Suggested by ", signal.author] })] }), _jsxs("span", { className: "anim-pop flex shrink-0 items-center gap-1 rounded-full border border-[rgba(212,212,222,0.4)] bg-[#1c1c21] px-2 py-1 text-[11px] font-extrabold text-white", children: [_jsx(Check, { size: 12, strokeWidth: 3 }), counts.rate, "% pass rate"] }, counts.rate), _jsxs("span", { className: "relative shrink-0", children: [_jsx("button", { type: "button", "aria-label": `More options for ${signal.title}`, onClick: (e) => {
                                                                                            e.stopPropagation();
                                                                                            setSignalMenuId(signalMenuId === signal.id ? null : signal.id);
                                                                                        }, className: "flex h-8 w-7 items-center justify-center rounded-full text-[#c9c9d1] active:bg-white/[0.08]", children: _jsx(MoreHorizontal, { size: 19, strokeWidth: 2.2 }) }), signalMenuId === signal.id && (_jsxs("span", { className: "absolute right-0 top-9 z-30 block w-[168px] overflow-hidden rounded-[12px] border border-white/12 bg-[#1d1d21] shadow-[0_16px_40px_rgba(0,0,0,0.6)]", children: [_jsxs("button", { type: "button", onClick: (e) => {
                                                                                                    e.stopPropagation();
                                                                                                    setSignalMenuId(null);
                                                                                                    toggleSavedSignal(signal);
                                                                                                }, className: "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-white active:bg-white/[0.07]", children: [_jsx(Bookmark, { size: 15, className: savedSignalIds.has(signal.id) ? "fill-white" : "" }), savedSignalIds.has(signal.id) ? "Saved" : "Save"] }), _jsxs("button", { type: "button", onClick: (e) => {
                                                                                                    e.stopPropagation();
                                                                                                    setSignalMenuId(null);
                                                                                                    copySignalLink(signal);
                                                                                                }, className: "flex w-full items-center gap-2.5 border-t border-white/[0.07] px-3.5 py-2.5 text-left text-[13px] font-semibold text-white active:bg-white/[0.07]", children: [_jsx(Link2, { size: 15 }), "Copy link"] }), _jsxs("button", { type: "button", onClick: (e) => {
                                                                                                    e.stopPropagation();
                                                                                                    setSignalMenuId(null);
                                                                                                    showToast("Report is a demo action");
                                                                                                }, className: "flex w-full items-center gap-2.5 border-t border-white/[0.07] px-3.5 py-2.5 text-left text-[13px] font-semibold text-white active:bg-white/[0.07]", children: [_jsx(Flag, { size: 15 }), "Report"] })] }))] })] }), _jsx("h3", { className: "mt-3 text-[16.5px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: signal.title }), _jsx("p", { className: `mt-1.5 text-[13.5px] leading-relaxed text-[#d8d8de] ${expanded ? "" : "line-clamp-3"}`, children: signal.body }), longBody && (_jsx("button", { type: "button", onClick: (e) => {
                                                                            e.stopPropagation();
                                                                            setExpandedSignals((prev) => {
                                                                                const next = new Set(prev);
                                                                                if (expanded)
                                                                                    next.delete(signal.id);
                                                                                else
                                                                                    next.add(signal.id);
                                                                                return next;
                                                                            });
                                                                        }, className: "mt-1 text-[12.5px] font-extrabold text-white active:opacity-60", children: expanded ? "Show less" : "Read more" })), signal.listRows && (_jsx("div", { className: "mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-[12px] border border-white/[0.07] bg-white/[0.03]", children: signal.listRows.map((row) => (_jsxs("div", { className: "flex items-center justify-between gap-3 px-3 py-2", children: [_jsx("span", { className: "min-w-0 truncate font-mono text-[12.5px] font-semibold text-[#e8e8ec]", children: row.label }), _jsx("span", { className: "shrink-0 text-[12px] font-semibold text-[var(--muted)]", children: row.meta })] }, row.label))) })), signal.images.length > 0 && (_jsx(SignalCarousel, { signal: signal, index: carouselIndex[signal.id] ?? 0, onIndex: (i) => setCarouselIndex((prev) => ({ ...prev, [signal.id]: i })), onOpen: (i) => setLightbox({ signalId: signal.id, index: i }) })), _jsx("div", { className: "mt-3 flex flex-wrap gap-1.5", children: signal.tags.map((tag) => (_jsx("button", { type: "button", "aria-label": `Filter by ${tag}`, onClick: (e) => {
                                                                                e.stopPropagation();
                                                                                setSuggyQuery(tag);
                                                                            }, className: "rounded-full border border-white/12 bg-[#1a1a1e] px-2.5 py-1 text-[11.5px] font-semibold text-[#c9c9d1] active:bg-[#26262d]", children: tag }, tag))) }), _jsx(PassMeter, { rate: counts.rate, up: counts.up, down: counts.down }), _jsx(SignalActions, { signal: signal, vote: votes[signal.id] ?? null, counts: counts, joined: joinedGroups.has(signal.group), saved: savedSignalIds.has(signal.id), commentTotal: signalCommentTotal(signal), onVote: (dir) => castVote(signal, dir), onComment: () => openSignal(signal.id), onShare: () => showToast("Share is a demo action"), onSave: () => toggleSavedSignal(signal), onJoin: () => joinSignalGroup(signal) })] }, signal.id));
                                                        }) })) })] }), screen === "signal" && (_jsxs("div", { className: "no-scrollbar h-full overflow-y-auto pb-10", children: [_jsxs("div", { className: "flex h-[52px] items-center gap-1 px-3", children: [_jsx("button", { type: "button", "aria-label": "Open menu", onClick: openDrawer, className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white active:bg-white/10", children: _jsx(Menu, { size: 20, strokeWidth: 2.1 }) }), _jsxs("button", { type: "button", onClick: goSuggy, className: "flex h-9 items-center gap-1 rounded-full bg-white/[0.07] pl-2 pr-3 text-[13.5px] font-bold text-white active:bg-white/[0.14]", children: [_jsx(ArrowLeft, { size: 17, strokeWidth: 2.4 }), "Suggy"] }), _jsx("span", { className: "flex-1" }), _jsxs("span", { className: "anim-pop flex shrink-0 items-center gap-1 rounded-full border border-[rgba(212,212,222,0.4)] bg-[#1c1c21] px-2.5 py-1.5 text-[11.5px] font-extrabold text-white", children: [_jsx(Check, { size: 12, strokeWidth: 3 }), signalCounts(selectedSignal).rate, "% pass rate"] }, signalCounts(selectedSignal).rate)] }), _jsxs("div", { className: "px-4", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx(OctagonInitials, { initials: selectedSignal.groupInitials, size: 46 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsxs("span", { className: "flex items-baseline gap-1.5", children: [_jsx("span", { className: "truncate text-[15.5px] font-extrabold", children: selectedSignal.group }), _jsxs("span", { className: "shrink-0 text-[12.5px] font-medium text-[var(--faint)]", children: ["\u00B7 ", selectedSignal.timeLabel] })] }), _jsxs("span", { className: "mt-0.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--muted)]", children: [_jsx(OctagonInitials, { initials: selectedSignal.authorInitials, size: 18 }), "Suggested by ", selectedSignal.author] })] })] }), _jsx("h2", { className: "mt-4 text-[24px] font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]", children: selectedSignal.title }), _jsx("p", { className: "mt-2.5 text-[14.5px] leading-relaxed text-[#d8d8de]", children: selectedSignal.body }), selectedSignal.listRows && (_jsx("div", { className: "mt-3.5 divide-y divide-white/[0.06] overflow-hidden rounded-[12px] border border-white/[0.07] bg-white/[0.03]", children: selectedSignal.listRows.map((row) => (_jsxs("div", { className: "flex items-center justify-between gap-3 px-3.5 py-2.5", children: [_jsx("span", { className: "min-w-0 truncate font-mono text-[13px] font-semibold text-[#e8e8ec]", children: row.label }), _jsx("span", { className: "shrink-0 text-[12.5px] font-semibold text-[var(--muted)]", children: row.meta })] }, row.label))) })), selectedSignal.images.length > 0 && (_jsx(SignalCarousel, { signal: selectedSignal, large: true, index: carouselIndex[selectedSignal.id] ?? 0, onIndex: (i) => setCarouselIndex((prev) => ({ ...prev, [selectedSignal.id]: i })), onOpen: (i) => setLightbox({ signalId: selectedSignal.id, index: i }) })), _jsx("div", { className: "mt-3.5 flex flex-wrap gap-1.5", children: selectedSignal.tags.map((tag) => (_jsx("button", { type: "button", "aria-label": `Filter by ${tag}`, onClick: () => {
                                                                    setSuggyQuery(tag);
                                                                    goSuggy();
                                                                }, className: "rounded-full border border-white/12 bg-[#1a1a1e] px-2.5 py-1 text-[11.5px] font-semibold text-[#c9c9d1] active:bg-[#26262d]", children: tag }, tag))) }), _jsxs("div", { className: "mt-2 rounded-[16px] border border-white/[0.08] bg-[#121214] px-3.5 pb-3.5 pt-1", children: [_jsx(PassMeter, { rate: signalCounts(selectedSignal).rate, up: signalCounts(selectedSignal).up, down: signalCounts(selectedSignal).down }), _jsxs("div", { className: "mt-3 flex items-center gap-2.5 border-t border-white/[0.07] pt-3", children: [_jsx("span", { className: "flex items-center", "aria-hidden": true, children: selectedSignal.voters.map((initials, i) => (_jsx("span", { className: i > 0 ? "-ml-1.5 inline-flex" : "relative z-10 inline-flex", children: _jsx(OctagonInitials, { initials: initials, size: 24 }) }, `${initials}-${i}`))) }), _jsxs("span", { className: "text-[12.5px] font-semibold text-[var(--muted)]", children: [signalCounts(selectedSignal).total, " voters in ", selectedSignal.group] })] }), _jsx(SignalActions, { signal: selectedSignal, vote: votes[selectedSignal.id] ?? null, counts: signalCounts(selectedSignal), joined: joinedGroups.has(selectedSignal.group), saved: savedSignalIds.has(selectedSignal.id), commentTotal: signalCommentTotal(selectedSignal), onVote: (dir) => castVote(selectedSignal, dir), onComment: () => undefined, onShare: () => showToast("Share is a demo action"), onSave: () => toggleSavedSignal(selectedSignal), onJoin: () => joinSignalGroup(selectedSignal) })] }), _jsxs("section", { className: "mt-5", children: [_jsxs("h3", { className: "text-[16px] font-extrabold", children: ["Comments \u00B7 ", signalCommentTotal(selectedSignal)] }), _jsxs("div", { className: "mt-3 space-y-4", children: [selectedSignal.comments.map((comment) => (_jsxs("div", { className: "flex gap-3", children: [_jsx(OctagonInitials, { initials: comment.initials, size: 36 }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("p", { className: "flex items-baseline gap-2", children: [_jsx("span", { className: "truncate text-[13.5px] font-extrabold", children: comment.author }), _jsx("span", { className: "shrink-0 text-[11.5px] font-medium text-[var(--faint)]", children: comment.time })] }), _jsx("p", { className: "mt-0.5 text-[13.5px] leading-relaxed text-[#d8d8de] [overflow-wrap:anywhere]", children: comment.text })] })] }, `${comment.author}-${comment.time}`))), (addedComments[selectedSignal.id] ?? []).map((comment) => (_jsxs("div", { className: "flex gap-3", children: [_jsx(OctagonInitials, { initials: "CL", size: 36 }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsxs("p", { className: "flex items-baseline gap-2", children: [_jsx("span", { className: "truncate text-[13.5px] font-extrabold", children: "You" }), _jsx("span", { className: "shrink-0 text-[11.5px] font-medium text-[var(--faint)]", children: "Today" })] }), _jsx("p", { className: "mt-0.5 text-[13.5px] leading-relaxed text-[#d8d8de] [overflow-wrap:anywhere]", children: comment.text })] })] }, comment.key)))] }), _jsxs("div", { className: "mt-5 flex items-center gap-2.5", children: [_jsx(OctagonInitials, { initials: "CL", size: 36 }), _jsx("input", { type: "text", value: commentDraft, onChange: (e) => setCommentDraft(e.target.value), onKeyDown: (e) => {
                                                                                if (e.key === "Enter")
                                                                                    submitSignalComment(selectedSignal);
                                                                            }, placeholder: "Add a comment", "aria-label": "Add a comment", className: "h-11 min-w-0 flex-1 rounded-full border border-white/10 bg-[#17171b] px-4 text-[13.5px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), _jsx("button", { type: "button", onClick: () => submitSignalComment(selectedSignal), disabled: !commentDraft.trim() || commentBusy, className: "h-11 shrink-0 rounded-full bg-white px-4 text-[13px] font-bold text-black active:bg-[#d9d9de] disabled:opacity-40", children: commentBusy ? "Posting…" : "Post" })] })] })] })] })), toast && (_jsx("div", { role: "status", className: `anim-toast absolute ${toastBottom} left-1/2 z-[90] max-w-[86%] -translate-x-1/2 rounded-full bg-[var(--toast-bg)] px-4 py-2 text-center text-[12.5px] font-semibold text-[var(--toast-ink)] shadow-lg [overflow-wrap:anywhere]`, children: toast })), undo && (_jsxs("div", { role: "status", className: `anim-toast absolute ${toastBottom} left-1/2 z-[60] flex max-w-[90%] -translate-x-1/2 items-center gap-4 rounded-full bg-[var(--toast-bg)] py-2 pl-4 pr-2 text-[12.5px] font-semibold text-[var(--toast-ink)] shadow-lg`, children: [_jsx("span", { className: "[overflow-wrap:anywhere]", children: undo.message }), _jsx("button", { type: "button", onClick: undoAction, disabled: undoBusy, className: "shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-extrabold text-[var(--accent)] active:bg-black/5 disabled:opacity-50", children: "Undo" })] })), bookUndo && (_jsxs("div", { role: "status", className: `anim-toast absolute ${toastBottom} left-1/2 z-[60] flex max-w-[90%] -translate-x-1/2 items-center gap-4 rounded-full bg-[var(--toast-bg)] py-2 pl-4 pr-2 text-[12.5px] font-semibold text-[var(--toast-ink)] shadow-lg`, children: [_jsx("span", { className: "[overflow-wrap:anywhere]", children: bookUndo.message }), _jsx("button", { type: "button", onClick: undoBookAction, disabled: bookUndoBusy, className: "shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-extrabold text-[var(--accent)] active:bg-black/5 disabled:opacity-50", children: "Undo" })] })), photoUndo && (_jsxs("div", { role: "status", className: `anim-toast absolute ${toastBottom} left-1/2 z-[60] flex max-w-[90%] -translate-x-1/2 items-center gap-4 rounded-full bg-[var(--toast-bg)] py-2 pl-4 pr-2 text-[12.5px] font-semibold text-[var(--toast-ink)] shadow-lg`, children: [_jsx("span", { className: "[overflow-wrap:anywhere]", children: photoUndo.message }), _jsx("button", { type: "button", onClick: undoPhotoRemoval, className: "shrink-0 rounded-full px-2.5 py-1 text-[12.5px] font-extrabold text-[var(--accent)] active:bg-black/5", children: "Undo" })] })), suggestOpen && (_jsxs("div", { className: "absolute inset-0 z-[70]", children: [_jsx("button", { type: "button", "aria-label": "Close suggest", onClick: () => setSuggestOpen(false), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet no-scrollbar absolute inset-x-0 bottom-0 max-h-[88%] overflow-y-auto rounded-t-[18px] bg-[var(--sheet)] px-5 pb-7 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex shrink-0", children: _jsx(SpiderWebIcon, { size: 24 }) }), _jsx("p", { className: "min-w-0 flex-1 text-[16px] font-extrabold", children: "Suggest a signal" }), _jsx("button", { type: "button", "aria-label": "Close suggest", onClick: () => setSuggestOpen(false), className: "shrink-0 text-[var(--muted)]", children: _jsx(X, { size: 20 }) })] }), _jsx("p", { className: "mt-5 text-[13px] font-bold", children: "Group" }), _jsx("div", { className: "mt-2.5 flex flex-wrap gap-1.5", children: SUGGY_GROUPS.map((group) => (_jsx("button", { type: "button", onClick: () => setSuggestGroup(group), "aria-pressed": suggestGroup === group, className: `rounded-full px-3 py-2 text-[12px] font-bold ${suggestGroup === group
                                                                    ? "bg-white text-black"
                                                                    : "border border-white/15 bg-[#1a1a1e] text-[#d8d8de] active:bg-[#26262d]"}`, children: group }, group))) }), _jsx("label", { className: "mt-5 block text-[13px] font-bold", htmlFor: "suggest-title", children: "Title" }), _jsx("input", { id: "suggest-title", type: "text", value: suggestTitle, onChange: (e) => setSuggestTitle(e.target.value), placeholder: "Name your signal", className: "mt-2 h-11 w-full rounded-[13px] border border-white/10 bg-[#1d1d21] px-3.5 text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), _jsx("label", { className: "mt-4 block text-[13px] font-bold", htmlFor: "suggest-body", children: "Body" }), _jsx("textarea", { id: "suggest-body", value: suggestBody, onChange: (e) => setSuggestBody(e.target.value), rows: 4, placeholder: "What should the group see?", className: "mt-2 w-full resize-none rounded-[13px] border border-white/10 bg-[#1d1d21] px-3.5 py-3 text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), _jsx("label", { className: "mt-4 block text-[13px] font-bold", htmlFor: "suggest-tags", children: "Hashtags" }), _jsx("input", { id: "suggest-tags", type: "text", value: suggestTags, onChange: (e) => setSuggestTags(e.target.value), placeholder: "#github #opensource", className: "mt-2 h-11 w-full rounded-[13px] border border-white/10 bg-[#1d1d21] px-3.5 text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), _jsx("p", { className: "mt-4 rounded-[12px] border border-white/[0.08] bg-white/[0.03] px-3.5 py-3 text-[12.5px] leading-relaxed text-[var(--muted)]", children: "Your signal goes to the group for voting. It appears in Suggy only if it passes 80%." }), _jsxs("div", { className: "mt-5 flex gap-2", children: [_jsx("button", { type: "button", onClick: () => setSuggestOpen(false), className: "h-11 flex-1 rounded-full bg-[var(--btn)] text-[14px] font-bold text-white active:bg-[var(--btn-active)]", children: "Cancel" }), _jsx("button", { type: "button", onClick: submitSuggestion, disabled: !suggestGroup || !suggestTitle.trim() || !suggestBody.trim() || suggestBusy, className: "h-11 flex-[1.4] rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de] disabled:opacity-40", children: suggestBusy ? "Sending…" : "Send to group" })] })] })] })), lightbox && lightboxSignal && (_jsxs("div", { className: "anim-fade absolute inset-0 z-[85] flex flex-col bg-black", children: [_jsxs("div", { className: "flex h-[52px] shrink-0 items-center justify-between px-3", children: [_jsxs("span", { className: "rounded-full bg-white/[0.08] px-2.5 py-1 text-[12px] font-bold text-white", children: [lightbox.index + 1, "/", lightboxSignal.images.length] }), _jsx("button", { type: "button", "aria-label": "Close image", onClick: () => setLightbox(null), className: "flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-white active:bg-white/[0.16]", children: _jsx(X, { size: 20, strokeWidth: 2.2 }) })] }), _jsxs("div", { className: "relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6", children: [_jsx("img", { src: lightboxSignal.images[lightbox.index].src, alt: lightboxSignal.images[lightbox.index].alt, className: "max-h-full w-auto max-w-full rounded-[12px] object-contain" }), lightboxSignal.images.length > 1 && (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", "aria-label": "Previous image", onClick: () => setLightbox({
                                                                        signalId: lightboxSignal.id,
                                                                        index: (lightbox.index - 1 + lightboxSignal.images.length) %
                                                                            lightboxSignal.images.length,
                                                                    }), className: "absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm active:bg-black/75", children: _jsx(ChevronLeft, { size: 20, strokeWidth: 2.4 }) }), _jsx("button", { type: "button", "aria-label": "Next image", onClick: () => setLightbox({
                                                                        signalId: lightboxSignal.id,
                                                                        index: (lightbox.index + 1) % lightboxSignal.images.length,
                                                                    }), className: "absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm active:bg-black/75", children: _jsx(ChevronRight, { size: 20, strokeWidth: 2.4 }) })] }))] }), lightboxSignal.images.length > 1 && (_jsx("div", { className: "flex shrink-0 items-center justify-center gap-1.5 pb-7", children: lightboxSignal.images.map((image, i) => (_jsx("button", { type: "button", "aria-label": `Show image ${i + 1}`, onClick: () => setLightbox({ signalId: lightboxSignal.id, index: i }), className: `h-[7px] rounded-full transition-all ${i === lightbox.index ? "w-5 bg-white" : "w-[7px] bg-white/35"}` }, image.alt))) }))] })), sheet && (_jsxs("div", { className: "absolute inset-0 z-50", children: [_jsx("button", { type: "button", "aria-label": "Close", onClick: () => setSheet(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet no-scrollbar absolute inset-x-0 bottom-0 max-h-[86%] overflow-y-auto rounded-t-[18px] bg-[var(--sheet)] px-5 pb-7 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), sheet === "networked" ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex text-white", children: _jsx(SpiderWebIcon, { size: 22 }) }), _jsxs("p", { className: "min-w-0 flex-1 text-[15px] font-bold", children: ["Networked with \u00B7 ", accounts.length] }), _jsx("button", { type: "button", "aria-label": "Close networked accounts", onClick: () => setSheet(null), className: "text-[var(--muted)]", children: _jsx(X, { size: 20 }) })] }), _jsxs("div", { className: "mt-3.5 flex h-11 items-center gap-2.5 rounded-[12px] bg-[#232327] px-3", children: [_jsx(Search, { size: 18, strokeWidth: 2.2, className: "shrink-0 text-[var(--muted)]" }), _jsx("input", { type: "text", value: netQuery, onChange: (e) => setNetQuery(e.target.value), placeholder: "Search network", "aria-label": "Search network", className: "min-w-0 flex-1 bg-transparent text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), netQuery && (_jsx("button", { type: "button", "aria-label": "Clear search", onClick: () => setNetQuery(""), className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[var(--muted)] active:bg-white/20", children: _jsx(X, { size: 14, strokeWidth: 2.6 }) }))] }), searching && filteredAccounts.length === 0 && filteredSuggested.length === 0 ? (_jsxs("div", { className: "flex flex-col items-center px-6 py-10 text-center", children: [_jsx("span", { "aria-hidden": true, className: "inline-flex opacity-50", children: _jsx(SpiderWebIcon, { size: 34 }) }), _jsx("p", { className: "mt-3 text-[14px] font-semibold text-[var(--muted)] [overflow-wrap:anywhere]", children: `No accounts match "${netQuery.trim()}"` })] })) : (_jsxs(_Fragment, { children: [filteredAccounts.length > 0 ? (_jsx("div", { className: "mt-2", children: filteredAccounts.map((a) => {
                                                                                const isRemoving = removing.has(a.handle);
                                                                                return (_jsx("div", { className: "overflow-hidden border-b border-[var(--line)] last:border-b-0", style: {
                                                                                        maxHeight: isRemoving ? 0 : 76,
                                                                                        opacity: isRemoving ? 0 : 1,
                                                                                        transform: isRemoving ? "translateX(14px)" : "translateX(0)",
                                                                                        borderBottomColor: isRemoving ? "transparent" : undefined,
                                                                                        transition: "max-height 0.3s ease, opacity 0.25s ease, transform 0.3s ease",
                                                                                    }, children: _jsxs("div", { className: "flex items-center gap-3 py-3", children: [_jsx(AccountAvatar, { account: a }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[14.5px] font-bold", children: a.name }), _jsxs("span", { className: "mt-0.5 block truncate text-[12.5px] text-[var(--muted)]", children: [a.handle, " \u00B7 ", a.category] })] }), _jsxs("span", { className: "flex shrink-0 items-center gap-1 text-[12px] font-bold text-[var(--muted)]", children: [_jsx(Check, { size: 14, strokeWidth: 3 }), "Networked"] }), _jsx("button", { type: "button", "aria-label": `More options for ${a.name}`, disabled: isRemoving, onClick: () => setMenuAccount(a), className: "-mr-1.5 flex h-10 w-9 shrink-0 items-center justify-center rounded-full text-[#c9c9d1] transition hover:bg-white/[0.07] active:bg-white/[0.12]", children: _jsx(MoreVertical, { size: 20, strokeWidth: 2.2 }) })] }) }, a.handle));
                                                                            }) })) : (!searching &&
                                                                            accounts.length === 0 && (_jsxs("div", { className: "flex flex-col items-center px-6 py-10 text-center", children: [_jsx("span", { "aria-hidden": true, className: "inline-flex opacity-50", children: _jsx(SpiderWebIcon, { size: 34 }) }), _jsx("p", { className: "mt-3 text-[14px] font-semibold text-[var(--muted)]", children: "No network connections yet" })] }))), filteredSuggested.length > 0 ? (_jsxs("div", { className: "mt-4 border-t border-[var(--line)] pt-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Sparkles, { size: 16, strokeWidth: 2.2, className: "shrink-0 text-[#c9c9d1]" }), _jsx("h3", { className: "text-[14px] font-bold", children: "Suggested to network" })] }), _jsx("div", { className: "mt-1", children: filteredSuggested.map((a) => {
                                                                                        const isJoining = joining.has(a.handle);
                                                                                        return (_jsx("div", { className: "overflow-hidden border-b border-[var(--line)] last:border-b-0", style: {
                                                                                                maxHeight: isJoining ? 0 : 76,
                                                                                                opacity: isJoining ? 0 : 1,
                                                                                                transform: isJoining ? "translateX(-14px)" : "translateX(0)",
                                                                                                borderBottomColor: isJoining ? "transparent" : undefined,
                                                                                                transition: "max-height 0.3s ease, opacity 0.25s ease, transform 0.3s ease",
                                                                                            }, children: _jsxs("div", { className: "flex items-center gap-3 py-3", children: [_jsx(AccountAvatar, { account: a }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[14.5px] font-bold", children: a.name }), _jsxs("span", { className: "mt-0.5 block truncate text-[12.5px] text-[var(--muted)]", children: [a.handle, " \u00B7 ", a.category] })] }), _jsx("button", { type: "button", "aria-label": `Network with ${a.name}`, disabled: isJoining, onClick: () => networkAccount(a), className: "shrink-0 rounded-[10px] border border-[rgba(212,212,222,0.45)] bg-[#1c1c21] px-3.5 py-2 text-[12.5px] font-bold text-white transition hover:border-[rgba(212,212,222,0.75)] hover:bg-[#26262d] active:bg-[#32323a] disabled:opacity-50", children: "Network" })] }) }, a.handle));
                                                                                    }) })] })) : (!searching && (_jsxs("div", { className: "mt-4 border-t border-[var(--line)] pt-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Sparkles, { size: 16, strokeWidth: 2.2, className: "shrink-0 text-[#c9c9d1]" }), _jsx("h3", { className: "text-[14px] font-bold", children: "Suggested to network" })] }), _jsx("p", { className: "py-4 text-center text-[12.5px] font-medium text-[var(--faint)]", children: "No more suggestions" })] })))] })), _jsx("p", { className: "mt-3 text-center text-[12px] text-[var(--faint)]", children: "Sample accounts for preview" })] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center gap-3", children: [avatarRemoved ? (_jsx("span", { className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold text-white ring-1 ring-[var(--avatar-ring)]", style: { background: "linear-gradient(150deg,#3a3a41,#141417)" }, children: "SC" })) : (_jsx("img", { src: avatarUrl, alt: "Scorptec Comps", className: "h-11 w-11 rounded-full bg-black object-contain ring-1 ring-[var(--avatar-ring)]" })), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "text-[15px] font-bold", children: "Share profile" }), _jsx("p", { className: "truncate text-[13px] text-[var(--muted)]", children: "Scorptec Comps \u00B7 @scorptec_comps" })] }), _jsx("button", { type: "button", "aria-label": "Close share", onClick: () => setSheet(null), className: "text-[var(--muted)]", children: _jsx(X, { size: 20 }) })] }), _jsxs("button", { type: "button", onClick: copyLink, className: "mt-5 flex w-full items-center gap-3 rounded-xl bg-[var(--sheet-row)] px-4 py-3.5 text-left active:bg-[var(--sheet-row-active)]", children: [_jsx("span", { className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--btn)] text-[var(--ink)]", children: copied ? _jsx(Check, { size: 17, className: "text-[#12b76a]" }) : _jsx(Copy, { size: 16 }) }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-[14px] font-bold", children: copied ? "Copied" : "Copy link" }), _jsx("span", { className: "block truncate text-[12.5px] text-[var(--muted)]", children: "@scorptec_comps" })] }), copied && _jsx("span", { className: "shrink-0 text-[12.5px] font-bold text-[#12b76a]", children: "Copied" })] })] }))] })] })), drawer !== "closed" && (_jsxs("div", { className: "absolute inset-0 z-[65]", children: [_jsx("button", { type: "button", "aria-label": "Close menu", onClick: closeDrawer, className: `absolute inset-0 h-full w-full bg-black/60 backdrop-blur-[2px] ${drawer === "closing" ? "anim-fade-out" : "anim-fade"}` }), _jsxs("div", { role: "dialog", "aria-label": "De'System menu", className: `absolute inset-y-0 left-0 flex w-[72%] flex-col bg-[#101012] text-white shadow-[24px_0_48px_rgba(0,0,0,0.5)] ${drawer === "closing" ? "anim-drawer-out" : "anim-drawer-in"}`, children: [_jsxs("div", { className: "flex shrink-0 items-center justify-between px-4 pb-1 pt-4", children: [_jsxs("div", { className: "flex items-center gap-2.5", children: [_jsx("span", { className: "flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--accent)] text-[15px] font-extrabold leading-none text-white", children: "%" }), _jsx("span", { className: "text-[15px] font-bold", children: "De\u2019System" })] }), _jsx("button", { type: "button", "aria-label": "Close menu", onClick: closeDrawer, className: "flex h-8 w-8 items-center justify-center rounded-full text-[#a8a8ad] active:bg-white/10", children: _jsx(X, { size: 19, strokeWidth: 2.2 }) })] }), _jsxs("div", { className: "no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4", children: [_jsx("p", { className: "px-2.5 pb-1.5 pt-4 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#8a8a91]", children: "Explore" }), DRAWER_EXPLORE.map(({ label, Icon }) => (_jsxs("button", { type: "button", onClick: () => selectDrawerItem(label), "aria-current": drawerActive === label ? "page" : undefined, className: `flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2.5 text-left text-[14px] font-semibold ${drawerActive === label ? "bg-[#26262b] text-white" : "text-[#e8e8ec] active:bg-white/[0.06]"}`, children: [_jsx(Icon, { size: 19, strokeWidth: 2, className: drawerActive === label ? "shrink-0 text-white" : "shrink-0 text-[#c9c9d1]" }), _jsx("span", { className: "[overflow-wrap:anywhere]", children: label })] }, label))), _jsx("div", { "aria-hidden": true, className: "mx-2.5 mt-3 border-t border-white/[0.08]" }), _jsx("p", { className: "px-2.5 pb-1.5 pt-4 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#8a8a91]", children: "Your work" }), DRAWER_WORK.map(({ label, Icon }) => (_jsxs("button", { type: "button", onClick: () => selectDrawerItem(label), "aria-current": drawerActive === label ? "page" : undefined, className: `flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2.5 text-left text-[14px] font-semibold ${drawerActive === label ? "bg-[#26262b] text-white" : "text-[#e8e8ec] active:bg-white/[0.06]"}`, children: [_jsx(Icon, { size: 19, strokeWidth: 2, className: drawerActive === label ? "shrink-0 text-white" : "shrink-0 text-[#c9c9d1]" }), _jsx("span", { className: "[overflow-wrap:anywhere]", children: label })] }, label))), _jsx("div", { "aria-hidden": true, className: "min-h-8 flex-1" }), _jsx("p", { className: "px-2.5 pb-2 pt-4 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#8a8a91]", children: "Company" }), _jsx("div", { className: "flex flex-wrap gap-x-4 gap-y-1.5 px-2.5", children: ["About", "Contact", "Privacy", "Terms"].map((label) => (_jsx("button", { type: "button", onClick: () => demoDrawerAction(label), className: "text-[12px] font-medium text-[#9a9aa2] active:text-white", children: label }, label))) }), _jsx("p", { className: "px-2.5 pt-2.5 text-[11px] leading-relaxed text-[#6e6e76] [overflow-wrap:anywhere]", children: "\u00A9 2026 De\u2019System \u00B7 From C. Levi Company" }), _jsx("div", { "aria-hidden": true, className: "mx-2.5 mt-4 border-t border-white/[0.08]" }), _jsxs("div", { className: "pt-2", children: [_jsxs("button", { type: "button", onClick: () => demoDrawerAction("Captain Levi"), className: "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[14px] font-semibold text-[#e8e8ec] active:bg-white/[0.06]", children: [_jsx("span", { className: "octagon flex h-[34px] w-[34px] shrink-0 items-center justify-center bg-white/35", children: _jsx("span", { className: "octagon flex h-[31px] w-[31px] items-center justify-center bg-[#2a2a33] text-[11px] font-extrabold text-white", children: "CL" }) }), _jsx("span", { className: "[overflow-wrap:anywhere]", children: "Captain Levi" })] }), _jsxs("button", { type: "button", onClick: () => demoDrawerAction("Settings"), className: "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2.5 text-left text-[14px] font-semibold text-[#e8e8ec] active:bg-white/[0.06]", children: [_jsx("span", { className: "flex w-[34px] shrink-0 items-center justify-center", children: _jsx(Settings, { size: 19, strokeWidth: 2, className: "text-[#c9c9d1]" }) }), _jsx("span", { children: "Settings" })] }), _jsxs("button", { type: "button", onClick: () => demoDrawerAction("Sign out"), className: "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2.5 text-left text-[14px] font-semibold text-[#e8e8ec] active:bg-white/[0.06]", children: [_jsx("span", { className: "flex w-[34px] shrink-0 items-center justify-center", children: _jsx(LogOut, { size: 19, strokeWidth: 2, className: "text-[#c9c9d1]" }) }), _jsx("span", { children: "Sign out" })] })] })] })] })] })), createGroupSheet && (_jsxs("div", { className: "absolute inset-0 z-[70]", children: [_jsx("button", { type: "button", "aria-label": "Close create a group", onClick: () => setCreateGroupSheet(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet no-scrollbar absolute inset-x-0 bottom-0 max-h-[88%] overflow-y-auto rounded-t-[18px] bg-[var(--sheet)] px-5 pb-7 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("span", { "aria-hidden": true, className: "web-swirl inline-flex shrink-0", children: _jsx(SpiderWebIcon, { size: 24 }) }), _jsx("p", { className: "min-w-0 flex-1 text-[16px] font-extrabold", children: "Create a group" }), _jsx("button", { type: "button", "aria-label": "Close create a group", onClick: () => setCreateGroupSheet(null), className: "shrink-0 text-[var(--muted)]", children: _jsx(X, { size: 20 }) })] }), _jsx("label", { className: "mt-5 block text-[13px] font-bold", htmlFor: "group-name", children: "Group name" }), _jsx("input", { id: "group-name", type: "text", value: draftGroupName, onChange: (e) => setDraftGroupName(e.target.value), placeholder: "Name your group", className: "mt-2 h-11 w-full rounded-[13px] border border-white/10 bg-[#1d1d21] px-3.5 text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), _jsx("p", { className: "mt-5 text-[13px] font-bold", children: "Interest" }), _jsx("div", { className: "mt-2.5 flex flex-wrap gap-1.5", children: INTERESTS.map((interest) => (_jsx("button", { type: "button", onClick: () => setDraftInterestId(interest.id), "aria-pressed": draftInterestId === interest.id, className: `rounded-full px-3 py-2 text-[12px] font-bold ${draftInterestId === interest.id
                                                                    ? "bg-white text-black"
                                                                    : "border border-white/15 bg-[#1a1a1e] text-[#d8d8de] active:bg-[#26262d]"}`, children: interest.name }, interest.id))) }), _jsxs("div", { className: "mt-6 flex gap-2", children: [_jsx("button", { type: "button", onClick: () => setCreateGroupSheet(null), className: "h-11 flex-1 rounded-full bg-[var(--btn)] text-[14px] font-bold text-white active:bg-[var(--btn-active)]", children: "Cancel" }), _jsx("button", { type: "button", onClick: submitCreateGroup, disabled: !draftGroupName.trim() || createGroupBusy, className: "h-11 flex-[1.4] rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de] disabled:opacity-40", children: createGroupBusy ? "Creating…" : "Create group" })] })] })] })), summaryBook && (_jsxs("div", { className: "absolute inset-0 z-[70]", children: [_jsx("button", { type: "button", "aria-label": "Close summary", onClick: () => setSummaryBookId(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet no-scrollbar absolute inset-x-0 bottom-0 max-h-[88%] overflow-y-auto rounded-t-[18px] bg-[var(--sheet)] px-5 pb-7 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex items-center gap-3.5", children: [_jsx(BookCover, { book: summaryBook, className: "h-[76px] w-[55px]" }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "text-[16px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: summaryBook.title }), _jsxs("p", { className: "mt-1 text-[12.5px] font-medium text-[var(--muted)]", children: [summaryBook.author, " \u00B7 ", priceLabel(summaryBook)] })] }), _jsx("button", { type: "button", "aria-label": "Close summary", onClick: () => setSummaryBookId(null), className: "shrink-0 text-[var(--muted)]", children: _jsx(X, { size: 20 }) })] }), _jsx("h3", { className: "mt-5 text-[15px] font-extrabold", children: "Summary" }), summaryBook.summary.map((paragraph) => (_jsx("p", { className: "mt-2 text-[13.5px] leading-relaxed text-[#d8d8de]", children: paragraph }, paragraph.slice(0, 24)))), _jsx("h3", { className: "mt-5 text-[15px] font-extrabold", children: "Key takeaways" }), _jsx("ul", { className: "mt-2.5 space-y-2.5", children: summaryBook.takeaways.map((takeaway) => (_jsxs("li", { className: "flex gap-2.5 text-[13.5px] leading-relaxed text-[#d8d8de]", children: [_jsx("span", { className: "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10", children: _jsx(Check, { size: 12, strokeWidth: 3 }) }), _jsx("span", { className: "[overflow-wrap:anywhere]", children: takeaway })] }, takeaway))) }), _jsx("button", { type: "button", onClick: () => {
                                                                const book = summaryBook;
                                                                setSummaryBookId(null);
                                                                openBook(book.id);
                                                            }, className: "mt-6 h-11 w-full rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de]", children: "View book" })] })] })), reviewBook && (_jsxs("div", { className: "absolute inset-0 z-[70]", children: [_jsx("button", { type: "button", "aria-label": "Close write a review", onClick: () => setReviewBookId(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet no-scrollbar absolute inset-x-0 bottom-0 max-h-[88%] overflow-y-auto rounded-t-[18px] bg-[var(--sheet)] px-5 pb-7 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex items-center gap-3.5", children: [_jsx(BookCover, { book: reviewBook, className: "h-[64px] w-[46px]" }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "text-[15px] font-extrabold leading-tight [overflow-wrap:anywhere]", children: "Write a review" }), _jsx("p", { className: "mt-0.5 truncate text-[12.5px] font-medium text-[var(--muted)]", children: reviewBook.title })] }), _jsx("button", { type: "button", "aria-label": "Close write a review", onClick: () => setReviewBookId(null), className: "shrink-0 text-[var(--muted)]", children: _jsx(X, { size: 20 }) })] }), _jsx("p", { className: "mt-5 text-[13px] font-bold", children: "Your rating" }), _jsxs("div", { className: "mt-2 flex gap-1.5", children: [[1, 2, 3, 4, 5].map((stars) => (_jsx("button", { type: "button", "aria-label": `${stars} star${stars === 1 ? "" : "s"}`, "aria-pressed": draftRating === stars, onClick: () => setDraftRating(stars), className: "flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] active:bg-white/[0.12]", children: _jsx(Star, { size: 24, strokeWidth: 1.8, className: stars <= draftRating ? "fill-white text-white" : "text-[#8a8a91]" }) }, stars))), draftRating > 0 && (_jsxs("span", { className: "ml-1 self-center text-[13px] font-bold text-[var(--muted)]", children: [draftRating, "/5"] }))] }), _jsx("label", { className: "mt-5 block text-[13px] font-bold", htmlFor: "review-text", children: "Your review" }), _jsx("textarea", { id: "review-text", value: draftText, onChange: (e) => setDraftText(e.target.value), rows: 4, placeholder: "What did you take from this book?", className: "mt-2 w-full resize-none rounded-[13px] border border-white/10 bg-[#1d1d21] px-3.5 py-3 text-[14px] font-medium text-white outline-none placeholder:text-[var(--faint)]" }), _jsxs("div", { className: "mt-4 flex gap-2", children: [_jsx("button", { type: "button", onClick: () => setReviewBookId(null), className: "h-11 flex-1 rounded-full bg-[var(--btn)] text-[14px] font-bold text-white active:bg-[var(--btn-active)]", children: "Cancel" }), _jsx("button", { type: "button", onClick: submitReview, disabled: draftRating === 0 || reviewBusy, className: "h-11 flex-[1.4] rounded-full bg-white text-[14px] font-bold text-black active:bg-[#d9d9de] disabled:opacity-40", children: reviewBusy ? "Posting…" : "Post review" })] })] })] })), removeBook && (_jsxs("div", { className: "absolute inset-0 z-[80]", children: [_jsx("button", { type: "button", "aria-label": "Cancel remove listing", onClick: () => setRemoveBookId(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet absolute inset-x-0 bottom-0 rounded-t-[18px] bg-[var(--sheet)] px-5 pb-6 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex flex-col items-center px-2 text-center", children: [_jsx(BookCover, { book: removeBook, className: "h-[84px] w-[61px]" }), _jsxs("p", { className: "mt-3 text-[16px] font-extrabold [overflow-wrap:anywhere]", children: ["Remove \u201C", removeBook.title, "\u201D?"] }), _jsx("p", { className: "mt-1.5 text-[13.5px] leading-relaxed text-[var(--muted)]", children: "It will come off Ebooku for everyone. You can undo straight after." })] }), _jsxs("div", { className: "mt-5 flex gap-2", children: [_jsx("button", { type: "button", onClick: () => setRemoveBookId(null), className: "h-11 flex-1 rounded-[12px] bg-[var(--btn)] text-[14.5px] font-bold text-[var(--ink)] active:bg-[var(--btn-active)]", children: "Cancel" }), _jsx("button", { type: "button", onClick: () => confirmRemoveBook(removeBook), disabled: bookBusy.has(`remove-${removeBook.id}`), className: "h-11 flex-1 rounded-[12px] bg-[var(--accent)] text-[14.5px] font-bold text-white active:bg-[#e0264c] disabled:opacity-50", children: "Remove" })] })] })] })), menuAccount && (_jsxs("div", { className: "absolute inset-0 z-[70]", children: [_jsx("button", { type: "button", "aria-label": "Close account options", onClick: () => setMenuAccount(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet absolute inset-x-0 bottom-0 rounded-t-[18px] bg-[var(--sheet)] px-5 pb-6 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex items-center gap-3 pb-1", children: [_jsx(AccountAvatar, { account: menuAccount, size: 42 }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block truncate text-[15px] font-bold", children: menuAccount.name }), _jsx("span", { className: "mt-0.5 block truncate text-[12.5px] text-[var(--muted)]", children: menuAccount.handle })] })] }), _jsxs("div", { className: "mt-2", children: [_jsx(SheetRow, { Icon: User, label: "View profile", onClick: () => {
                                                                        const handle = menuAccount.handle;
                                                                        setMenuAccount(null);
                                                                        showToast(`Viewing ${handle}`);
                                                                    } }), _jsx(SheetRow, { Icon: MessageCircle, label: "Message", onClick: () => {
                                                                        const handle = menuAccount.handle;
                                                                        setMenuAccount(null);
                                                                        showToast(`Message ${handle}`);
                                                                    } }), _jsx(SheetRow, { Icon: UserMinus, label: "Denetwork", onClick: () => {
                                                                        const account = menuAccount;
                                                                        setMenuAccount(null);
                                                                        removeAccount(account, "Denetworked");
                                                                    } }), _jsx(SheetRow, { Icon: Ban, label: "Block", danger: true, onClick: () => {
                                                                        const account = menuAccount;
                                                                        setMenuAccount(null);
                                                                        setBlockAccount(account);
                                                                    } })] }), _jsx("button", { type: "button", onClick: () => setMenuAccount(null), className: "mt-4 w-full rounded-[12px] bg-[var(--btn)] py-3 text-[14.5px] font-bold text-[var(--ink)] active:bg-[var(--btn-active)]", children: "Cancel" })] })] })), blockAccount && (_jsxs("div", { className: "absolute inset-0 z-[80]", children: [_jsx("button", { type: "button", "aria-label": "Cancel block", onClick: () => setBlockAccount(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet absolute inset-x-0 bottom-0 rounded-t-[18px] bg-[var(--sheet)] px-5 pb-6 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex flex-col items-center px-2 text-center", children: [_jsx(AccountAvatar, { account: blockAccount, size: 52 }), _jsxs("p", { className: "mt-3 text-[16px] font-extrabold [overflow-wrap:anywhere]", children: ["Block ", blockAccount.handle, "?"] }), _jsx("p", { className: "mt-1.5 text-[13.5px] leading-relaxed text-[var(--muted)]", children: "They will be removed from your network and won\u2019t be able to network with you." })] }), _jsxs("div", { className: "mt-5 flex gap-2", children: [_jsx("button", { type: "button", onClick: () => setBlockAccount(null), className: "h-11 flex-1 rounded-[12px] bg-[var(--btn)] text-[14.5px] font-bold text-[var(--ink)] active:bg-[var(--btn-active)]", children: "Cancel" }), _jsx("button", { type: "button", onClick: () => {
                                                                        const account = blockAccount;
                                                                        setBlockAccount(null);
                                                                        removeAccount(account, "Blocked");
                                                                    }, className: "h-11 flex-1 rounded-[12px] bg-[var(--accent)] text-[14.5px] font-bold text-white active:bg-[#e0264c]", children: "Block" })] })] })] })), photoSheet && (_jsxs("div", { className: "absolute inset-0 z-[75]", children: [_jsx("button", { type: "button", "aria-label": "Close photo options", onClick: () => setPhotoSheet(null), className: "anim-fade absolute inset-0 h-full w-full bg-[var(--scrim)]" }), _jsxs("div", { className: "anim-sheet absolute inset-x-0 bottom-0 rounded-t-[18px] bg-[var(--sheet)] px-5 pb-6 pt-2.5 text-[var(--ink)]", children: [_jsx("div", { "aria-hidden": true, className: "mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--line-strong)]" }), _jsxs("div", { className: "flex items-center gap-3 pb-1", children: [photoSheet === "profile" ? (avatarRemoved ? (_jsx("span", { className: "octagon flex h-[42px] w-[42px] shrink-0 items-center justify-center text-[13px] font-extrabold text-white", style: { background: "linear-gradient(150deg,#3a3a41,#141417)" }, children: "SC" })) : (_jsx("span", { className: "octagon block h-[42px] w-[42px] shrink-0 overflow-hidden bg-black", children: _jsx("img", { src: avatarUrl, alt: "Scorptec Comps", className: "h-full w-full scale-[1.18] object-cover" }) }))) : bannerRemoved ? (_jsx("span", { "aria-hidden": true, className: "block h-[42px] w-[58px] shrink-0 rounded-[8px]", style: { background: "linear-gradient(155deg,#2e2e34,#101013)" } })) : (_jsx("img", { src: bannerUrl, alt: "Banner photo", className: "h-[42px] w-[58px] shrink-0 rounded-[8px] object-cover" })), _jsx("p", { className: "min-w-0 flex-1 text-[15px] font-bold", children: photoSheet === "profile" ? "Profile photo" : "Banner photo" }), _jsx("button", { type: "button", "aria-label": "Close photo options", onClick: () => setPhotoSheet(null), className: "text-[var(--muted)]", children: _jsx(X, { size: 20 }) })] }), _jsxs("div", { className: "mt-2", children: [_jsx(SheetRow, { Icon: Camera, label: photoSheet === "profile" ? "Change profile photo" : "Change banner photo", onClick: () => {
                                                                        const kind = photoSheet;
                                                                        setPhotoSheet(null);
                                                                        showToast(kind === "profile" ? "Choose a profile photo" : "Choose a banner photo");
                                                                    } }), !(photoSheet === "profile" ? avatarRemoved : bannerRemoved) && (_jsx(SheetRow, { Icon: Trash2, label: photoSheet === "profile" ? "Remove profile photo" : "Remove banner photo", danger: true, onClick: () => removePhoto(photoSheet) }))] }), _jsx("button", { type: "button", onClick: () => setPhotoSheet(null), className: "mt-4 w-full rounded-[12px] bg-[var(--btn)] py-3 text-[14.5px] font-bold text-[var(--ink)] active:bg-[var(--btn-active)]", children: "Cancel" })] })] }))] }) })] })] })] }));
}
/* Bold double chevrons — the Suggy vote icon (signal boost, not triangles). */
function DoubleChevron({ direction, size = 19 }) {
    return (_jsx("svg", { "aria-hidden": true, width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "3.4", strokeLinecap: "round", strokeLinejoin: "round", children: direction === "up" ? (_jsxs(_Fragment, { children: [_jsx("polyline", { points: "4.5,12.5 12,5 19.5,12.5" }), _jsx("polyline", { points: "4.5,19.5 12,12 19.5,19.5" })] })) : (_jsxs(_Fragment, { children: [_jsx("polyline", { points: "4.5,11.5 12,19 19.5,11.5" }), _jsx("polyline", { points: "4.5,4.5 12,12 19.5,4.5" })] })) }));
}
/* Octagon double-chevron vote button with the count beside the icon.
   Selected: white filled octagon, black chevrons. No visible words. */
function VoteButton({ direction, count, selected, label, onVote, }) {
    return (_jsxs("button", { type: "button", "aria-label": label, "aria-pressed": selected, onClick: (e) => {
            e.stopPropagation();
            onVote();
        }, className: "flex shrink-0 items-center gap-1.5 active:scale-95", style: { transition: "transform 0.15s ease" }, children: [_jsx("span", { className: `octagon flex h-[36px] w-[36px] items-center justify-center transition-colors duration-200 ${selected ? "bg-white text-black" : "bg-[#26262d] text-[#c9c9d1]"}`, children: _jsx(DoubleChevron, { direction: direction }) }), _jsx("span", { className: "anim-pop min-w-[16px] text-left text-[13px] font-extrabold text-white", children: count }, count)] }));
}
/* Honeycomb Pass Meter: ten octagon segments filling white in proportion
   to the pass rate, dashed marker after the eighth segment. */
function PassMeter({ rate, up, down }) {
    return (_jsxs("div", { className: "mt-4 border-t border-white/[0.07] pt-3", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[var(--faint)]", children: "Pass Meter" }), _jsxs("span", { className: "anim-pop text-[12px] font-extrabold text-white", children: [rate, "% up"] }, rate)] }), _jsxs("div", { className: "relative mt-1 pt-[20px]", children: [_jsx("span", { className: "absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-full border border-[rgba(212,212,222,0.4)] bg-[#1c1c21] px-1.5 py-px text-[9.5px] font-extrabold text-[#d8d8de]", style: { left: "80%" }, children: "80% pass" }), _jsx("span", { "aria-hidden": true, className: "absolute top-[19px] z-10 h-[20px] border-l border-dashed border-white/60", style: { left: "80%" } }), _jsx("div", { className: "flex gap-[5px]", role: "img", "aria-label": `${rate}% pass rate`, children: Array.from({ length: 10 }).map((_, i) => {
                            const fill = Math.min(1, Math.max(0, rate / 10 - i)) * 100;
                            return (_jsx("span", { className: "octagon relative block h-[18px] flex-1 overflow-hidden bg-[#26262d]", children: _jsx("span", { className: "absolute inset-y-0 left-0 bg-white", style: { width: `${fill}%`, transition: "width 0.4s ease" } }) }, i));
                        }) })] }), _jsxs("p", { className: "mt-2 text-[11.5px] font-semibold text-[var(--muted)]", children: [rate, "% pass rate \u00B7 ", up, " up \u00B7 ", down, " down \u00B7 Passed in-group"] })] }));
}
/* Signal action bar: double-chevron votes, comments, share, save, join. */
function SignalActions({ signal, vote, counts, joined, saved, commentTotal, onVote, onComment, onShare, onSave, onJoin, }) {
    return (_jsxs("div", { className: "mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/[0.07] pt-3", children: [_jsx(VoteButton, { direction: "up", count: counts.up, selected: vote === "up", label: `Upvote ${signal.title}`, onVote: () => onVote("up") }), _jsx(VoteButton, { direction: "down", count: counts.down, selected: vote === "down", label: `Downvote ${signal.title}`, onVote: () => onVote("down") }), _jsxs("button", { type: "button", "aria-label": `Comments on ${signal.title}`, onClick: (e) => {
                    e.stopPropagation();
                    onComment();
                }, className: "flex shrink-0 items-center gap-1.5 text-[#d8d8de] active:opacity-60", children: [_jsx(MessageCircle, { size: 20, strokeWidth: 2 }), _jsx("span", { className: "anim-pop text-[13px] font-extrabold text-white", children: commentTotal }, commentTotal)] }), _jsx("button", { type: "button", "aria-label": `Share ${signal.title}`, onClick: (e) => {
                    e.stopPropagation();
                    onShare();
                }, className: "flex h-9 w-8 shrink-0 items-center justify-center text-[#d8d8de] active:opacity-60", children: _jsx(Share2, { size: 19, strokeWidth: 2 }) }), _jsx("button", { type: "button", "aria-label": saved ? `Remove ${signal.title} from saved` : `Save ${signal.title}`, "aria-pressed": saved, onClick: (e) => {
                    e.stopPropagation();
                    onSave();
                }, className: "flex h-9 w-8 shrink-0 items-center justify-center text-[#d8d8de] active:opacity-60", children: _jsx(Bookmark, { size: 19, strokeWidth: 2, className: saved ? "fill-white text-white" : "" }) }), _jsx("span", { className: "ml-auto shrink-0", children: joined ? (_jsxs("span", { className: "flex items-center gap-1 rounded-full bg-white/[0.07] px-3 py-2 text-[12px] font-bold text-[#c9c9d1]", children: [_jsx(Check, { size: 13, strokeWidth: 3 }), "Joined"] })) : (_jsx("button", { type: "button", "aria-label": `Join group ${signal.group}`, onClick: (e) => {
                        e.stopPropagation();
                        onJoin();
                    }, className: "rounded-full bg-white px-3.5 py-2 text-[12px] font-extrabold text-black active:bg-[#d9d9de]", children: "Join group" })) })] }));
}
/* Signal image / carousel: swipe, arrows, dots, counter, tap for lightbox. */
function SignalCarousel({ signal, index, large = false, onIndex, onOpen, }) {
    const touchX = useRef(null);
    const count = signal.images.length;
    const safeIndex = Math.min(Math.max(index, 0), count - 1);
    const image = signal.images[safeIndex];
    return (_jsxs("div", { className: `relative mt-3 overflow-hidden rounded-[12px] bg-[#1a1a1e] ${large ? "aspect-[4/3]" : "aspect-[16/10]"}`, onClick: (e) => e.stopPropagation(), onTouchStart: (e) => {
            touchX.current = e.touches[0].clientX;
        }, onTouchEnd: (e) => {
            if (touchX.current === null || count < 2)
                return;
            const delta = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(delta) < 40)
                return;
            onIndex((safeIndex + (delta < 0 ? 1 : -1) + count) % count);
        }, children: [_jsx("button", { type: "button", "aria-label": `Open image: ${image.alt}`, onClick: (e) => {
                    e.stopPropagation();
                    onOpen(safeIndex);
                }, className: "absolute inset-0 h-full w-full", children: _jsx("img", { src: image.src, alt: image.alt, className: "anim-tab h-full w-full object-cover" }, image.src) }), count > 1 && (_jsxs(_Fragment, { children: [_jsxs("span", { className: "absolute right-2.5 top-2.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm", children: [safeIndex + 1, "/", count] }), _jsx("button", { type: "button", "aria-label": "Previous image", onClick: (e) => {
                            e.stopPropagation();
                            onIndex((safeIndex - 1 + count) % count);
                        }, className: "absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm active:bg-black/75", children: _jsx(ChevronLeft, { size: 17, strokeWidth: 2.4 }) }), _jsx("button", { type: "button", "aria-label": "Next image", onClick: (e) => {
                            e.stopPropagation();
                            onIndex((safeIndex + 1) % count);
                        }, className: "absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm active:bg-black/75", children: _jsx(ChevronRight, { size: 17, strokeWidth: 2.4 }) }), _jsx("span", { className: "absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5", children: signal.images.map((img, i) => (_jsx("button", { type: "button", "aria-label": `Show image ${i + 1}`, onClick: (e) => {
                                e.stopPropagation();
                                onIndex(i);
                            }, className: `h-[7px] rounded-full transition-all ${i === safeIndex ? "w-5 bg-white" : "w-[7px] bg-white/40"}` }, img.alt))) })] }))] }));
}
/* Silver line icon in an octagon tile with a silver halo (Find'em). */
function InterestIconTile({ interest, size }) {
    const { Icon } = interest;
    return (_jsx("span", { className: "octagon flex shrink-0 items-center justify-center bg-white/35", style: { width: size, height: size }, children: _jsx("span", { className: "octagon flex items-center justify-center text-[#e8e8ec]", style: {
                width: Math.max(size - 3, 10),
                height: Math.max(size - 3, 10),
                background: "linear-gradient(150deg,#2e2e35 0%,#1a1a1f 70%)",
            }, children: _jsx(Icon, { size: Math.round(size * 0.42), strokeWidth: 1.9 }) }) }));
}
/* Small live dot: white, no colour, gentle pulse. */
function LiveDot() {
    return (_jsx("span", { "aria-hidden": true, className: "h-[7px] w-[7px] shrink-0 animate-pulse rounded-full bg-white", style: { boxShadow: "0 0 6px rgba(255,255,255,0.8)" } }));
}
/* Overlapping CL / SC octagon initials. */
function AvatarStack() {
    return (_jsxs("span", { className: "flex shrink-0 items-center", "aria-hidden": true, children: [_jsx("span", { className: "relative z-10 inline-flex", children: _jsx(OctagonInitials, { initials: "CL", size: 22 }) }), _jsx("span", { className: "-ml-1.5 inline-flex", children: _jsx(OctagonInitials, { initials: "SC", size: 22 }) })] }));
}
/* Book cover: rounded corners, spine highlight down the left edge,
   silver inner edge and a deep shadow. No white tablet frame. */
function BookCover({ book, className, large = false }) {
    return (_jsxs("span", { className: `relative block shrink-0 overflow-hidden rounded-[10px] bg-[#1a1a1e] ${className}`, style: {
            boxShadow: large
                ? "0 24px 48px rgba(0,0,0,0.75), 0 4px 14px rgba(0,0,0,0.6)"
                : "0 10px 22px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.5)",
        }, children: [_jsx("img", { src: book.cover, alt: book.title, className: "absolute inset-0 h-full w-full object-cover" }), _jsx("span", { "aria-hidden": true, className: "absolute inset-y-0 left-0 w-[9px]", style: { background: "linear-gradient(to right, rgba(0,0,0,0.55), rgba(255,255,255,0.22) 45%, rgba(0,0,0,0.18) 80%, rgba(0,0,0,0))" } }), _jsx("span", { "aria-hidden": true, className: "absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/20" })] }));
}
/* White/silver stars, never yellow. */
function Stars({ rating, size = 15 }) {
    return (_jsx("span", { className: "inline-flex shrink-0 items-center gap-[2px]", "aria-label": `${formatAverage(rating)} out of 5 stars`, children: [1, 2, 3, 4, 5].map((star) => (_jsx(Star, { size: size, strokeWidth: 1.8, className: star <= Math.round(rating) ? "fill-white text-white" : "text-[#55555e]" }, star))) }));
}
function RatingLine({ book, stats, className = "", }) {
    if (stats.count === 0) {
        return (_jsx("p", { className: `whitespace-nowrap text-[12.5px] font-semibold text-[var(--muted)] ${className}`, children: "No ratings yet" }));
    }
    return (_jsxs("p", { className: `flex items-center gap-1.5 whitespace-nowrap ${className}`, "aria-label": `${book.title} rated ${formatAverage(stats.average)} from ${stats.count} reviews`, children: [_jsx(Stars, { rating: stats.average, size: 13 }), _jsx("span", { className: "text-[12.5px] font-extrabold", children: formatAverage(stats.average) }), _jsxs("span", { className: "text-[12.5px] font-semibold text-[var(--muted)]", children: ["(", stats.count, ")"] })] }));
}
/* Small octagon initials avatar with silver halo (CL author, SC reviewer). */
function OctagonInitials({ initials, size }) {
    return (_jsx("span", { className: "octagon flex shrink-0 items-center justify-center bg-white/35", style: { width: size, height: size }, children: _jsx("span", { className: "octagon flex items-center justify-center font-extrabold text-white", style: {
                width: Math.max(size - 3, 10),
                height: Math.max(size - 3, 10),
                fontSize: Math.max(Math.round(size * 0.3), 8),
                background: "linear-gradient(150deg,#33333b 0%,#1a1a1f 75%)",
            }, children: initials }) }));
}
function CameraEditButton({ label, size, glyph, className, onClick, }) {
    return (_jsx("button", { type: "button", "aria-label": label, onClick: onClick, className: `flex items-center justify-center rounded-full border-[1.5px] border-[#e8e8ec] bg-black text-white transition active:scale-95 ${className}`, style: { width: size, height: size, boxShadow: "0 2px 10px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,0,0,0.35)" }, children: _jsxs("svg", { "aria-hidden": true, width: glyph, height: glyph, viewBox: "0 0 24 24", fill: "none", stroke: "#ffffff", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M3.5 8.5A1.5 1.5 0 0 1 5 7h2.2l1.7-2.3a1.5 1.5 0 0 1 1.2-.6h3.8a1.5 1.5 0 0 1 1.2.6L16.8 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" }), _jsx("circle", { cx: "12", cy: "13", r: "3.4" }), _jsx("circle", { cx: "17.6", cy: "10", r: "0.65", fill: "#ffffff", stroke: "none" })] }) }));
}
function AccountAvatar({ account, size = 46 }) {
    return (_jsx("span", { className: "octagon flex shrink-0 items-center justify-center bg-white/35", style: { width: size, height: size }, children: _jsx("span", { className: "octagon flex items-center justify-center font-extrabold text-white", style: { width: size - 3, height: size - 3, fontSize: Math.round(size * 0.28), background: account.bg }, children: account.initials }) }));
}
/* Small honeycomb fade: 22px octagon tiles on a 25px pitch, alternate
   rows shifted by half a tile, stepping to solid black. */
const HONEYCOMB_ROWS = [0.14, 0.32, 0.5, 0.68, 0.84, 0.96];
const HONEYCOMB_TINTS = {
    "0-3": "rgba(254, 44, 85, 0.38)",
    "0-12": "rgba(37, 244, 238, 0.32)",
    "1-8": "rgba(254, 44, 85, 0.3)",
    "1-14": "rgba(37, 244, 238, 0.26)",
    "2-5": "rgba(37, 244, 238, 0.2)",
};
function HoneycombFade() {
    return (_jsxs("div", { "aria-hidden": true, className: "absolute inset-x-0 bottom-0 h-[102px] overflow-hidden", children: [HONEYCOMB_ROWS.map((opacity, row) => Array.from({ length: 17 }).map((_, col) => (_jsx("span", { className: "octagon absolute h-[22px] w-[22px]", style: {
                    left: col * 25 + (row % 2 ? 12.5 : 0) - 12,
                    top: row * 16,
                    background: HONEYCOMB_TINTS[`${row}-${col}`] ?? `rgba(0, 0, 0, ${opacity})`,
                } }, `${row}-${col}`)))), _jsx("div", { className: "absolute inset-x-0 bottom-0 h-[7px] bg-black" })] }));
}
const WEB_NODES = [
    [5, 7], [23, 3], [40, 11], [13, 21], [31, 33], [7, 38], [49, 4], [59, 17],
    [175, 7], [157, 3], [140, 11], [167, 21], [149, 33], [173, 38], [131, 4], [121, 17],
    [78, 3], [102, 3], [78, 41], [102, 41], [52, 40], [128, 40],
];
const WEB_LINKS = [
    [0, 1], [1, 2], [2, 6], [0, 3], [3, 4], [4, 5], [3, 1], [2, 7], [7, 6], [4, 20], [20, 18],
    [8, 9], [9, 10], [10, 14], [8, 11], [11, 12], [12, 13], [11, 9], [10, 15], [15, 14], [12, 21], [21, 19],
    [16, 6], [16, 17], [17, 14], [18, 19], [18, 20], [19, 21], [7, 16], [15, 17],
];
function NetworkWeb() {
    return (_jsxs("svg", { "aria-hidden": true, viewBox: "0 0 180 44", preserveAspectRatio: "xMidYMid slice", className: "absolute inset-0 h-full w-full", children: [WEB_LINKS.map(([a, b]) => (_jsx("line", { x1: WEB_NODES[a][0], y1: WEB_NODES[a][1], x2: WEB_NODES[b][0], y2: WEB_NODES[b][1], stroke: "rgba(212, 212, 222, 0.17)", strokeWidth: "0.7" }, `${a}-${b}`))), _jsx("ellipse", { cx: "90", cy: "22", rx: "54", ry: "17", fill: "rgba(28, 28, 33, 0.62)" }), WEB_NODES.map(([x, y], i) => (_jsx("circle", { cx: x, cy: y, r: "1.35", fill: "rgba(226, 226, 234, 0.4)" }, i)))] }));
}
function SpiderWebIcon({ size = 21 }) {
    const spokes = [
        [22, 12], [19.07, 19.07], [12, 22], [4.93, 19.07],
        [2, 12], [4.93, 4.93], [12, 2], [19.07, 4.93],
    ];
    return (_jsxs("svg", { "aria-hidden": true, width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "rgba(232, 232, 238, 0.92)", strokeWidth: "1.15", strokeLinejoin: "round", children: [spokes.map(([x, y]) => (_jsx("line", { x1: "12", y1: "12", x2: x, y2: y }, `${x}-${y}`))), _jsx("polygon", { points: "22,12 19.07,19.07 12,22 4.93,19.07 2,12 4.93,4.93 12,2 19.07,4.93" }), _jsx("polygon", { points: "18.5,12 16.6,16.6 12,18.5 7.4,16.6 5.5,12 7.4,7.4 12,5.5 16.6,7.4" }), _jsx("polygon", { points: "15.2,12 14.26,14.26 12,15.2 9.74,14.26 8.8,12 9.74,9.74 12,8.8 14.26,9.74" }), _jsx("circle", { cx: "12", cy: "12", r: "0.9", fill: "rgba(232, 232, 238, 0.92)", stroke: "none" })] }));
}
function SheetRow({ Icon, label, onClick, danger = false, }) {
    return (_jsxs("button", { type: "button", onClick: onClick, className: `flex w-full items-center gap-3.5 border-b border-[var(--line)] py-3.5 text-left last:border-b-0 active:opacity-60 ${danger ? "text-[#ff5c7a]" : ""}`, children: [_jsx(Icon, { size: 21, strokeWidth: 2, className: danger ? "text-[#ff5c7a]" : "text-[var(--ink)]" }), _jsx("span", { className: "text-[14.5px] font-semibold", children: label })] }));
}
function EmptyTab({ Icon, CardIcon = Upload, cardTitle, cardSubtitle, cardAction, emptyTitle, emptySubtitle, onCard, }) {
    return (_jsxs("div", { children: [_jsx("div", { className: "px-4 pt-3", children: _jsxs("button", { type: "button", onClick: onCard, className: "flex w-full items-center gap-3 rounded-[14px] border border-dashed border-[rgba(212,212,222,0.45)] bg-[#17171b] px-4 py-3.5 text-left transition hover:border-[rgba(212,212,222,0.7)] hover:bg-[#1d1d22] active:bg-[#26262d]", children: [_jsx("span", { className: "octagon flex h-11 w-11 shrink-0 items-center justify-center bg-white/35", children: _jsx("span", { className: "octagon flex h-[41px] w-[41px] items-center justify-center text-[#e8e8ec]", style: { background: "linear-gradient(150deg,#2e2e35 0%,#1a1a1f 70%)" }, children: _jsx(CardIcon, { size: 19, strokeWidth: 2.2 }) }) }), _jsxs("span", { className: "min-w-0 flex-1", children: [_jsx("span", { className: "block text-[14.5px] font-bold leading-tight text-white [overflow-wrap:anywhere]", children: cardTitle }), _jsx("span", { className: "mt-0.5 block text-[12.5px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]", children: cardSubtitle })] }), _jsx("span", { className: "shrink-0 rounded-full border border-[rgba(212,212,222,0.45)] bg-[#1c1c21] px-3 py-1.5 text-[11.5px] font-bold text-white", children: cardAction })] }) }), _jsxs("div", { className: "flex flex-col items-center px-8 pb-9 pt-8 text-center", children: [_jsx("span", { className: "flex h-11 w-11 items-center justify-center rounded-full bg-[var(--chip)] text-[var(--muted)]", children: _jsx(Icon, { size: 20, strokeWidth: 1.9 }) }), _jsx("p", { className: "mt-3 text-[14px] font-bold", children: emptyTitle }), _jsx("p", { className: "mt-1 text-[12.5px] leading-snug text-[var(--muted)]", children: emptySubtitle })] })] }));
}
