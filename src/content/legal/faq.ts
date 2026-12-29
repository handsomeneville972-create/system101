/**
 * Structured content for the De'System FAQ page.
 * Stable anchor ids are used by the right rail, the facade diagram and deep links.
 */

export type FaqQuestion = {
  id: string;
  question: string;
  /** Plain text. Inline links use [label](/path). */
  answer: string;
  keywords: string[];
};

export type FaqSection = {
  id: string;
  number: number;
  title: string;
  /** One line shown on the overview card. */
  overview: string;
  /** One line shown under the section heading. */
  inShort: string;
  questions: FaqQuestion[];
};

export type FaqBay = {
  key: "A" | "B" | "C" | "D";
  title: string;
  line: string;
  sectionId: string;
  /** Window coordinates [row, column] in the 3 by 5 facade grid. */
  windows: [number, number][];
};

export const FAQ_LAST_UPDATED = "December 29, 2026";

export const faqBays: FaqBay[] = [
  {
    key: "A",
    title: "Verified",
    line: "Member mark is not verification.",
    sectionId: "verified",
    windows: [
      [0, 0],
      [0, 1],
      [1, 0],
    ],
  },
  {
    key: "B",
    title: "Votes",
    line: "Same vote on every plan.",
    sectionId: "votes",
    windows: [
      [0, 2],
      [0, 3],
      [1, 2],
    ],
  },
  {
    key: "C",
    title: "Plans",
    line: "Features change, fairness does not.",
    sectionId: "plans",
    windows: [
      [0, 4],
      [1, 4],
      [1, 3],
    ],
  },
  {
    key: "D",
    title: "Support",
    line: "Answers first, humans when stuck.",
    sectionId: "account",
    windows: [
      [2, 0],
      [2, 1],
      [2, 2],
    ],
  },
];

/** Remaining windows map to Guilds and Rooms and Shelf and Apps. */
export const faqRemainingWindows: { sectionId: string; windows: [number, number][] }[] = [
  {
    sectionId: "guilds",
    windows: [
      [1, 1],
      [2, 3],
    ],
  },
  {
    sectionId: "shelf",
    windows: [
      [2, 4],
    ],
  },
];

export const faqSections: FaqSection[] = [
  {
    id: "verified",
    number: 1,
    title: "Verified badge",
    overview: "What paying does and does not buy.",
    inShort: "Money buys features, never trust.",
    questions: [
      {
        id: "does-paying-make-me-verified",
        question: "Does paying make me verified",
        answer:
          "No. Pro and Plus give a member mark, an octagon ring for Pro and a solid octagon for Plus. Verified is separate and is never bought.",
        keywords: ["verified", "badge", "pro", "plus", "pay", "paying", "mark"],
      },
      {
        id: "how-do-i-get-verified",
        question: "How do I get verified",
        answer:
          "Verification is reviewed for identity or organisation authenticity as implemented in the app. It cannot be bought, gifted or transferred.",
        keywords: ["verified", "badge", "review", "identity", "organisation"],
      },
      {
        id: "can-i-lose-the-badge",
        question: "Can I lose the badge",
        answer:
          "Yes, if the account is impersonating, sold, or breaks the [Terms](/legal/terms). Member marks end when a plan ends.",
        keywords: ["verified", "badge", "lose", "remove", "impersonating", "terms"],
      },
    ],
  },
  {
    id: "votes",
    number: 2,
    title: "Votes and signals",
    overview: "The 80 percent pass rule, explained.",
    inShort: "Same vote, same 80 percent bar.",
    questions: [
      {
        id: "does-plus-get-a-stronger-vote",
        question: "Does Plus get a stronger vote",
        answer: "No. Every plan gets the same vote.",
        keywords: ["vote", "votes", "plus", "plan", "weight", "stronger"],
      },
      {
        id: "how-does-a-signal-pass",
        question: "How does a signal pass",
        answer:
          "It needs 80 percent upvotes. Passed signals appear in the showcase with their pass rate.",
        keywords: ["signal", "signals", "pass", "80", "percent", "showcase"],
      },
      {
        id: "what-is-supporting-material",
        question: "What is Supporting material",
        answer:
          "Research, Demo and Documents attached to a signal so voters can check before voting.",
        keywords: ["supporting", "material", "research", "demo", "documents"],
      },
      {
        id: "my-signal-did-not-pass",
        question: "My signal did not pass",
        answer:
          "It does not enter the showcase. Improve the Supporting material and follow the resubmission rules as implemented.",
        keywords: ["signal", "did not pass", "failed", "resubmit", "resubmission"],
      },
    ],
  },
  {
    id: "plans",
    number: 3,
    title: "Plans and billing",
    overview: "Basic, Pro and Plus without the fine print.",
    inShort: "Features change, fairness does not.",
    questions: [
      {
        id: "difference-between-basic-pro-plus",
        question: "What is the difference between Basic, Pro and Plus",
        answer:
          "Basic is free with shorter video, Local AI and feed ads. Pro adds longer video and no ads. Plus adds very long video and highest quality. See the [subscription page](/subscription) for current pricing.",
        keywords: ["basic", "pro", "plus", "plan", "plans", "difference", "video", "ads"],
      },
      {
        id: "can-i-cancel-anytime",
        question: "Can I cancel anytime",
        answer:
          "Yes. You keep the plan until the end of the paid period, then return to Basic. Posts, Guilds and Shelf stay yours.",
        keywords: ["cancel", "cancellation", "refund", "billing", "period"],
      },
      {
        id: "why-are-there-ads-on-basic",
        question: "Why are there ads on Basic",
        answer:
          "Ads keep Basic free. Ads never buy vote weight or a signal pass.",
        keywords: ["ads", "advertising", "basic", "free"],
      },
      {
        id: "refunds-and-billing-problems",
        question: "Refunds and billing problems",
        answer:
          "Handled under the [Terms](/legal/terms) billing section. The same rules apply here.",
        keywords: ["refund", "refunds", "billing", "payment", "problem", "terms"],
      },
    ],
  },
  {
    id: "guilds",
    number: 4,
    title: "Guilds and Rooms",
    overview: "Who can create, delete and pause.",
    inShort: "Admins run group Rooms, you run your DM Rooms.",
    questions: [
      {
        id: "who-can-create-a-room-in-a-group",
        question: "Who can create a Room in a group",
        answer:
          "Only admins and the group creator can create, delete or pause group Rooms.",
        keywords: ["room", "rooms", "create", "delete", "pause", "group", "guild", "admin"],
      },
      {
        id: "can-i-create-a-room-in-direct-messages",
        question: "Can I create a Room in direct messages",
        answer: "Yes, with a name and emoji, inside the chat.",
        keywords: ["room", "rooms", "direct", "messages", "dm", "chat"],
      },
      {
        id: "how-do-i-leave-a-guild-or-room",
        question: "How do I leave a Guild or Room",
        answer:
          "Use the leave option in the Guild or chat menu as implemented. Leaving does not delete your posts elsewhere.",
        keywords: ["leave", "guild", "room", "exit", "quit"],
      },
    ],
  },
  {
    id: "shelf",
    number: 5,
    title: "Shelf and Apps",
    overview: "Reading, saving and submitting.",
    inShort: "Save books, submit apps, everything reviewed.",
    questions: [
      {
        id: "what-is-shelf",
        question: "What is Shelf",
        answer: "Your saved books and reading space inside De'System.",
        keywords: ["shelf", "books", "reading", "save", "ebook"],
      },
      {
        id: "how-do-i-submit-an-app",
        question: "How do I submit an app",
        answer:
          "Add the app details, your own profile icon and one to three screenshots, then submit for review.",
        keywords: ["app", "apps", "submit", "publish", "screenshots", "icon"],
      },
      {
        id: "does-submission-guarantee-listing",
        question: "Does submission guarantee listing",
        answer:
          "No. Apps go live under review and can be removed if they break the rules.",
        keywords: ["app", "listing", "review", "guarantee", "removed"],
      },
    ],
  },
  {
    id: "account",
    number: 6,
    title: "Account and support",
    overview: "Deletion, reporting and contact.",
    inShort: "Report, block, or message support.",
    questions: [
      {
        id: "how-do-i-delete-my-account",
        question: "How do I delete my account",
        answer:
          "Follow the account deletion flow in [settings](/settings). Data handling follows the [Privacy Policy](/privacy).",
        keywords: ["delete", "account", "deletion", "remove", "privacy"],
      },
      {
        id: "how-do-i-report-or-block",
        question: "How do I report or block",
        answer:
          "Use the three-dot menu on the post, profile or Guild. Blocking stops that account contacting you as implemented.",
        keywords: ["report", "block", "abuse", "three-dot", "menu"],
      },
      {
        id: "how-do-i-contact-support",
        question: "How do I contact support",
        answer:
          "Email support@system101.network with your account email, page or Guild link and screenshots. Never send your password or payment PIN.",
        keywords: ["contact", "support", "email", "help", "stuck"],
      },
    ],
  },
];

export const faqDocument = {
  title: "FAQ",
  description:
    "Quick answers on verification, votes, plans, Guilds, Rooms, Shelf, Apps and your account.",
  version: "2.0",
  lastUpdated: FAQ_LAST_UPDATED,
  intro:
    "Quick answers on verification, votes, plans, Guilds, Rooms, Shelf, Apps and your account. If it is not here, support is one message away.",
  inShort: "Paying never buys verification, vote weight or a signal pass.",
  eyebrow: "FAQ",
} as const;
