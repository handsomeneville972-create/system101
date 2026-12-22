export type InterestSlug =
  | "business"
  | "trading"
  | "tech"
  | "content"
  | "design"
  | "music"
  | "fitness"
  | "books"
  | "gaming"
  | "marketing"
  | "mindset"
  | "faith";

export type Interest = {
  slug: InterestSlug;
  label: string;
  blurb: string;
  /** Extra words that should find this interest in search. */
  keywords: string;
};

export const INTERESTS: Interest[] = [
  {
    slug: "business",
    label: "Business & Startups",
    blurb: "Build. Launch. Grow.",
    keywords: "business startup founder entrepreneur",
  },
  {
    slug: "trading",
    label: "Trading & Investing",
    blurb: "Markets. Discipline. Risk.",
    keywords: "trading forex stocks investing markets",
  },
  {
    slug: "tech",
    label: "Tech & Coding",
    blurb: "Learn. Build. Ship.",
    keywords: "tech coding programming software developer",
  },
  {
    slug: "content",
    label: "Content Creation",
    blurb: "Publish. Audience. Grow.",
    keywords: "content creator video audience publish",
  },
  {
    slug: "design",
    label: "Art & Design",
    blurb: "Make. Refine. Show.",
    keywords: "art design drawing creative",
  },
  {
    slug: "music",
    label: "Music",
    blurb: "Create. Perform. Listen.",
    keywords: "music artist producer perform",
  },
  {
    slug: "fitness",
    label: "Fitness & Health",
    blurb: "Train. Fuel. Recover.",
    keywords: "fitness health gym training",
  },
  {
    slug: "books",
    label: "Books & Learning",
    blurb: "Read. Study. Apply.",
    keywords: "books reading learning study",
  },
  {
    slug: "gaming",
    label: "Gaming",
    blurb: "Play. Compete. Connect.",
    keywords: "gaming games esports play",
  },
  {
    slug: "marketing",
    label: "Marketing & Growth",
    blurb: "Reach. Convert. Retain.",
    keywords: "marketing growth ads sales",
  },
  {
    slug: "mindset",
    label: "Personal Growth",
    blurb: "Focus. Habits. Progress.",
    keywords: "personal growth habits focus mindset discipline",
  },
  {
    slug: "faith",
    label: "Faith & Purpose",
    blurb: "Believe. Serve. Grow.",
    keywords: "faith purpose believe spiritual",
  },
];

export function interestLabel(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return INTERESTS.find((i) => i.slug === slug)?.label ?? slug;
}

// 80% supermajority, 48h window, leader tie-break
export const VOTE_WINDOW_HOURS = 48;
export const PASS_RATIO = 0.8;

export function votePasses(yes: number, no: number, members: number, leaderYes: boolean): boolean {
  const cast = yes + no;
  if (cast === 0) return false;
  if (cast === members) return yes / members >= PASS_RATIO || (yes === no && leaderYes);
  return yes / cast >= PASS_RATIO;
}

export function voteExpired(createdAt: string): boolean {
  const ms = Date.now() - new Date(createdAt).getTime();
  return ms > VOTE_WINDOW_HOURS * 3600 * 1000;
}
