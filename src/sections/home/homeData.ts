import {
  BookOpen,
  Bus,
  CloudRain,
  FileText,
  GraduationCap,
  Landmark,
  Route,
  Sprout,
  Store,
  Timer,
  type LucideIcon,
} from "lucide-react";

/** Reference assets (shared with Messages / Group Chat where identical). */
export const HOME_LOGO = "/messages/logo.jpg";
export const HOME_OWN_AVATAR = "/messages/own-avatar.webp";
export const HOME_MAYA_AVATAR = "/messages/maya-avatar.webp";
export const HOME_KIAN_AVATAR = "/messages/kian-avatar.webp";
export const HOME_ZARA_AVATAR = "/messages/zara-avatar.webp";
export const HOME_BRIAN_AVATAR = "/messages/brian-avatar.webp";
export const HOME_AMINA_AVATAR = "/messages/amina-avatar.webp";
export const HOME_DEVON_AVATAR = "/messages/devon-avatar.webp";
export const HOME_POST_PHOTO = "/home/team-post.webp";

export type HomeSection =
  | "home"
  | "profile"
  | "findem"
  | "suggy"
  | "group"
  | "messages"
  | "notifications"
  | "ebooku"
  | "apps"
  | "settings"
  | "dashboard";

export type HomeSheetKind =
  | "createSuggy"
  | "network"
  | "apps"
  | "books"
  | "groups"
  | "createGroup"
  | "uploadApp"
  | "editProfile"
  | "signout";

export type HomeProfileDetail = {
  name: string;
  handle?: string;
  avatar?: string;
  note?: string;
};

export type Person = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  note: string;
};

export type Post = {
  id: string;
  rid?: string;
  name: string;
  handle: string;
  time: string;
  avatar: string;
  text: string;
  tags: string;
  photo?: string;
  media?: string[];
  likes: number;
  comments: number;
  reposts: number;
  position: "top" | "bottom";
};

export type Suggy = {
  id: string;
  rid?: string;
  author?: string;
  group: string;
  title: string;
  desc: string;
  tags: string;
  rate: number;
  comments: number;
  time?: string;
  image?: string;
};

export type BookReview = {
  name: string;
  text: string;
  rating?: number;
  date?: string;
};

export type Book = {
  id: string;
  title: string;
  author: string;
  rating: number;
  price: string;
  cover: string;
  summary: string;
  reviews: BookReview[];
};

export type Group = {
  id: string;
  name: string;
  members: string;
  online: number;
  blurb: string;
};

export type GroupRole = "Owner" | "Admin" | "Member";

export type CommunityApp = {
  id: string;
  rid?: string;
  dirId?: string;
  name: string;
  desc: string;
  full: string;
  category: string;
  uploader: string;
  handle: string;
  avatar: string;
  accent: string;
  icon: LucideIcon;
  version: string;
  size: string;
};

export const HOME_PROFILE: Person = {
  id: "captain",
  name: "Captain Levi",
  handle: "@captainlevi",
  avatar: HOME_OWN_AVATAR,
  note: "Builder",
};

export const seedPosts: Post[] = [
  {
    id: "maya",
    name: "Maya",
    handle: "@maya_builds",
    time: "2h",
    avatar: HOME_MAYA_AVATAR,
    text: "Shipped the new onboarding flow with the network today. Three people reviewed, two caught edge cases I missed, one sent a fix before standup. This is why we build in the open.",
    tags: "#BuildInPublic #DeSystem",
    photo: HOME_POST_PHOTO,
    likes: 248,
    comments: 36,
    reposts: 19,
    position: "top",
  },
  {
    id: "kian",
    name: "Kian",
    handle: "@kian_ships",
    time: "5h",
    avatar: HOME_KIAN_AVATAR,
    text: "Hot take from the Founders Web session: your first ten users are a network problem, not a marketing problem. Earn the signal, the reach follows the web.",
    tags: "#FoundersWeb #Signal",
    likes: 132,
    comments: 21,
    reposts: 8,
    position: "bottom",
  },
];

export const seedSuggy: Suggy[] = [
  {
    id: "s1",
    author: "maya",
    group: "Coding Circle KE",
    title: "Weekly open-source sprint for Nairobi devs",
    desc: "One Saturday a month, the circle picks a local repo, pairs newcomers with maintainers, and ships real pull requests before lunch.",
    tags: "#OpenSource #Nairobi",
    rate: 89,
    comments: 42,
    time: "2h",
    image: HOME_POST_PHOTO,
  },
  {
    id: "s2",
    author: "amina",
    group: "Design Arena",
    title: "Portfolio reviews with working art directors",
    desc: "Submit one case study, get a recorded teardown from a practising art director, then rework it live with the arena.",
    tags: "#Design #Portfolio",
    rate: 92,
    comments: 58,
  },
  {
    id: "s3",
    author: "kian",
    group: "Founders Web",
    title: "Founder office hours, every Friday",
    desc: "Thirty minutes, one hard problem, five founders who have already survived it. Bring numbers, leave with a plan.",
    tags: "#Founders #OfficeHours",
    rate: 87,
    comments: 31,
  },
  {
    id: "s4",
    author: "zara",
    group: "Coding Circle KE",
    title: "Ship a CLI tool in a weekend",
    desc: "A two-day build challenge with mentors on call and a demo night streamed to the whole network.",
    tags: "#BuildWeekend #CLI",
    rate: 84,
    comments: 27,
  },
  {
    id: "s5",
    author: "maya",
    group: "Ebooku Authors",
    title: "Chapter swaps for first-time authors",
    desc: "Trade one chapter a week with another author in your genre and get structured, honest notes back.",
    tags: "#Writing #Ebooku",
    rate: 91,
    comments: 19,
  },
  {
    id: "s6",
    author: "amina",
    group: "Design Arena",
    title: "Type clinic: fix your hierarchy",
    desc: "Bring a screen that feels off. The arena rebuilds its type scale live and explains every decision.",
    tags: "#Typography #UI",
    rate: 86,
    comments: 24,
  },
];

export const books: Book[] = [
  {
    id: "b1",
    title: "The Networked Mind",
    author: "Captain Levi",
    rating: 4.9,
    price: "KSh 850",
    cover: "linear-gradient(160deg,#2a2a30,#0c0c0e 70%)",
    summary:
      "Why the sharpest thinking rarely happens alone. Captain Levi maps how signals move through a trusted network, how weak ties surface strong ideas, and how to build a web of people that makes your own judgement better every week.",
    reviews: [
      {
        name: "Maya",
        text: "Read it in two sittings. The chapter on signal hygiene changed how I run our circle.",
      },
      {
        name: "Devon",
        text: "Practical, no fluff. Every idea comes with a move you can make the same day.",
      },
    ],
  },
  {
    id: "b2",
    title: "Signal and System",
    author: "Ackerman Tzu",
    rating: 4.8,
    price: "KSh 1,100",
    cover: "linear-gradient(160deg,#3a3a42,#101013 70%)",
    summary:
      "A field manual for turning scattered effort into a system. Ackerman Tzu breaks down feedback loops, pass thresholds, and the quiet discipline of shipping small signals on a schedule the network can trust.",
    reviews: [
      {
        name: "Zara",
        text: "The pass-threshold framework alone is worth the price. We use it for every Suggy now.",
      },
      {
        name: "Brian",
        text: "Dense in the best way. I keep returning to the systems diagrams.",
      },
    ],
  },
  {
    id: "b3",
    title: "Build in Public KE",
    author: "Captain Levi",
    rating: 4.7,
    price: "KSh 650",
    cover: "linear-gradient(160deg,#232329,#0a0a0c 70%)",
    summary:
      "Stories and playbooks from Kenyan builders who grew audiences, products, and companies by showing their work. Includes the posting cadence, review rituals, and launch checklists behind three breakout local products.",
    reviews: [
      {
        name: "Amina",
        text: "Finally a build-in-public book that sounds like home. The launch checklist is gold.",
      },
      {
        name: "Kian",
        text: "Honest about the slow months. That honesty is exactly why it works.",
      },
    ],
  },
];

export const seedGroups: Group[] = [
  {
    id: "g1",
    name: "Coding Circle KE",
    members: "12.4k members",
    online: 318,
    blurb: "Daily code reviews and weekend builds.",
  },
  {
    id: "g2",
    name: "Design Arena",
    members: "8.1k members",
    online: 204,
    blurb: "Teardowns, type clinics, portfolio nights.",
  },
  {
    id: "g3",
    name: "Founders Web",
    members: "5.6k members",
    online: 129,
    blurb: "Office hours and honest numbers.",
  },
];

export const GROUP_META: Record<
  string,
  {
    role: GroupRole;
    pendingRequests: number;
    pinnedGroup?: boolean;
    muted?: boolean;
    color: string;
    icon: LucideIcon;
  }
> = {
  g1: {
    role: "Owner",
    pendingRequests: 4,
    color: "#5c8a8f",
    icon: BookOpen,
  },
  g2: {
    role: "Admin",
    pendingRequests: 2,
    color: "#a65b7f",
    icon: Store,
  },
  g3: {
    role: "Member",
    pendingRequests: 0,
    color: "#b07a3f",
    icon: Landmark,
  },
};

export const people: Record<string, Person> = {
  scorptec: {
    id: "scorptec",
    name: "Scorptec Comps",
    handle: "@scorptec_comps",
    avatar: HOME_LOGO,
    note: "Business and Startups",
  },
  maya: {
    id: "maya",
    name: "Maya",
    handle: "@maya_builds",
    avatar: HOME_MAYA_AVATAR,
    note: "Coding Circle KE",
  },
  zara: {
    id: "zara",
    name: "Zara",
    handle: "@zara_codes",
    avatar: HOME_ZARA_AVATAR,
    note: "Coding Circle KE",
  },
  brian: {
    id: "brian",
    name: "Brian",
    handle: "@brianbuilds",
    avatar: HOME_BRIAN_AVATAR,
    note: "Founders Web",
  },
  amina: {
    id: "amina",
    name: "Amina",
    handle: "@amina_designs",
    avatar: HOME_AMINA_AVATAR,
    note: "Design Arena",
  },
  kian: {
    id: "kian",
    name: "Kian",
    handle: "@kian_ships",
    avatar: HOME_KIAN_AVATAR,
    note: "Founders Web",
  },
  devon: {
    id: "devon",
    name: "Devon",
    handle: "@devon_ops",
    avatar: HOME_DEVON_AVATAR,
    note: "Mobile Makers",
  },
  nia: {
    id: "nia",
    name: "Nia",
    handle: "@nia_builds",
    avatar: "",
    note: "Coding Circle KE",
  },
  omar: {
    id: "omar",
    name: "Omar",
    handle: "@omar_ships",
    avatar: "",
    note: "Coding Circle KE",
  },
  ackerman: {
    id: "ackerman",
    name: "Ackerman Tzu",
    handle: "@ackermantzu",
    avatar: "",
    note: "Ebooku Authors",
  },
};

export const suggested: Person[] = [people.zara, people.brian, people.amina];
export const onlineMembers: Person[] = [people.zara, people.maya, people.devon];
export const networkStack: Person[] = [
  people.maya,
  people.zara,
  people.brian,
  people.amina,
];

export const trending = [
  { tag: "#BuildInPublic", count: "4,218 posts" },
  { tag: "#SuggyPassed", count: "2,904 posts" },
  { tag: "#NairobiTech", count: "1,763 posts" },
  { tag: "#Ebooku", count: "986 posts" },
];

export const COMMUNITY_APPS: CommunityApp[] = [
  {
    id: "a1",
    name: "Study Sprint",
    category: "Education",
    uploader: "Zara",
    handle: "@zara_codes",
    avatar: HOME_ZARA_AVATAR,
    desc: "Plan revision sprints with your study circle and track focus streaks...",
    full: "Plan revision sprints with your study circle, set a shared timer, and track focus streaks together every single day. Study Sprint pairs you with people revising the same topics and keeps a gentle leaderboard for your circle.",
    accent: "linear-gradient(150deg,#7c6aa8,#3d3358)",
    icon: GraduationCap,
    version: "2.4.1",
    size: "18 MB",
  },
  {
    id: "a2",
    name: "Matatu Tracker",
    category: "Transport",
    uploader: "Brian",
    handle: "@brianbuilds",
    avatar: HOME_BRIAN_AVATAR,
    desc: "See live matatu stages, fare changes and route alerts in Nairobi...",
    full: "See live matatu stages, fare changes, and route alerts around Nairobi in real time. Riders report stage queues and fare shifts as they happen, so you can pick the route that is actually moving.",
    accent: "linear-gradient(150deg,#b07a3f,#5c3d1e)",
    icon: Bus,
    version: "3.1.0",
    size: "24 MB",
  },
  {
    id: "a3",
    name: "Chama Ledger",
    category: "Finance",
    uploader: "Amina",
    handle: "@amina_designs",
    avatar: HOME_AMINA_AVATAR,
    desc: "Record chama contributions, loans and payouts in a shared ledger...",
    full: "Record chama contributions, loans, and payouts with a clean shared ledger every member can check. Meeting minutes sit beside the money, and late contributions are flagged kindly.",
    accent: "linear-gradient(150deg,#5b7fa6,#2c4258)",
    icon: Landmark,
    version: "1.9.3",
    size: "12 MB",
  },
  {
    id: "a4",
    name: "Farm Rain Alert",
    category: "Farming",
    uploader: "Devon",
    handle: "@devon_ops",
    avatar: HOME_DEVON_AVATAR,
    desc: "Get rain alerts, planting windows and soil tips for your shamba...",
    full: "Get rain alerts, planting windows, and soil tips for your shamba by location. The forecast is watched for your ward, with warnings before heavy rain.",
    accent: "linear-gradient(150deg,#a85f4d,#57302a)",
    icon: CloudRain,
    version: "2.0.7",
    size: "15 MB",
  },
  {
    id: "a5",
    name: "Focus Blocks",
    category: "Productivity",
    uploader: "Kian",
    handle: "@kian_ships",
    avatar: HOME_KIAN_AVATAR,
    desc: "Block your day into deep-work sessions and share your streak...",
    full: "Block your day into deep-work sessions, silence the noise, and share your streak with an accountability partner who checks in when a block slips.",
    accent: "linear-gradient(150deg,#8a8f5c,#46492e)",
    icon: Timer,
    version: "4.2.0",
    size: "9 MB",
  },
  {
    id: "a6",
    name: "Soko Price Watch",
    category: "Finance",
    uploader: "Maya",
    handle: "@maya_builds",
    avatar: HOME_MAYA_AVATAR,
    desc: "Compare market prices for everyday goods across nearby sokos...",
    full: "Compare market prices for everyday goods across nearby sokos before you buy. Traders and shoppers post the day's prices each morning.",
    accent: "linear-gradient(150deg,#a65b7f,#552c42)",
    icon: Store,
    version: "1.4.5",
    size: "11 MB",
  },
  {
    id: "a7",
    name: "Past Paper Vault",
    category: "Education",
    uploader: "Zara",
    handle: "@zara_codes",
    avatar: HOME_ZARA_AVATAR,
    desc: "Search past papers by subject and year, with marking schemes...",
    full: "Search past papers by subject and year, with marking schemes shared and checked by teachers in the network.",
    accent: "linear-gradient(150deg,#5c8a8f,#2e4649)",
    icon: FileText,
    version: "2.7.2",
    size: "31 MB",
  },
  {
    id: "a8",
    name: "Boda Buddy",
    category: "Transport",
    uploader: "Brian",
    handle: "@brianbuilds",
    avatar: HOME_BRIAN_AVATAR,
    desc: "Find trusted boda riders near your stage and agree the fare...",
    full: "Find trusted boda riders near your stage, see their usual routes, and agree the fare before the trip starts.",
    accent: "linear-gradient(150deg,#7f6a4d,#463a29)",
    icon: Route,
    version: "1.2.9",
    size: "14 MB",
  },
  {
    id: "a9",
    name: "Shamba Planner",
    category: "Farming",
    uploader: "Amina",
    handle: "@amina_designs",
    avatar: HOME_AMINA_AVATAR,
    desc: "Plan crop rotations, input costs and harvest dates per plot...",
    full: "Plan crop rotations, input costs, and harvest dates for each plot on your shamba, with warnings before repeating a crop family in the same soil.",
    accent: "linear-gradient(150deg,#6a7f4d,#37462a)",
    icon: Sprout,
    version: "3.0.1",
    size: "17 MB",
  },
];

export const SHOWN_SUGGY = seedSuggy.slice(0, 2);
export const SHOWN_APPS = COMMUNITY_APPS.slice(0, 4);
export const SHOWN_BOOKS = books;
export const SHOWN_GROUPS = seedGroups;
export const INITIAL_JOINED_GROUP_IDS = seedGroups.map((group) => group.id);

export const HOME_STATS = {
  networkingCount: 1248,
  webGrowthLabel: "+1,244 in your web",
  onlineCount: 651,
  networkStackCount: 1248,
} as const;

/** Unread seed totals: messages 2+1, groups 3+2+1+4, notifications 7. */
export const HOME_SIDEBAR_BADGES: Partial<Record<HomeSection, number>> = {
  messages: 3,
  group: 10,
  notifications: 7,
};

export const HOME_DEFAULTS = {
  displayName: "Captain Levi",
  username: "captainlevi",
  handle: "@captainlevi",
  category: "Builder",
  shelfSuggy: true,
  shelfApps: true,
  shelfBooks: true,
  shelfGroups: true,
  showTrending: true,
  showSuggested: true,
  sidebarDefault: "collapsed" as const,
  hoverSpin: true,
  reduceMotion: false,
  highContrast: false,
  textSize: 100,
};
