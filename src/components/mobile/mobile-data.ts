export type MobilePillar = "Posts" | "Signals" | "Shelf" | "Apps";
export type MobileScreen = "home" | "guilds" | "networking";
export type VideoSurface = "feed" | "preview" | "viewer";

export type QuoteRef = {
  name: string;
  handle: string;
  initials: string;
  hue: string;
  text: string;
};

export type FeedMedia = {
  src: string;
  alt: string;
  kind: "image" | "video";
  poster?: string;
};

export type FeedPost = {
  id: string;
  seed: number;
  name: string;
  handle: string;
  time: string;
  hue: string;
  initials: string;
  verified: boolean;
  premiumBadge?: boolean;
  text: string;
  media?: FeedMedia;
  likes: number;
  comments: number;
  quote?: QuoteRef;
  mine?: boolean;
  stamp?: string;
  real?: boolean;
  profileId?: string;
  avatarUrl?: string | null;
  likedByMe?: boolean;
  savedByMe?: boolean;
  repostedByMe?: boolean;
  repostCount?: number;
  replyCount?: number;
};

export type CommentItem = {
  id: string;
  name: string;
  handle: string;
  initials: string;
  hue: string;
  text: string;
  time: string;
  likes: number;
  mine?: boolean;
};

/* Test data lives in Posts only. Every other section renders reusable
   empty-state UI; no sample signals, books, apps or guilds are seeded. */
export const TEST_POSTS: FeedPost[] = [
  {
    id: "seed-17",
    seed: 17,
    name: "De'System",
    handle: "@desystem",
    time: "4m",
    hue: "#3d3418",
    initials: "%",
    verified: true,
    text: "The mark, in motion. % First look at the De'System logo animation — one shape, turning until it clicks. #DeSystem",
    media: {
      src: "/mobile/percent-logo.mp4",
      alt: "De'System percent logo animation",
      kind: "video",
      poster: "/mobile/logo.jpg",
    },
    likes: 1284,
    comments: 96,
    stamp: "9:58 AM · Jun 12, 2026",
  },
  {
    id: "seed-1",
    seed: 1,
    name: "Drovo Labs",
    handle: "@drovo",
    time: "12m",
    hue: "#3a3f2a",
    initials: "DL",
    verified: true,
    text: "First night map of the city is live. Every glowing node is a corner we surveyed after dark, linked into one octagonal grid. Full map: https://example.com/drovo/night-grid — thanks @maraq for the extra eyes on the ridge. We flew the same line three times in changing wind, and the correction stayed boring in the best possible way. Next week we take it over the river bend, where the signal usually drops, and see whether the new antenna earns its keep. #FieldTest",
    media: {
      src: "/mobile/night-grid.webp",
      alt: "Night city with glowing octagonal nodes",
      kind: "image",
    },
    likes: 482,
    comments: 61,
    stamp: "9:41 AM · Jun 12, 2026",
  },
  {
    id: "seed-2",
    seed: 2,
    name: "Mara Quinn",
    handle: "@maraq",
    time: "38m",
    hue: "#4a3527",
    initials: "MQ",
    verified: true,
    text: "Unpopular opinion: the best interface is the one that gets out of the way while you read. Everything else is furniture. @readingroom said it better last week — #SlowReading is not about fewer features, it is about knowing which ones to hide until the exact moment they are needed. A button you never notice until you reach for it is doing its job. A badge screaming for attention while you are mid-sentence is not. Chrome should breathe with the scroll: disappear while you read, return the second you go looking for it.",
    likes: 1290,
    comments: 214,
    stamp: "9:15 AM · Jun 12, 2026",
  },
  {
    id: "seed-3",
    seed: 3,
    name: "Kofi Asante",
    handle: "@kofi_builds",
    time: "1h",
    hue: "#27333a",
    initials: "KA",
    verified: false,
    text: "Shipped the offline mode for the delivery drone today. It syncs when it can, stays quiet when it can't, and still finds the doorstep at dusk. That's the whole feature.",
    likes: 856,
    comments: 93,
    stamp: "8:52 AM · Jun 12, 2026",
  },
  {
    id: "seed-4",
    seed: 4,
    name: "The Reading Room",
    handle: "@readingroom",
    time: "2h",
    hue: "#3d2f3a",
    initials: "RR",
    verified: true,
    text: "This week's slow read is up on the Shelf. Chapter three is where it turns — bring a pencil, you'll want the margins.",
    likes: 340,
    comments: 47,
    stamp: "7:48 AM · Jun 12, 2026",
  },
  {
    id: "seed-5",
    seed: 5,
    name: "Sana Iqbal",
    handle: "@sana",
    time: "3h",
    hue: "#2f3a2e",
    initials: "SI",
    verified: false,
    text: "Ran the ridge at sunrise. No headphones, no tracking, just the trail doing what trails do.",
    likes: 2104,
    comments: 178,
    stamp: "6:12 AM · Jun 12, 2026",
  },
  {
    id: "seed-6",
    seed: 6,
    name: "Dev Okafor",
    handle: "@devok",
    time: "4h",
    hue: "#33302a",
    initials: "DO",
    verified: false,
    text: "Every app I love has one thing in common: it remembers where I left off and never makes me ask twice.",
    likes: 967,
    comments: 132,
    stamp: "5:37 AM · Jun 12, 2026",
  },
  {
    id: "seed-7",
    seed: 7,
    name: "Studio North",
    handle: "@studionorth",
    time: "5h",
    hue: "#2a2f3d",
    initials: "SN",
    verified: true,
    text: "In the studio filming the new identity work for a small press. One shape, repeated with intent, beats a hundred decorations — full reveal soon.",
    media: {
      src: "/mobile/creator-studio.webp",
      alt: "Creator filming in a studio",
      kind: "image",
    },
    likes: 623,
    comments: 58,
    stamp: "4:20 AM · Jun 12, 2026",
  },
  {
    id: "seed-8",
    seed: 8,
    name: "Lena Fischer",
    handle: "@lenaf",
    time: "7h",
    hue: "#3a2c2c",
    initials: "LF",
    verified: false,
    text: "Asked the group what to cook with exactly four ingredients. The answers were better than most cookbooks.",
    likes: 445,
    comments: 289,
    stamp: "2:44 AM · Jun 12, 2026",
  },
  {
    id: "seed-9",
    seed: 9,
    name: "Signal Weekly",
    handle: "@signalweekly",
    time: "9h",
    hue: "#2e3a33",
    initials: "SW",
    verified: true,
    text: "Three Signals crossed 80% this morning. The pattern underneath them is worth a look before noon.",
    likes: 781,
    comments: 66,
    stamp: "12:31 AM · Jun 12, 2026",
  },
  {
    id: "seed-10",
    seed: 10,
    name: "Tomas Rey",
    handle: "@trey",
    time: "12h",
    hue: "#38331f",
    initials: "TR",
    verified: false,
    text: "Fixed the bike with a part I almost threw away in 2019. Hoarding, vindicated at last.",
    likes: 1533,
    comments: 201,
    stamp: "9:18 PM · Jun 11, 2026",
  },
  {
    id: "seed-11",
    seed: 11,
    name: "Aiko Tan",
    handle: "@aiko",
    time: "16h",
    hue: "#2c3438",
    initials: "AT",
    verified: false,
    text: "Sketching the same corner of the harbour every day this month. Day eleven and it finally looks like itself.",
    likes: 894,
    comments: 74,
    stamp: "5:05 PM · Jun 11, 2026",
  },
  {
    id: "seed-12",
    seed: 12,
    name: "Captain Levi",
    handle: "@captainlevi_bro",
    time: "1d",
    hue: "#4a3d1f",
    initials: "CL",
    verified: true,
    text: "Testing the new dock today, glass octagons and all. If the chrome disappears while I read and comes back the second I reach for it, we keep it.",
    media: {
      src: "/mobile/glass-octagons.webp",
      alt: "Abstract glass octagons on black",
      kind: "image",
    },
    likes: 2210,
    comments: 340,
    stamp: "9:53 AM · Jun 11, 2026",
  },
  {
    id: "seed-13",
    seed: 13,
    name: "Ines Halvorsen",
    handle: "@ineswrites",
    time: "1d",
    hue: "#3a3226",
    initials: "IH",
    verified: false,
    text: "A workshop is just a room where the tools remember more than you do. Chapter nine of The Slow Craft is about listening to them.",
    likes: 512,
    comments: 44,
    stamp: "8:26 AM · Jun 11, 2026",
  },
  {
    id: "seed-14",
    seed: 14,
    name: "Harbour Ferry",
    handle: "@harbourferry",
    time: "1d",
    hue: "#26333a",
    initials: "HF",
    verified: true,
    text: "Weekend late crossing starts Friday. Last boat back at 23:40, bikes welcome, dogs ride free as always.",
    likes: 1876,
    comments: 129,
    stamp: "7:14 AM · Jun 11, 2026",
  },
  {
    id: "seed-15",
    seed: 15,
    name: "P. Adeyemi",
    handle: "@padeyemi",
    time: "2d",
    hue: "#2e2a3a",
    initials: "PA",
    verified: false,
    text: "Every threshold is a decision someone made quietly. Signals in the Noise, chapter four, is now on the Shelf.",
    likes: 389,
    comments: 37,
    stamp: "10:02 AM · Jun 10, 2026",
  },
  {
    id: "seed-16",
    seed: 16,
    name: "Night Market",
    handle: "@nightmarket",
    time: "2d",
    hue: "#40331c",
    initials: "NM",
    verified: true,
    text: "The square, string lights, forty stalls. Spring dates drop tomorrow morning — bring cash and an appetite.",
    likes: 3042,
    comments: 416,
    stamp: "6:47 PM · Jun 10, 2026",
  },
];

export const FEED_TEXT_LIMIT = 240;

export const COMMENT_PEOPLE = [
  { name: "Mara Quinn", handle: "@maraq", initials: "MQ", hue: "#4a3527" },
  { name: "Kofi Asante", handle: "@kofi_builds", initials: "KA", hue: "#27333a" },
  { name: "Sana Iqbal", handle: "@sana", initials: "SI", hue: "#2f3a2e" },
  { name: "Dev Okafor", handle: "@devok", initials: "DO", hue: "#33302a" },
  { name: "Lena Fischer", handle: "@lenaf", initials: "LF", hue: "#3a2c2c" },
  { name: "Tomas Rey", handle: "@trey", initials: "TR", hue: "#38331f" },
  { name: "Aiko Tan", handle: "@aiko", initials: "AT", hue: "#2c3438" },
  { name: "Ines Halvorsen", handle: "@ineswrites", initials: "IH", hue: "#3a3226" },
  { name: "Jun Park", handle: "@junpark", initials: "JP", hue: "#2a3a3a" },
  { name: "Priya Nair", handle: "@priyan", initials: "PN", hue: "#3a2a3d" },
  { name: "Omar Haddad", handle: "@omarh", initials: "OH", hue: "#33402a" },
  { name: "Bea Costa", handle: "@beacosta", initials: "BC", hue: "#40302a" },
  { name: "Finn Doyle", handle: "@finnd", initials: "FD", hue: "#26333f" },
  { name: "Zola Maseko", handle: "@zolam", initials: "ZM", hue: "#3d3320" },
  { name: "Ruth Ade", handle: "@ruthade", initials: "RA", hue: "#35283a" },
  { name: "Ilya Petrov", handle: "@ilyap", initials: "IP", hue: "#2c3a30" },
  { name: "Noor Aziz", handle: "@noora", initials: "NA", hue: "#3a2f22" },
  { name: "Cleo Marchand", handle: "@cleom", initials: "CM", hue: "#2f2c3d" },
];

const COMMENT_LINES = [
  "This is exactly the kind of thing I opened the app for.",
  "Okay {author}, you have my full attention now.",
  "Saving this one for later. #WorthReading",
  "The detail in the second half is what sells it.",
  "Tried something similar last month and it changed how I work.",
  "Wait, how long did this actually take?",
  "Strong agree. Quietly, but strong.",
  "This deserves way more eyes on it.",
  "Reading this twice because the first pass was too fast. #SlowReading",
  "The comments are about to be better than the post, watch.",
  "Not me nodding along on the bus right now.",
  "Can we get an update on this next week {author}?",
  "I wrote about this exact feeling here: https://example.com/notes/on-attention",
  "Small thing, done properly. That is the whole trick.",
  "This is the post I will be quoting at dinner.",
  "Hard disagree on one point, but the rest is spot on.",
  "The timing of this showing up in my feed is suspiciously perfect.",
  "Bookmarking before I even finish reading.",
  "You always make it sound simpler than it is.",
  "Okay but what happened right after this?",
  "This pairs well with what @readingroom posted earlier.",
  "Genuinely did not expect to care about this topic today.",
  "The last line landed. #FieldTest",
  "Sharing this with our whole group chat.",
  "How is nobody talking about the middle part?",
  "Adding you to my network. More of this please.",
  "I have questions, but they are good questions.",
  "This is going in the notebook, word for word.",
  "Respectfully, this is your best one yet {author}.",
  "The restraint here is the feature.",
  "Came for the picture, stayed for the caption.",
  "Someone had to say it out loud.",
  "Testing this myself tomorrow morning.",
  "And just like that, my afternoon plans changed.",
];

const COMMENT_TIMES = [
  "2m", "5m", "9m", "14m", "21m", "28m", "36m", "44m", "52m", "1h",
  "1h", "2h", "2h", "3h", "3h", "4h", "5h", "5h", "6h", "7h",
  "8h", "9h", "10h", "11h", "12h", "14h", "16h", "18h", "20h", "22h",
  "1d", "1d", "2d", "2d",
];

/** Deterministic pool of 34 comments per seeded test post. New posts start empty. */
export function commentPool(post: FeedPost): CommentItem[] {
  if (post.mine) return [];
  let s = (post.seed * 2654435761) % 4294967296;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  return COMMENT_LINES.map((line, i) => {
    const person =
      COMMENT_PEOPLE[(i * 5 + post.seed * 3) % COMMENT_PEOPLE.length] ??
      COMMENT_PEOPLE[0]!;
    return {
      id: `${post.id}-c${i}`,
      ...person,
      text: line.replace("{author}", post.handle),
      time: COMMENT_TIMES[i] ?? "1d",
      likes: Math.floor(rand() * 420) + (i < 3 ? 180 : 4),
    };
  });
}

export const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😎", "🤔", "🙌", "👏",
  "🔥", "💯", "✨", "🚀", "❤️", "💡", "📚", "📈",
  "🎯", "👀", "🤝", "🙏", "😅", "😭", "😮", "🤯",
  "🤩", "😴", "🌙", "☀️", "⚡", "💎", "🏆", "💬",
];

export function compactNumber(n: number): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  }
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}K`;
  }
  return `${n}`;
}

export function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}
