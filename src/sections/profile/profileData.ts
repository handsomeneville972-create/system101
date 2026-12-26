/**
 * Seed data for the standalone Profile section.
 * Values mirror the attached profile reference source exactly; avatar photos
 * reuse the project's existing local assets, with charcoal initials fallbacks.
 */

export const PROFILE_LOGO = "/messages/logo.jpg";
export const PROFILE_OWN_AVATAR = "/messages/own-avatar.webp";

export type ProfileSection =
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

export type ProfileSheetKind =
  | "editProfile"
  | "network"
  | "signout"
  | "uploadApp";

export type ProfilePersonDetail = {
  name: string;
  handle?: string;
  avatar?: string;
  note?: string;
};

export type Person = {
  id: string;
  name: string;
  handle: string;
  note: string;
  tone: string;
  avatar?: string;
};

export type Book = {
  id: string;
  title: string;
  author: string;
  rating: number;
  price: string;
  cover: string;
  summary: string;
};

export type CommunityApp = {
  id: string;
  name: string;
  desc: string;
  category: string;
  uploader: string;
  handle: string;
  avatar?: string;
};

export type OwnProfile = {
  displayName: string;
  handle: string;
  category: string;
  bio: string;
};

export type OwnPost = {
  id: string;
  name: string;
  handle: string;
  time: string;
  avatar?: string;
  tone?: string;
  text: string;
  tags: string;
  media?: string[];
  likes: number;
  comments: number;
  reposts: number;
};

/** Local profile settings (Settings itself is outside this pass). */
export const PROFILE_SETTINGS = {
  showNetworkingCount: true,
} as const;

export const PROFILE_DEFAULTS: OwnProfile = {
  displayName: "Captain Levi",
  handle: "@captainlevi",
  category: "Builder",
  bio: "Building De'System in the open, signals checked by the network before anything ships. Founder, builder, signal keeper.",
};

export const PEOPLE: Record<string, Person> = {
  maya: {
    id: "maya",
    name: "Maya",
    handle: "@maya_builds",
    note: "Coding Circle KE",
    tone: "linear-gradient(150deg,#5b7fa6,#2c4258)",
    avatar: "/messages/maya-avatar.webp",
  },
  zara: {
    id: "zara",
    name: "Zara",
    handle: "@zara_codes",
    note: "Coding Circle KE",
    tone: "linear-gradient(150deg,#7c6aa8,#3d3358)",
    avatar: "/messages/zara-avatar.webp",
  },
  brian: {
    id: "brian",
    name: "Brian",
    handle: "@brianbuilds",
    note: "Founders Web",
    tone: "linear-gradient(150deg,#b07a3f,#5c3d1e)",
    avatar: "/messages/brian-avatar.webp",
  },
  amina: {
    id: "amina",
    name: "Amina",
    handle: "@amina_designs",
    note: "Design Arena",
    tone: "linear-gradient(150deg,#a65b7f,#552c42)",
    avatar: "/messages/amina-avatar.webp",
  },
  kian: {
    id: "kian",
    name: "Kian",
    handle: "@kian_ships",
    note: "Founders Web",
    tone: "linear-gradient(150deg,#8a8f5c,#46492e)",
    avatar: "/messages/kian-avatar.webp",
  },
  devon: {
    id: "devon",
    name: "Devon",
    handle: "@devon_ops",
    note: "Mobile Makers",
    tone: "linear-gradient(150deg,#a85f4d,#57302a)",
    avatar: "/messages/devon-avatar.webp",
  },
};

export const suggested: Person[] = [PEOPLE.zara, PEOPLE.brian, PEOPLE.amina];
export const onlineMembers: Person[] = [PEOPLE.zara, PEOPLE.maya, PEOPLE.devon];
export const networkPeople: Person[] = [
  PEOPLE.maya,
  PEOPLE.zara,
  PEOPLE.brian,
  PEOPLE.amina,
  PEOPLE.kian,
  PEOPLE.devon,
];

export const trending = [
  { tag: "#BuildInPublic", count: "4,218 posts" },
  { tag: "#SuggyPassed", count: "2,904 posts" },
  { tag: "#NairobiTech", count: "1,763 posts" },
  { tag: "#Ebooku", count: "986 posts" },
];

export const myBooks: Book[] = [
  {
    id: "b1",
    title: "The Networked Mind",
    author: "Captain Levi",
    rating: 4.9,
    price: "KSh 850",
    cover: "linear-gradient(160deg,#2a2a30,#0c0c0e 70%)",
    summary: "Why the sharpest thinking rarely happens alone.",
  },
  {
    id: "b3",
    title: "Build in Public KE",
    author: "Captain Levi",
    rating: 4.7,
    price: "KSh 650",
    cover: "linear-gradient(160deg,#232329,#0a0a0c 70%)",
    summary:
      "Stories and playbooks from Kenyan builders who grew by showing their work.",
  },
  {
    id: "b5",
    title: "Octagon Thinking",
    author: "Captain Levi",
    rating: 4.8,
    price: "KSh 940",
    cover: "linear-gradient(160deg,#34343c,#0b0b0d 70%)",
    summary:
      "Eight sides, eight lenses for seeing a problem before you commit.",
  },
  {
    id: "b8",
    title: "Shipping Small Systems",
    author: "Captain Levi",
    rating: 4.8,
    price: "KSh 880",
    cover: "linear-gradient(160deg,#31313a,#0d0d10 70%)",
    summary:
      "Building software in small, inspectable pieces a network can trust.",
  },
];

export const myApps: CommunityApp[] = [];

export const OWN_POST_SEEDS: Omit<OwnPost, "name" | "handle" | "avatar">[] = [
  {
    id: "my-post-1",
    time: "3h",
    text: "Signals checked in the open ship stronger. Post the idea, let the group vote, and only build what passes the web.",
    tags: "#Suggy #DeSystem",
    likes: 312,
    comments: 48,
    reposts: 27,
  },
  {
    id: "my-post-2",
    time: "1d",
    text: "Small systems, inspected by the network, beat big launches nobody can check. That is the whole De'System bet.",
    tags: "#Signal #BuildInPublic",
    likes: 198,
    comments: 31,
    reposts: 14,
  },
];

export type MemberPostSeed = {
  text: string;
  tags: string;
  time: string;
  media?: string[];
  likes: number;
  comments: number;
  reposts: number;
};

export type MemberProfile = {
  category: string;
  bio: string;
  networked: string;
  networking: string;
  postsCount: string;
  posts: MemberPostSeed[];
};

export const memberProfiles: Record<string, MemberProfile> = {
  maya: {
    category: "Developer",
    bio: "Building onboarding and community tools in the open with Coding Circle KE. Reviews first, launches second.",
    networked: "842",
    networking: "1,036",
    postsCount: "96",
    posts: [
      {
        text: "Shipped the new onboarding flow with the network today. Three people reviewed, two caught edge cases I missed.",
        tags: "#BuildInPublic #DeSystem",
        time: "2h",
        likes: 248,
        comments: 36,
        reposts: 19,
      },
      {
        text: "Soko Price Watch prices are refreshed every morning now. Traders post before the first customers arrive.",
        tags: "#Soko #Nairobi",
        time: "1d",
        likes: 164,
        comments: 22,
        reposts: 11,
      },
    ],
  },
  zara: {
    category: "Developer",
    bio: "Study tools and past papers for the whole circle. If it helps one student revise, it ships.",
    networked: "611",
    networking: "804",
    postsCount: "71",
    posts: [
      {
        text: "Study Sprint passed 90% in the circle vote. Revision streaks go live for every study group this week.",
        tags: "#StudySprint #SuggyPassed",
        time: "4h",
        likes: 197,
        comments: 28,
        reposts: 14,
      },
      {
        text: "Claiming the CLI tool repo for Saturday's sprint. Newcomers, pair with me on the first issue.",
        tags: "#OpenSource #Nairobi",
        time: "2d",
        likes: 121,
        comments: 17,
        reposts: 6,
      },
    ],
  },
  brian: {
    category: "Founder",
    bio: "Matatu stages, boda fares, and honest founder numbers. Building transport tools riders actually check.",
    networked: "529",
    networking: "718",
    postsCount: "64",
    posts: [
      {
        text: "Matatu Tracker fare alerts are live on three routes. Riders report the change before the stage board does.",
        tags: "#Matatu #NairobiTech",
        time: "6h",
        likes: 183,
        comments: 31,
        reposts: 12,
      },
      {
        text: "First ten users are a network problem. Our stage captains proved it again this week.",
        tags: "#FoundersWeb",
        time: "3d",
        likes: 142,
        comments: 24,
        reposts: 9,
      },
    ],
  },
  amina: {
    category: "Designer",
    bio: "Type clinics, portfolio teardowns, and ledgers a whole chama can read. Design Arena regular.",
    networked: "703",
    networking: "927",
    postsCount: "88",
    posts: [
      {
        text: "Type clinic teardown is recorded. Bring a screen that feels off on Thursday and we rebuild its hierarchy live.",
        tags: "#Typography #Design",
        time: "5h",
        likes: 215,
        comments: 34,
        reposts: 16,
      },
      {
        text: "Chama Ledger now flags late contributions kindly, with meeting minutes beside the money.",
        tags: "#Chama #Fintech",
        time: "2d",
        likes: 158,
        comments: 19,
        reposts: 8,
      },
    ],
  },
  kian: {
    category: "Founder",
    bio: "Focus blocks and first-ten-users notes from Founders Web. Earn the signal, the reach follows.",
    networked: "466",
    networking: "642",
    postsCount: "57",
    posts: [
      {
        text: "Hot take from the Founders Web session: your first ten users are a network problem, not a marketing problem.",
        tags: "#FoundersWeb #Signal",
        time: "5h",
        likes: 132,
        comments: 21,
        reposts: 8,
      },
      {
        text: "Focus Blocks streaks are shared with an accountability partner now. Mine checked in before I slipped.",
        tags: "#DeepWork",
        time: "4d",
        likes: 98,
        comments: 13,
        reposts: 5,
      },
    ],
  },
  devon: {
    category: "Developer",
    bio: "Rain alerts, mobile builds, and demo nights. Shipping small systems the shamba can trust.",
    networked: "388",
    networking: "521",
    postsCount: "49",
    posts: [
      {
        text: "Rain alerts held up through the storm. Shamba feedback is gold, planting windows update by ward now.",
        tags: "#AgriTech #Shamba",
        time: "7h",
        likes: 176,
        comments: 26,
        reposts: 13,
      },
      {
        text: "Demo night stream is set. Bring what you ship, even if it is small.",
        tags: "#MobileMakers #BuildInPublic",
        time: "1d",
        likes: 104,
        comments: 15,
        reposts: 7,
      },
    ],
  },
};

/** Sidebar unread counts matching the shared reference sidebar / images. */
export const PROFILE_SIDEBAR_BADGES: Partial<Record<ProfileSection, number>> =
  {
    messages: 3,
    group: 10,
    notifications: 7,
  };
