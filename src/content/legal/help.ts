/**
 * Structured content for the De'System Help page.
 * Answers are audited against the app UI, the Terms and the Privacy page.
 * Inline links use [label](/path) and are rendered by the page component.
 */

export type HelpQuestion = {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
};

export type HelpSection = {
  id: string;
  number: number;
  title: string;
  /** One line shown on the overview card. */
  overview: string;
  /** One line shown under the full section heading. */
  inShort: string;
  questions: HelpQuestion[];
};

export type HelpPopular = {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
  sectionId: string;
};

export type HelpRoute = {
  key: "A" | "B" | "C" | "D";
  title: string;
  line: string;
  sectionId: string;
  checkpoints: number;
};

export type HelpLayer = {
  number: number;
  label: string;
  sub: string;
  sectionId: string;
};

export const HELP_LAST_UPDATED = "December 29, 2026";

export const helpRoutes: HelpRoute[] = [
  {
    key: "A",
    title: "Account, login and profile",
    line: "Account, login and profile.",
    sectionId: "account-and-login",
    checkpoints: 4,
  },
  {
    key: "B",
    title: "Signals, votes and passes",
    line: "Signals, votes and passes.",
    sectionId: "signals-and-voting",
    checkpoints: 4,
  },
  {
    key: "C",
    title: "Guilds and Rooms",
    line: "Guilds and Rooms, communities and chats.",
    sectionId: "guilds-and-rooms",
    checkpoints: 4,
  },
  {
    key: "D",
    title: "Plans and billing",
    line: "Plans and billing, Basic, Pro and Plus.",
    sectionId: "shelf-apps-and-plans",
    checkpoints: 4,
  },
];

/** Six tower layers, bottom (01) to top (06). */
export const helpLayers: HelpLayer[] = [
  { number: 1, label: "Account", sub: "You, your device, your keys.", sectionId: "account-and-login" },
  { number: 2, label: "Signals", sub: "Votes, proposals, decisions.", sectionId: "signals-and-voting" },
  { number: 3, label: "Guilds", sub: "Communities, rooms, roles.", sectionId: "guilds-and-rooms" },
  { number: 4, label: "Shelf", sub: "Your content, your library.", sectionId: "shelf-apps-and-plans" },
  { number: 5, label: "Apps", sub: "Tools, mini-apps, install.", sectionId: "shelf-apps-and-plans" },
  { number: 6, label: "Billing", sub: "Plans, payment, extras.", sectionId: "shelf-apps-and-plans" },
];

export const helpSections: HelpSection[] = [
  {
    id: "getting-started",
    number: 1,
    title: "Getting started",
    overview: "First steps, the basics, and how De'System works on your device.",
    inShort: "One account, one profile, then your people.",
    questions: [
      {
        id: "help-create-account",
        question: "How do I create an account",
        answer:
          "Open Sign up and enter your full name, email address and password, or choose Continue with Google. Add your date of birth to confirm you meet the minimum age, accept the Terms, then choose Create account. Open the confirmation link we email to you, then sign in and pick an interest in onboarding.",
        keywords: ["create", "sign up", "register", "account", "google", "onboarding", "age"],
      },
      {
        id: "help-set-up-profile",
        question: "How do I set up my profile and icon",
        answer:
          "Open Settings → Account and choose Change avatar or Change banner to upload your pictures. Choose Edit profile to set your display name, interest and bio, then choose Save changes. Your name, handle and picture show on your profile and beside your posts.",
        keywords: ["profile", "avatar", "banner", "icon", "display name", "bio", "interest", "handle"],
      },
      {
        id: "help-networking",
        question: "What are Networking and My Network",
        answer:
          "The Network page lists the people you are networked with and people you can network with. Choose Network on a member to connect; the button changes to Networked and the link works both ways. Open a profile from there to see details and send a message.",
        keywords: ["network", "networking", "my network", "connect", "connect with", "people"],
      },
      {
        id: "help-first-post",
        question: "How do I make my first post",
        answer:
          "Open Home and use the composer to write a post, add up to four images and one video, then publish. Basic and Pro posts allow up to 1,200 characters; Plus allows long-form posts up to 20,000 characters. Video can be up to 2 minutes on Basic, 10 minutes on Pro and 60 minutes on Plus. See [posting and video limits](/legal/terms#posting-limits).",
        keywords: ["post", "first post", "publish", "home", "composer", "video", "images", "characters"],
      },
      {
        id: "help-find-guilds",
        question: "How do I find Guilds",
        answer:
          "Open Guilds and browse by interest. Open a Guild you like and choose Request to join with a written reason of at least 50 characters. The founder or an admin approves or declines the request. To start your own, choose Create group on the Guilds page; the creator becomes the founder.",
        keywords: ["guild", "guilds", "find", "discover", "join", "interest", "create group"],
      },
    ],
  },
  {
    id: "account-and-login",
    number: 2,
    title: "Account and login",
    overview: "Keys, devices, recovery, and keeping your account secure.",
    inShort: "One account, one email, one password to protect.",
    questions: [
      {
        id: "help-sign-in",
        question: "How do I sign in",
        answer:
          "Open Sign in and enter your email address and password, or choose Continue with Google. If you prefer not to type a password, choose Email me a sign-in link instead and open the link on the same device. On a shared device, use Add another account only for accounts you are happy to keep saved there.",
        keywords: ["sign in", "log in", "login", "google", "sign-in link", "magic link", "device"],
      },
      {
        id: "help-forgot-password",
        question: "I forgot my password",
        answer:
          "On the Sign in screen choose Forgot password? and enter the email address on your account. Choose Send reset link; we email you a secure link. Open the link, choose a new password of at least 8 characters, confirm it, and choose Update password. You can also open Settings → Security and choose Send password reset email.",
        keywords: ["forgot", "password", "reset", "recover", "locked out", "sign in"],
      },
      {
        id: "help-change-email",
        question: "How do I change my email address",
        answer:
          "The email on your account is your sign-in and recovery email. Settings does not show a change-email field at the moment; Settings → Security shows the recovery email on your account. To ask for a change, email support@system101.network from the address on the account.",
        keywords: ["change email", "email address", "update email", "recovery email", "account email"],
      },
      {
        id: "help-verification-badge",
        question: "Is there an account verification badge",
        answer:
          "Yes. Identity verification is an admin-managed badge that an administrator can add to a profile after review. It is separate from the Pro and Plus member marks and cannot be bought. It is not a guarantee that a member is who they claim to be. See [who can use De'System](/legal/terms#who-can-use).",
        keywords: ["verified", "verification", "badge", "identity", "admin", "member mark"],
      },
      {
        id: "help-account-security",
        question: "How do I keep my account secure",
        answer:
          "Open Settings → Security and choose Sign out everywhere to revoke refresh sessions on all devices, or Send password reset email to change your password through a secure email link. Never share your password or payment PIN. If you think someone accessed your account without permission, change your password and email support@system101.network.",
        keywords: ["security", "secure", "password", "sessions", "sign out everywhere", "hacked", "compromised"],
      },
      {
        id: "help-delete-account",
        question: "How do I delete my account",
        answer:
          "Open Settings → Account and choose Delete account, then choose Delete account again in the confirmation panel. Your authentication account and profile are deleted, and owned Apps, ebooks, courses, storage files and chat attachments are removed. Guilds you lead pass to the most active remaining member, or are deleted when empty. Backups age out within 30 days, while payment and tax records may be kept for up to 7 years where required. Read the [Privacy Policy](/privacy#your-rights) for the full detail.",
        keywords: ["delete", "delete account", "close account", "data", "removal", "privacy"],
      },
    ],
  },
  {
    id: "signals-and-voting",
    number: 3,
    title: "Signals and voting",
    overview: "How proposals pass, where to track votes, and what counts.",
    inShort: "80% of cast yes and no votes. One member, one vote.",
    questions: [
      {
        id: "help-suggest-signal",
        question: "How do I suggest a signal",
        answer:
          "Open Signals and choose Suggest a signal, or use the composer on Home. Pick the group under Send to, add a title of up to 160 characters, the details, optional tags and up to four images, then choose Send for voting. The Signal is posted into the Guild's conversation and pinned there for voting.",
        keywords: ["suggest", "signal", "signals", "create", "proposal", "composer", "send for voting"],
      },
      {
        id: "help-supporting-material",
        question: "What is Supporting material",
        answer:
          "Supporting material helps voters understand a Signal before they vote. A Signal can include up to four images and structured list items. On Pro and Plus, bundle categories labelled Research, Demo and Documents are available, with a size allowance of 25 MB on Basic, 100 MB on Pro and 500 MB on Plus. Material must be relevant, lawful and owned or licensed by you, and it does not guarantee a pass.",
        keywords: ["supporting", "material", "research", "demo", "documents", "bundle", "images", "attachments"],
      },
      {
        id: "help-vote-signal",
        question: "How do I vote on a signal",
        answer:
          "Open the Signal and choose Upvote signal or Downvote signal. Only members of that Guild may vote, the author cannot vote on their own Signal, and each member gets one vote that can be changed or cleared before voting ends. A reason can be added to a no vote where the form offers one. Votes cast after the window ends are rejected by the server.",
        keywords: ["vote", "votes", "upvote", "downvote", "yes", "no", "change vote", "who can vote"],
      },
      {
        id: "help-signal-pass",
        question: "How does a signal pass",
        answer:
          "At least one vote must be cast and at least 80% of cast yes and no votes must be yes. The pass rate counts cast votes only; views, comments and abstentions do not count. The server checks the threshold after each vote, so a Signal can pass before its voting window closes. A Signal that does not reach the threshold by the time the window ends is rejected.",
        keywords: ["pass", "passes", "80", "80 percent", "threshold", "voting window", "48 hours", "rejected"],
      },
      {
        id: "help-passed-showcase",
        question: "What is the passed-only showcase",
        answer:
          "The Passed tab of Signals shows passed Signals only, with their pass rate. The other tabs show My groups, Top rated and Newest. A rejected Signal is not shown in the passed feed, although its record may remain visible to the Guild.",
        keywords: ["showcase", "passed", "passes", "signals", "feed", "tabs", "showcase"],
      },
      {
        id: "help-pass-rate",
        question: "How is the pass rate calculated",
        answer:
          "The pass rate is yes votes divided by all cast yes and no votes, rounded to a whole percentage. A Signal with no votes shows 0% and cannot pass. Paid plans never add votes, vote weight, priority ranking or a higher pass rate.",
        keywords: ["pass rate", "percent", "percentage", "count", "results", "weight", "plus"],
      },
      {
        id: "help-signal-did-not-pass",
        question: "Why did my signal not pass",
        answer:
          "It did not reach 80% yes among cast votes before the voting window closed, or no votes were cast. A rejected Signal stays out of the passed showcase, although its group record may remain visible to the Guild.",
        keywords: ["did not pass", "failed", "rejected", "why", "showcase"],
      },
      {
        id: "help-resubmit-signal",
        question: "Can I resubmit a signal as implemented",
        answer:
          "There is no resubmit button in the current product. To try again, choose Suggest a signal and create a new Signal for the Guild with updated Supporting material.",
        keywords: ["resubmit", "resubmission", "try again", "signal", "implemented"],
      },
    ],
  },
  {
    id: "guilds-and-rooms",
    number: 4,
    title: "Guilds and Rooms",
    overview: "Find or start a guild, invite members, and manage rooms.",
    inShort: "Founders and admins run group Rooms; you manage your DM Rooms.",
    questions: [
      {
        id: "help-join-guild",
        question: "How do I join a Guild",
        answer:
          "Open Guilds, pick an interest and open a Guild. Choose Request to join and send a reason of at least 50 characters. The founder and admins can approve or decline the request; other members see the request in Inbox. A declined request may include feedback and a cooldown before you can ask again.",
        keywords: ["join", "guild", "guilds", "request to join", "membership", "inbox", "declined"],
      },
      {
        id: "help-create-guild",
        question: "How do I create a Guild",
        answer:
          "Open Guilds and choose Create group. Pick the interest, give the Guild a name and rules, and submit; the creator becomes the founder (leader). You can lead up to 3 Guilds on Basic, 10 on Pro and 25 on Plus. A Guild becomes active after at least two distinct members join.",
        keywords: ["create", "start", "guild", "group", "create group", "founder", "leader", "limit"],
      },
      {
        id: "help-guild-roles",
        question: "What are the Guild roles",
        answer:
          "Each Guild has a founder (leader), admins and members. The founder can edit the Guild, assign or remove admins, remove members and transfer leadership. Admins manage join requests, Rooms, Signals and members within the powers shown in the product. A founder cannot leave while they are leader; transfer leadership first. If a founder deletes their account, the Guild passes to the most active remaining member, or is deleted when empty.",
        keywords: ["roles", "founder", "leader", "admin", "admins", "member", "transfer", "permissions"],
      },
      {
        id: "help-dm-rooms",
        question: "Can I create a Room in direct messages",
        answer:
          "Yes. In a direct message, choose Create room, give the Room a name and an emoji, then confirm. A DM Room creator can delete their own Room, and either participant can hide a Room for themselves. The Main Room of a DM cannot be deleted.",
        keywords: ["room", "rooms", "direct message", "dm", "create room", "emoji", "hide", "delete"],
      },
      {
        id: "help-group-rooms",
        question: "Who can create, pause or delete a Room in a group",
        answer:
          "Only the Guild founder and admins can create, edit, pause, resume, delete or restore group Rooms and decide room requests. Other members can use Request room where that option is shown, but a Room is created only after a founder or admin approves it. Pausing stops new messages while existing messages stay visible. Deleting marks the Room deleted and it can be restored where the restore controls are available. The Main Room cannot be deleted.",
        keywords: ["room", "group", "create room", "pause", "resume", "delete", "restore", "request room", "admin"],
      },
      {
        id: "help-leave-guild-room",
        question: "How do I leave a Guild or Room",
        answer:
          "To leave a Guild, open the Guild menu and choose Leave group, then confirm. You lose access to that Guild's chat and its Rooms. Leaving does not delete posts you made elsewhere. The founder cannot leave while leader; transfer leadership first. To step out of a DM Room without deleting it, hide the Room for yourself.",
        keywords: ["leave", "exit", "quit", "guild", "room", "hide", "leave group"],
      },
    ],
  },
  {
    id: "shelf-apps-and-plans",
    number: 5,
    title: "Shelf, Apps and plans",
    overview: "Your library, tools and mini-apps, and simple fair plans.",
    inShort: "Save books, submit apps, and pick the plan that fits.",
    questions: [
      {
        id: "help-shelf-save-read",
        question: "How do I save and read books on Shelf",
        answer:
          "Open Shelf to browse the ebook library. Choose Save on a book to add it to Saved books in the Shelf sidebar, and open it to read. Free books can be downloaded by signed-in members; paid books are bought in US dollars through Paystack and are available to buyers and the uploader. You can leave a review on a book from its page.",
        keywords: ["shelf", "save", "saved", "books", "read", "ebook", "library", "review", "download"],
      },
      {
        id: "help-submit-app",
        question: "How do I submit an app",
        answer:
          "Open Apps and start a listing, or use Apps from your profile. The form has three steps: Basics, Details, and Media & review. Add the app title and description, choose an app icon (JPG, PNG or WebP, under 2 MB) and one to three screenshots (JPG, PNG or WebP, under 5 MB each), confirm you own the listing, then choose Submit app. Basic and Pro allow one App listing; Plus allows up to five.",
        keywords: ["app", "apps", "submit", "submit app", "listing", "screenshots", "icon", "publish", "release"],
      },
      {
        id: "help-live-under-review",
        question: "What does live under review mean",
        answer:
          "After you choose Submit app, your listing goes live in the Apps directory with an Under review badge while an admin reviews it. An admin may later approve it, leave it under review, or decline or remove it. Listing an app is free, and submitting does not guarantee approval or placement. See [Apps in the Terms](/legal/terms#apps).",
        keywords: ["under review", "live", "live under review", "review", "badge", "approval", "decline", "remove"],
      },
      {
        id: "help-plans-difference",
        question: "What is the difference between Basic, Pro and Plus",
        answer:
          "Every plan gets the same vote and the same 80% pass rule. Basic is free; Pro adds longer video, no ads and more tools; Plus adds long-form posts, private and paid Guilds, and more Room, Guild and App allowances. See [subscriptions in the Terms](/legal/terms#subscriptions) for plans, prices and limits.",
        keywords: ["basic", "pro", "plus", "plans", "difference", "video", "ads", "price", "compare"],
      },
      {
        id: "help-upgrade-plan",
        question: "How do I upgrade my plan",
        answer:
          "Open Subscription from your profile or Settings. Choose the monthly or annual billing interval, then choose Upgrade to Pro or Upgrade to Plus and pay through Paystack. The new plan starts after the payment is verified on the server and begins a new billing period; no hidden proration charges are added. Paid plans never change your vote weight or a Signal result.",
        keywords: ["upgrade", "subscription", "plan", "checkout", "paystack", "billing", "annual", "monthly"],
      },
      {
        id: "help-renewal",
        question: "How does renewal work",
        answer:
          "Paid plans renew automatically at the end of each billing period through Paystack recurring billing when recurring billing is enabled. When a renewal payment fails, the subscription enters a past-due state with a grace period (currently 3 days) while payment is retried or you update your payment method. If payment is not recovered before the grace period ends, the plan returns to Basic.",
        keywords: ["renew", "renewal", "recurring", "billing", "failed payment", "past due", "grace period"],
      },
      {
        id: "help-cancel-plan",
        question: "How do I cancel my plan",
        answer:
          "Open Subscription and choose Cancel subscription. Cancellation stops future renewal, keeps your paid features active until the end of the paid period, and moves you to Basic at period end. You can choose Resume plan before the period ends. Posts, videos, Guilds, Rooms, saved books and followers stay; existing long videos remain playable, but new uploads must fit your current plan.",
        keywords: ["cancel", "cancellation", "downgrade", "resume", "subscription", "period end", "basic"],
      },
      {
        id: "help-billing-problem",
        question: "I have a billing or refund problem",
        answer:
          "Open Subscription → Billing history to find the payment and its Paystack reference. Subscription payments are non-refundable to the fullest extent permitted by law, except where the law requires a refund. Email support@system101.network with your Paystack reference for billing questions. The same rules apply in the [Terms](/legal/terms#subscriptions).",
        keywords: ["billing", "refund", "payment", "invoice", "receipt", "paystack", "history", "problem", "charge"],
      },
    ],
  },
  {
    id: "report-and-contact",
    number: 6,
    title: "Report and contact",
    overview: "Report an issue, appeal a decision, or talk to support.",
    inShort: "Email support with links. Never send your password or payment PIN.",
    questions: [
      {
        id: "help-report",
        question: "How do I report a post, user or Guild",
        answer:
          "In the menu on a Signal, choose Report; it opens your email app with a report addressed to support@system101.network. On mobile Home posts, the report control lets you pick a reason and shows an acknowledgement, and some profile views show a Report control with an acknowledgement. These in-app acknowledgements do not create a ticket. To make sure a post, profile or Guild is reviewed, email support@system101.network with the link and details.",
        keywords: ["report", "post", "user", "profile", "guild", "abuse", "spam", "signal", "menu"],
      },
      {
        id: "help-block",
        question: "How do I block someone",
        answer:
          "Open the direct message with the member, open the conversation menu and choose Block. Blocking stops direct messages and calls between you both. It does not remove you from a Guild or erase past messages, and the block can be reversed with Unblock in the same menu.",
        keywords: ["block", "unblock", "direct message", "dm", "stop contact", "harassment"],
      },
      {
        id: "help-moderation",
        question: "What can moderators do",
        answer:
          "Guild founders and admins moderate their own Guilds. Platform admins can review App listings, add or remove identity verification, manage payouts, remove content, and restrict or close accounts when the Terms or the law are broken, or when an account is used for fraud or abuse. Where reasonable, we tell you the reason and how to contact us about it.",
        keywords: ["moderation", "moderator", "admin", "remove", "suspend", "close account", "outcome"],
      },
      {
        id: "help-appeal",
        question: "How do I appeal a moderation decision",
        answer:
          "There is no automated appeal form and no guaranteed response time. Email support@system101.network with your account email, the content or decision concerned and any context you want reviewed. Appeals are reviewed in good faith, and records needed for safety, fraud prevention or legal reasons may be kept.",
        keywords: ["appeal", "moderation", "decision", "suspend", "removed", "restore", "review"],
      },
      {
        id: "help-contact-support",
        question: "How do I contact support",
        answer:
          "Email support@system101.network or use the Still stuck card on this page. Include your account email, the page or Guild link, screenshots if you have them, and the steps to reproduce the problem. For billing, add the Paystack reference from Billing history. Never send your password or payment PIN.",
        keywords: ["contact", "support", "email", "help", "stuck", "screenshots", "steps", "pin"],
      },
    ],
  },
];

export const helpPopular: HelpPopular[] = [
  {
    id: "popular-signal-pass",
    question: "How does a signal pass",
    answer:
      "A signal passes when at least one vote is cast and at least 80% of cast yes and no votes are yes. The pass rate counts votes only, not views or comments. A rejected signal does not enter the passed showcase. Read [Signals and voting](#signals-and-voting).",
    keywords: ["signal", "pass", "80", "votes", "voting", "threshold"],
    sectionId: "signals-and-voting",
  },
  {
    id: "popular-room-in-group",
    question: "Who can create a Room in a group",
    answer:
      "Only the Guild founder and admins can create, delete or pause group Rooms. Other members can request a Room where the option is shown, but it is created only after a founder or admin approves it. The Main Room cannot be deleted. See [Guilds and Rooms](#guilds-and-rooms).",
    keywords: ["room", "group", "create", "delete", "pause", "admin", "guild"],
    sectionId: "guilds-and-rooms",
  },
  {
    id: "popular-submit-app",
    question: "How do I submit an app",
    answer:
      "Open Apps, start a listing and complete Basics, Details, and Media & review. Add an app icon and one to three screenshots, then choose Submit app. The listing goes live under review with an Under review badge. See [Shelf, Apps and plans](#shelf-apps-and-plans).",
    keywords: ["app", "submit", "listing", "screenshots", "review", "publish"],
    sectionId: "shelf-apps-and-plans",
  },
  {
    id: "popular-basic-pro-plus",
    question: "What is the difference between Basic, Pro and Plus",
    answer:
      "Basic is free with standard video. Pro adds longer video, no ads and more tools. Plus adds very long video, long-form posts and more App listings. Votes and the 80% pass rule are the same on every plan. See [Shelf, Apps and plans](#shelf-apps-and-plans).",
    keywords: ["basic", "pro", "plus", "plans", "difference", "video", "price"],
    sectionId: "shelf-apps-and-plans",
  },
  {
    id: "popular-report",
    question: "How do I report a post or a Guild",
    answer:
      "Use the report control where it appears, or the Report item in a Signal menu. In-app acknowledgements do not create a ticket. Email support@system101.network with the link so the report is reviewed. See [Report and contact](#report-and-contact).",
    keywords: ["report", "post", "guild", "abuse", "signal", "support"],
    sectionId: "report-and-contact",
  },
  {
    id: "popular-delete-account",
    question: "How do I delete my account",
    answer:
      "Open Settings → Account and choose Delete account, then confirm. Owned content and files are removed, and Guilds you lead pass to the most active remaining member. Some records, such as payment and tax records and backups, may be kept as described in the Privacy Policy. See [Account and login](#account-and-login) and the [Privacy Policy](/privacy#your-rights).",
    keywords: ["delete", "account", "close", "privacy", "data"],
    sectionId: "account-and-login",
  },
];

export const helpDocument = {
  title: "Help",
  description:
    "Find answers about your account, Signals, Guilds, Rooms, Shelf, Apps and plans, or contact De'System support.",
  version: "1.0",
  lastUpdated: HELP_LAST_UPDATED,
  intro:
    "Find answers about your account, Signals, Guilds, Rooms, Shelf, Apps and plans, or contact support.",
  inShort:
    "Find answers fast, or reach support@system101.network. Never share your password or payment PIN.",
  eyebrow: "Help",
} as const;

export const helpToc = helpSections.map((section) => ({
  id: section.id,
  title: section.title,
  number: section.number,
}));

/** Flat list used by search and deep links. */
export const helpAllQuestions: {
  id: string;
  question: string;
  keywords: string[];
  sectionId: string;
}[] = [
  ...helpPopular.map((item) => ({
    id: item.id,
    question: item.question,
    keywords: item.keywords,
    sectionId: item.sectionId,
  })),
  ...helpSections.flatMap((section) =>
    section.questions.map((question) => ({
      id: question.id,
      question: question.question,
      keywords: question.keywords,
      sectionId: section.id,
    })),
  ),
];
