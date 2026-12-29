/**
 * Structured content for the De'System About page.
 * Copy is audited against the product: Signals, Guilds, Rooms, Shelf, Apps,
 * plans, moderation, Local AI as documented, and support handling.
 */

export type AboutBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "subheading"; text: string }
  | { kind: "list"; items: string[] }
  | {
      kind: "table";
      caption: string;
      headers: string[];
      rows: string[][];
    }
  | { kind: "visual"; visual: "pass-rule" }
  | { kind: "links"; items: { label: string; href: string }[] };

export type AboutSection = {
  id: string;
  number: number;
  title: string;
  summary: string;
  blocks: AboutBlock[];
};

function p(text: string): AboutBlock {
  return { kind: "paragraph", text };
}

function sub(text: string): AboutBlock {
  return { kind: "subheading", text };
}

function list(items: string[]): AboutBlock {
  return { kind: "list", items };
}

function table(
  caption: string,
  headers: string[],
  rows: string[][],
): AboutBlock {
  return { kind: "table", caption, headers, rows };
}

function links(items: { label: string; href: string }[]): AboutBlock {
  return { kind: "links", items };
}

export const aboutDocument = {
  title: "About",
  description:
    "What De'System is: Signals, Guilds, Rooms, Shelf, Apps, Local AI, plans, safety and contact.",
  version: "1.0",
  lastUpdated: "29 December 2026",
  intro:
    "Welcome to De'System. A network where Signals pass by community vote, Guilds organise people, and Local AI is included on every plan to run on your device.",
  heroSummary:
    "De'System is built on fair votes, organised Guilds and Local AI on your device. Paid plans never buy vote weight or a pass.",
  sections: [
    {
      id: "what-is-desystem",
      number: 1,
      title: "What is De'System",
      summary:
        "A members' network for builders, organised around Signals, Guilds, Rooms, Shelf and Apps.",
      blocks: [
        p(
          "De'System is a members' network for people building something who want a smaller, accountable group around them. Signals, Guilds, Rooms, Shelf and Apps sit together in one place instead of being scattered across separate tools.",
        ),
        p(
          "It is made for members who want to propose ideas, join Guilds by interest, read and save books on Shelf, list or discover Apps, and keep their work and profile in one network.",
        ),
        sub("Networking and My Network"),
        p(
          "Every member has a profile with a Network count and a Networking list. Toggling Network on another member creates a two-way network link. My Network shows the people already in your network; Networking shows the remaining member pool you can still network with.",
        ),
        p(
          "Accounts are for people aged 13 or older. New accounts confirm their date of birth during signup and onboarding; existing accounts are not asked again.",
        ),
      ],
    },
    {
      id: "principles",
      number: 2,
      title: "Principles",
      summary:
        "Fair votes, your content stays yours, local-first where possible and no pay-to-win.",
      blocks: [
        list([
          "Fair votes: Signals pass at 80% of cast yes and no votes, with one vote per Guild member and no paid voting power. The author cannot vote on their own Signal.",
          "Your content stays yours: you keep ownership of what you create. De'System receives a licence to host and display it so the service can work.",
          "Local-first where possible: preferences, drafts, feed scroll state and saved account sessions use your browser where supported. Accounts, Guilds, Signals, Shelf and Apps still need server data to run.",
          "No pay-to-win: Pro and Plus change limits and tools, not the outcome of a Signal, a join request or a vote.",
        ]),
        p(
          "These principles are reflected in how the product is built today. Where a feature is limited or still being expanded, the page says so rather than promising behaviour the service does not enforce.",
        ),
      ],
    },
    {
      id: "signals",
      number: 3,
      title: "Signals",
      summary:
        "Group proposals that pass only when at least 80% of cast votes are yes, then appear in the passed Signals showcase.",
      blocks: [
        p(
          "A Signal is a proposal for a Guild to consider. Guild founders and admins can post a Signal, and members can suggest one from Guild Chat where the option is available. A Signal can run for 24, 48 or 72 hours and stays pinned in the Guild's conversation for voting.",
        ),
        p(
          "Only members of that Guild may vote, and the author cannot vote on their own Signal. Each member has one vote and can change or clear it before voting ends. A no vote can carry a reason where the form offers one.",
        ),
        sub("80 percent to pass"),
        p(
          "A Signal passes when at least one vote has been cast and at least 80% of cast yes and no votes are yes. The server checks the threshold after each vote, so a Signal can pass before its voting window closes. If the window ends below 80%, it is rejected and does not enter the Signals showcase.",
        ),
        { kind: "visual", visual: "pass-rule" },
        sub("Pass rate and supporting material"),
        p(
          "The pass rate is yes votes divided by all cast yes and no votes, rounded to a whole percentage. The Signals showcase displays passed Signals only; rejected Signals remain visible to the Guild.",
        ),
        p(
          "Supporting material helps voters understand a proposal: up to four images and structured list items in the description. Research, Demo and Documents bundle labels and larger bundle allowances are plan features for Pro and Plus; limits apply and supporting material does not change a Signal's rank or pass result.",
        ),
        p(
          "Paid plans never buy extra votes, extra vote weight, a higher pass rate, priority ranking or a guaranteed pass.",
        ),
      ],
    },
    {
      id: "guilds-and-rooms",
      number: 4,
      title: "Guilds and Rooms",
      summary:
        "Guilds organise members by interest; founders and admins manage membership, while Rooms keep conversations structured.",
      blocks: [
        sub("Guilds"),
        p(
          "A Guild is a member-run group organised around one of De'System's interests. Any signed-in member within their plan's Guild limit can create one and becomes its founder (leader).",
        ),
        p(
          "To join, a member sends a join request with a written reason of at least 50 characters. The founder and admins approve or decline requests; other members are notified but do not decide. A declined request may include feedback and a cooldown. A Guild becomes active after at least two distinct members join, where that rule is enforced.",
        ),
        p(
          "Founders can edit the Guild, assign or remove admins, remove members and transfer leadership. If a founder deletes their account, the Guild passes to the most active remaining member, or is deleted if no members remain.",
        ),
        sub("Rooms"),
        p(
          "Direct messages and Guild group chats have a Main Room and may have additional Rooms. Main Rooms cannot be deleted.",
        ),
        p(
          "In a Guild, only the founder and admins can create, edit, pause, resume, delete or restore group Rooms and decide room requests. Other members can request a new Room where the option is available; a request does not create a Room until a founder or admin approves it. Pausing stops new messages while existing messages stay visible.",
        ),
        p(
          "DM Rooms belong to the private conversation: either participant can hide a Room for themselves, and a DM Room creator can delete their own Room. DM Rooms cannot be used to contact someone who has blocked you. Plan limits apply to live Rooms: 10 on Basic, 25 on Pro and 50 on Plus.",
        ),
      ],
    },
    {
      id: "shelf-and-apps",
      number: 5,
      title: "Shelf and Apps",
      summary:
        "Shelf is the ebook library; Apps is the member-built directory where listings go live under review.",
      blocks: [
        sub("Shelf"),
        p(
          "Shelf lets members read and save ebooks, publish free or paid books, and leave reviews. Paid books are purchased in US dollars through Paystack; sellers can request a payout once their available balance reaches the product minimum. Authors keep ownership and must have the rights to upload and sell their work.",
        ),
        sub("Apps"),
        p(
          "Apps is a directory of software members built. Discovery includes categories, search, comparisons, likes, saves and clearly labelled sponsored cards where applicable.",
        ),
        p(
          "Submitting an App listing is free. A completed listing enters the directory with a live-under-review status and an Under review badge. An admin may later approve, leave under review, decline or remove it; approval and placement are never guaranteed. Basic and Pro allow one listing each; Plus allows up to five.",
        ),
        p(
          "Developers are responsible for their App, its code, content, security, licences and claims. De'System does not test, host, endorse or support third-party Apps.",
        ),
      ],
    },
    {
      id: "local-ai",
      number: 6,
      title: "Local AI",
      summary:
        "Local AI is included on every plan and documented as running on your device rather than a De'System cloud model.",
      blocks: [
        p(
          "Local AI is included on Basic, Pro and Plus. The documented approach is on-device processing: prompts and data are handled locally in your browser or local environment rather than a De'System cloud model, and there are no cloud AI quotas or paid AI tiers.",
        ),
        p(
          "What Local AI can read, store or send depends on your device, browser and settings. You decide what you paste, attach or keep locally, and you are responsible for reviewing output before relying on it or publishing it.",
        ),
        p(
          "Output can be wrong or incomplete. Check facts, quotations, code, licences and images, and do not use AI output to impersonate someone, infringe rights, produce unlawful content or make decisions that need professional advice.",
        ),
      ],
    },
    {
      id: "plans-and-fairness",
      number: 7,
      title: "Plans and fairness",
      summary:
        "Basic is free; Pro and Plus add limits and tools, never vote weight or a pass.",
      blocks: [
        p(
          "De'System has three plans: Basic (free), Pro and Plus. Default prices are $149 per month or $1,490 per year for Pro and $349 per month or $3,490 per year for Plus; prices and limits can be changed by platform administrators. The price shown at checkout applies.",
        ),
        table(
          "Basic, Pro and Plus at a glance",
          ["Plan", "Default price", "Video limit", "Ads", "Voting power"],
          [
            [
              "Basic",
              "Free",
              "2 minutes / 100 MB",
              "Home feed and Apps directory; never chats",
              "1 vote",
            ],
            [
              "Pro",
              "$149/mo or $1,490/yr",
              "10 minutes / 500 MB",
              "None (ad-free)",
              "1 vote",
            ],
            [
              "Plus",
              "$349/mo or $3,490/yr",
              "60 minutes / 2 GB",
              "None (ad-free)",
              "1 vote",
            ],
          ],
        ),
        p(
          "Basic may see clearly labelled Home feed video ads and Apps directory sponsored cards. Pro and Plus are ad-free. Advertisements are never inserted into private chats, direct messages, group chats or Rooms.",
        ),
        p(
          "Every plan gets the same vote in Signals and the same rules for Guild join requests. Paid plans change limits and tools such as video length, attachments, Rooms, Guilds, App listings and analytics; they never buy extra voting power or a pass.",
        ),
        links([
          {
            label: "Compare plans on the subscription page",
            href: "/subscription",
          },
        ]),
      ],
    },
    {
      id: "safety-and-moderation",
      number: 8,
      title: "Safety and moderation",
      summary:
        "Report abuse to support, block members in direct messages, and use Guild or platform moderation tools where available.",
      blocks: [
        p(
          "Reporting: On a Signal menu, Report opens your email app addressed to support@system101.network. On mobile Home posts, the report control lets you pick a reason and shows an acknowledgement; some profile views show a report acknowledgement. Those in-app acknowledgements do not create a stored review ticket, so email support with the link, handle and details when you need a report reviewed.",
        ),
        p(
          "Blocking: You can block a member in direct messages. Blocking stops direct messages and calls between you but does not remove you from a Guild or erase past messages.",
        ),
        p(
          "Guild moderation: Guild founders and admins decide join requests, can remove members, manage and pause Rooms, delete group content through available controls and set Guild rules for their own Guild.",
        ),
        p(
          "Platform moderation and appeals: platform administrators review App listings, verify or remove identity verification, manage payouts, remove content that breaks the Terms and restrict or close accounts. There is no automated appeal form or guaranteed response time; email support@system101.network with your account email, the decision or content and any context. We review appeals in good faith.",
        ),
        links([
          { label: "Read the Terms", href: "/legal/terms" },
          { label: "Read the Privacy Policy", href: "/privacy" },
        ]),
      ],
    },
    {
      id: "contact",
      number: 9,
      title: "Contact",
      summary:
        "Questions, reports or appeals go to support@system101.network.",
      blocks: [
        p(
          "Email support@system101.network for questions, reports, appeals, copyright notices or billing requests. Include your account email, relevant links or references and enough detail to investigate.",
        ),
        p(
          "For billing or refund requests, include the Paystack reference from your payment history or receipt. Never send passwords, payment PINs or full card numbers by email; we will not ask for them.",
        ),
      ],
    },
  ] satisfies AboutSection[],
} as const;

export const aboutToc = aboutDocument.sections.map((section) => ({
  id: section.id,
  title: section.title,
  number: section.number,
}));

export const aboutOverviewCards = [
  {
    number: "01",
    title: "What is De'System",
    description: "Purpose, who it is for, Networking and My Network.",
    sectionId: "what-is-desystem",
  },
  {
    number: "02",
    title: "Signals",
    description: "Group proposals, supporting material and the 80% pass rule.",
    sectionId: "signals",
  },
  {
    number: "03",
    title: "Guilds and Rooms",
    description: "How Guilds work and who controls Rooms.",
    sectionId: "guilds-and-rooms",
  },
  {
    number: "04",
    title: "Shelf and Apps",
    description: "Reading and saving books, App discovery and review.",
    sectionId: "shelf-and-apps",
  },
  {
    number: "05",
    title: "Local AI",
    description: "On-device approach as documented, limits and user control.",
    sectionId: "local-ai",
  },
  {
    number: "06",
    title: "Plans and fairness",
    description: "Basic, Pro and Plus limits without buying a vote.",
    sectionId: "plans-and-fairness",
  },
] as const;

export const aboutDistricts = [
  {
    id: "signals",
    district: "DISTRICT A",
    title: "Signals",
    description: "Ideas pass by community vote.",
    sectionId: "signals",
  },
  {
    id: "guilds",
    district: "DISTRICT B",
    title: "Guilds",
    description: "Communities with purpose.",
    sectionId: "guilds-and-rooms",
  },
  {
    id: "shelf",
    district: "DISTRICT C",
    title: "Shelf",
    description: "Books and reading.",
    sectionId: "shelf-and-apps",
  },
  {
    id: "apps",
    district: "DISTRICT D",
    title: "Apps",
    description: "Tools under review.",
    sectionId: "shelf-and-apps",
  },
] as const;
