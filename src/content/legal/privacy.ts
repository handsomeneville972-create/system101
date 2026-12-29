/**
 * Structured content for the De'System Privacy page.
 * The legal shell, TOC search, geometry and footer are shared with Terms.
 */

export type PrivacyBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "subheading"; text: string }
  | {
      kind: "table";
      caption: string;
      headers: [string, string, string];
      rows: [string, string, string][];
    }
  | { kind: "visual"; visual: "retention-ruler" | "rights-arches" };

export type PrivacySection = {
  id: string;
  number: number;
  title: string;
  summary: string;
  blocks: PrivacyBlock[];
};

function p(text: string): PrivacyBlock {
  return { kind: "paragraph", text };
}

function sub(text: string): PrivacyBlock {
  return { kind: "subheading", text };
}

function table(
  caption: string,
  headers: [string, string, string],
  rows: [string, string, string][],
): PrivacyBlock {
  return { kind: "table", caption, headers, rows };
}

export const privacyDocument = {
  title: "Privacy",
  description:
    "What De'System collects, why it is collected, who else sees it, and how to ask for a copy of your data or for your account to be deleted.",
  version: "2.3",
  lastUpdated: "29 December 2026",
  intro:
    "Welcome to De'System. This Privacy Policy explains what we collect when you use De'System, why we collect it, and the choices you have. We aim to collect only what the service needs to work.",
  heroSummary:
    "Your content stays yours. We never sell personal data. Local AI runs on your device.",
  sections: [
    {
      id: "who-we-are",
      number: 1,
      title: "Who we are",
      summary:
        "De'System is a members' network for builders. This policy explains what we collect and the choices you have.",
      blocks: [
        p(
          "De'System is a members' network for builders at system101.network. This policy explains what we collect when you use the service, why we collect it, and the choices you have.",
        ),
      ],
    },
    {
      id: "what-we-collect",
      number: 2,
      title: "What we collect",
      summary:
        "We collect the account details, profile information, content, payment records and technical logs needed to run De'System.",
      blocks: [
        p(
          "Account and sign-in: your email address and, if you set one, a password stored in hashed form by our auth provider. You can also request a one-time email link instead of a password, or continue with Google.",
        ),
        p(
          "Google sign-in: if you choose Continue with Google, Google shares your name, email address and profile picture with us. We use them to create or match your account and to fill your profile. Google never shares your Google password with us. You can remove or replace the picture at any time in Settings.",
        ),
        p(
          "Profile: the display name, interest, bio, goals, avatar, banner and profile theme you enter or upload, plus your identity verification status where an admin has verified your account.",
        ),
        p(
          "Community activity: the Guilds you join, join requests you send or receive, votes you cast, Signals and replies you post, reactions, reports you send, and the invite links created inside your Guilds.",
        ),
        p(
          "Content: posts, replies, images, videos, messages and chat attachments, books you upload or buy, descriptions and prices you set, reviews and ratings you write, Apps you list, and courses you upload or watch.",
        ),
        p(
          "Payments: for paid ebooks, subscriptions, ads, paid Guilds and payouts we keep the transaction reference, amount, status, currency and the email used, processed by Paystack. We store masked card details and an encrypted reusable authorisation token; we do not store full card numbers.",
        ),
        p(
          "Preferences and local device data: settings such as text size, reduced motion, saved cards, blocked members, conversation preferences, local drafts and local AI data processed on your device.",
        ),
        p(
          "App analytics: if you publish an App, we record aggregate listing events (views, outbound clicks, country, device, referring site and campaign tags) tied to a daily rotating anonymous hash. We never store the raw IP address or browser string for analytics.",
        ),
        p(
          "Technical: server logs such as IP address, browser and timestamps, kept for security and reliability.",
        ),
        sub("Data categories at a glance"),
        table(
          "Categories of personal data we collect",
          ["Category", "Examples", "Why we keep it"],
          [
            ["Account and sign-in", "Email, hashed password, Google name/email/profile picture", "Create and protect your account and sign you in"],
            ["Profile", "Display name, username, interest, bio, goals, avatar, banner, theme, verification status", "Show your profile and personalise your account"],
            ["Content and activity", "Posts, replies, messages, attachments, votes, Guilds, Rooms, Shelf books, Apps, reviews", "Provide features, display community content and moderate"],
            ["Payments", "Reference, amount, currency, status, email, masked card details, encrypted token", "Process purchases, payouts, receipts and support"],
            ["Preferences and local data", "Text size, reduced motion, drafts, blocked members, conversation preferences, local AI data", "Remember your settings and provide features"],
            ["Analytics and technical", "Aggregate App events with rotating anonymous hash; server IP, browser, timestamps", "Understand usage and keep the service reliable and secure"],
          ],
        ),
      ],
    },
    {
      id: "how-we-use-it",
      number: 3,
      title: "How we use it",
      summary:
        "We use data to run the service, send essential messages, keep the community safe, show aggregate App analytics and improve reliability.",
      blocks: [
        p(
          "To run the service: accounts, Guilds, Rooms, Signals, posts, messages, uploads, downloads, subscriptions, paid Guilds and payments.",
        ),
        p(
          "To send you the messages the service owes you: sign-in links, password resets, billing notices and security alerts. We do not send marketing email.",
        ),
        p(
          "To keep the community safe: investigating reports, enforcing these Terms, preventing fraud and abuse and moderating content.",
        ),
        p(
          "To show developers aggregate traffic on their own App listings. These analytics are first-party, cookie-free and never used for advertising.",
        ),
        p(
          "To understand what works, in aggregate only, and to maintain security, rate limits and backups.",
        ),
      ],
    },
    {
      id: "local-ai-device",
      number: 4,
      title: "Local AI on your device",
      summary:
        "Local AI is included on every plan and runs on your device. There are no cloud AI quotas or tiers.",
      blocks: [
        p(
          "Local AI is included on Basic, Pro and Plus. It runs on your device, in your browser or in your local environment rather than on a De'System cloud model. There are no cloud AI quotas, AI subscription tiers or pay-per-query AI charges, and De'System does not send your prompts, posts, messages, books or files to a third-party AI provider as part of local AI.",
        ),
        p(
          "Because local AI processes data locally, what it can read, store or send depends on your device, browser and settings. You are responsible for reviewing AI output before you rely on it or publish it.",
        ),
      ],
    },
    {
      id: "sharing-processors",
      number: 5,
      title: "Sharing and processors",
      summary:
        "Our service providers process data to host, store and pay for De'System. We do not sell personal data or share it with advertisers for targeted advertising.",
      blocks: [
        p(
          "Supabase provides sign-in, including Google sign-in, the database and file storage. Files are private where appropriate and served through signed links; some image buckets are public so they can be displayed through our media host.",
        ),
        p(
          "Paystack processes payments and payouts. Card details never touch our servers.",
        ),
        p(
          "Vercel hosts the De'System application and Cloudflare delivers media assets through our media subdomain. Both serve static assets, application pages and stored media as needed to run the service.",
        ),
        p(
          "YouTube and Vimeo host course videos. Loading a course or notes page contacts them, so they see your request like any other site you visit. GIPHY supplies GIFs and stickers when you use the GIPHY picker. LiveKit provides calling where configured.",
        ),
        p(
          "We do not sell personal data, and we do not share it with advertisers for targeted advertising.",
        ),
        sub("Processors and service providers"),
        table(
          "Who processes data and what they handle",
          ["Provider or category", "What it handles", "When it is involved"],
          [
            ["Supabase", "Sign-in, database and file storage", "Using any account or stored content feature"],
            ["Paystack", "Card payments, payouts and payment verification", "Buying a book, subscribing, buying ads, paid Guilds or requesting a payout"],
            ["Vercel", "Application hosting and delivery", "Visiting De'System or loading a page"],
            ["Cloudflare", "Media delivery and caching", "Loading avatars, images and other stored media"],
            ["YouTube and Vimeo", "Hosting course videos", "Loading a course or notes page"],
            ["GIPHY", "GIF and sticker search and delivery", "Using the GIPHY picker in chat"],
            ["LiveKit", "Voice and video calling", "Joining a call where calling is configured"],
          ],
        ),
      ],
    },
    {
      id: "ads",
      number: 6,
      title: "Ads and sponsored placements",
      summary:
        "Basic members may see Home feed video promotions and promoted Apps. Pro and Plus are ad-free, and ads never appear in private chats.",
      blocks: [
        p(
          "Ads are the only paid promotion on De'System. Basic plan members may see two kinds of advertising: promoted video placements in the Home feed, and promoted Apps shown in the Apps directory as clearly labelled sponsored cards. Advertisers buy campaigns through Paystack in KES for monthly or yearly periods; the price shown at checkout applies.",
        ),
        p(
          "Pro and Plus plans are ad-free: active Home feed video promotions and sponsored App placements are hidden for members with the ad-free entitlement. Advertisements are never inserted into private chats, direct messages, group chats or Rooms, and we do not sell targeted advertising based on the content of your messages.",
        ),
        p(
          "Advertisers are responsible for the content, landing pages, products and compliance of their campaigns. We may reject, pause or remove a campaign. Campaign impressions and clicks are tracked for the advertiser's dashboard and may be deduplicated or filtered.",
        ),
      ],
    },
    {
      id: "retention",
      number: 7,
      title: "Retention",
      summary:
        "We keep data only as long as needed to provide the service, meet legal duties or honour your requests. Deleting content removes it from active surfaces.",
      blocks: [
        p(
          "We retain personal data while your account is active. When you delete content or your account in Settings, we remove it from active surfaces and run the deletion process immediately. Backups containing deleted data age out within 30 days. Security and server logs are kept for up to 12 months, audit records for up to 12 months, and payment and tax records for up to 7 years where the law requires. Data under a legal hold is retained until the hold ends. Retention periods vary by data category and applicable law.",
        ),
        p(
          "When you delete content or your account in Settings, the deletion process removes it from active surfaces and runs the steps described under Your rights: owned Apps, ebooks, courses, storage files and chat attachments are removed, and your authentication account and profile are deleted. Some records may remain in backups, logs, audit records, payment and tax records, legal holds or where the law requires; content copied or shared by other people may remain with them.",
        ),
        { kind: "visual", visual: "retention-ruler" },
        sub("Retention by category"),
        table(
          "How different categories are handled",
          ["Data category", "Retention approach", "What changes on deletion"],
          [
            ["Account and profile", "Kept while your account is active", "Deleted immediately through the Settings account deletion process"],
            ["Owned content and uploads", "Kept while published or stored on your account", "Removed from active service and owned storage when deleted or when your account is deleted"],
            ["Backups", "Kept for up to 30 days; deleted data ages out within that period", "Removed when the backup expires"],
            ["Security and server logs", "Kept for up to 12 months", "Aged out under log retention"],
            ["Audit records", "Kept for up to 12 months", "Retained up to the audit retention period, or longer under a legal hold"],
            ["Payment and tax records", "Kept for up to 7 years where required for legal, tax, accounting or fraud-prevention purposes", "May be retained after account deletion where the law requires"],
            ["Legal holds", "Kept until the hold ends", "Released and deleted or aged out after the hold closes"],
            ["Content copied by others", "Controlled by the person who copied it", "Remains with people who copied or saved it outside De'System"],
          ],
        ),
      ],
    },
    {
      id: "your-rights",
      number: 8,
      title: "Your rights",
      summary:
        "You can edit your profile, export data, delete your account in Settings, or email us for access, correction, objection and complaints.",
      blocks: [
        p(
          "You can edit your profile, avatar, banner and appearance at any time from Settings. You can export a JSON copy of your profile, preferences, payment history, campaigns and payout details from Settings.",
        ),
        p(
          "You can delete your account from Settings. The deletion process hands any Guilds you lead to the most active remaining member (or deletes empty Guilds), removes owned Apps, ebooks and courses, removes owned storage files including avatars, post media, App assets, book and course files and chat attachments, and deletes your authentication account and profile. Some records, such as payment and tax records, backups, audit logs and legal holds, may be retained where required by law or for fraud prevention. Content copied or shared by other people may remain with them.",
        ),
        p(
          "You can ask what we hold about you, or correct anything inaccurate, by emailing support@system101.network. You can also object to processing or complain to your data protection authority where that applies; contacting support first helps us try to resolve the issue.",
        ),
        { kind: "visual", visual: "rights-arches" },
      ],
    },
    {
      id: "security",
      number: 9,
      title: "Security",
      summary:
        "We use access controls, private storage and field-level encryption for saved payment tokens. Chat is not end-to-end encrypted, and no system is perfectly secure.",
      blocks: [
        p(
          "Accounts are protected through Supabase Auth, including hashed passwords for password accounts. Database access is governed by row-level security rules, and private files such as chat attachments, ebook files and course files are served through signed links rather than public URLs.",
        ),
        p(
          "Saved payment authorisation tokens are encrypted at field level with AES-256-GCM; card details are handled by Paystack and full card numbers are never stored on our servers. Chat is not end-to-end encrypted: messages and attachments are stored on our servers and can be accessed by the service providers that host the database and storage and by people who have access to those systems for operation and security.",
        ),
        p(
          "Data is transmitted between your browser and De'System over HTTPS/TLS. No system is perfectly secure: keep your sign-in details safe, use a strong unique password and tell support@system101.network if you believe your account or data has been compromised.",
        ),
      ],
    },
    {
      id: "children",
      number: 10,
      title: "Children",
      summary:
        "De'System is not directed to children under 13. Contact support if you believe a child under 13 has created an account.",
      blocks: [
        p(
          "De'System is not directed to children under 13. You must be at least 13 years old (or the higher minimum age required where you live) and old enough to enter into a binding contract to use the service. When you create an account we ask for your date of birth to confirm you meet the minimum age before onboarding can be completed.",
        ),
        p(
          "We do not knowingly collect personal data from children under 13. If you believe a child under 13 has created an account, email support@system101.network with enough detail for us to locate it, and we will review and delete the account and associated data where appropriate.",
        ),
      ],
    },
    {
      id: "cookies",
      number: 11,
      title: "Cookies and local storage",
      summary:
        "We use essential sign-in cookies and local browser storage for drafts and preferences. Analytics are aggregate and cookie-free.",
      blocks: [
        p(
          "We use the session cookies that keep you signed in and the account-switcher cookie that stores saved account sessions on your device. They are essential to authentication.",
        ),
        p(
          "We use browser local storage for drafts, feed scroll state, sidebar and interface preferences, and other local settings. You can clear local cache from Settings.",
        ),
        p(
          "App analytics are aggregate and cookie-free; they use a daily rotating anonymous hash, not a stored identifier. We do not run advertising trackers, and we do not build profiles across other websites.",
        ),
        sub("Cookies and browser storage we use"),
        table(
          "Cookies and browser storage",
          ["Name or type", "What it is", "Purpose"],
          [
            ["Session cookies", "Essential authentication cookies set by Supabase Auth", "Keep you signed in and protect your session"],
            ["Account switcher cookie", "A saved-account cookie for accounts you add on your device", "Let you switch between saved accounts on this device"],
            ["Browser local storage", "Local storage in your browser for drafts, feed scroll state and interface preferences", "Remember your settings and drafts; clear it from Settings"],
            ["App analytics hash", "A daily rotating anonymous hash, not a cookie or stored identifier", "Aggregate App listing views and clicks"],
          ],
        ),
      ],
    },
    {
      id: "payments",
      number: 12,
      title: "Payments",
      summary:
        "Paystack processes cards, subscriptions, ads, paid Guilds and payouts. We keep transaction records and masked card details, not full card numbers.",
      blocks: [
        p(
          "Payments for paid ebooks, subscriptions, ads, paid Guilds and payouts are processed by Paystack. Card details never touch our servers.",
        ),
        p(
          "We keep transaction references, amounts, currencies, statuses and the email used, plus masked card details (brand, last four digits and expiry) and an encrypted reusable Paystack authorisation token so renewals and saved-card features can work. We do not store full card numbers. Payment and tax records may be retained where required by law.",
        ),
      ],
    },
    {
      id: "privacy-changes",
      number: 13,
      title: "Changes and contact",
      summary:
        "We update this page when the policy changes and show the last-updated date. Questions and requests go to support@system101.network.",
      blocks: [
        p(
          "We will update this page when the policy changes and revise the last-updated date. Where changes are material, we may also provide notice in the app or by email where practical.",
        ),
        p("Questions, requests or complaints: support@system101.network."),
      ],
    },
  ] satisfies PrivacySection[],
  versionHistory: [
    {
      version: "2.3",
      date: "29 December 2026",
      summary:
        "Refined Privacy page with architectural section, Local-first flow, room cards, named processors, specified retention periods, rights arches, age-verification detail and locked contrast tokens.",
    },
    {
      version: "1.0",
      date: "17 November 2026",
      summary: "Previous Privacy policy page.",
    },
  ],
} as const;

export const privacyToc = [
  ...privacyDocument.sections.map((section) => ({
    id: section.id,
    title: section.title,
    number: section.number,
  })),
  { id: "privacy-version-history", title: "Version history" },
];

export const privacyRoomCards = [
  {
    room: "ROOM A",
    title: "Account",
    description: "Identity, settings and control of your account.",
    sectionId: "what-we-collect",
  },
  {
    room: "ROOM B",
    title: "Chat",
    description: "Private conversations and files, kept private.",
    sectionId: "security",
  },
  {
    room: "ROOM C",
    title: "Signals",
    description: "Votes at 80% to pass, community decisions.",
    sectionId: "how-we-use-it",
  },
  {
    room: "ROOM D",
    title: "Device",
    description: "Local AI, storage and settings on your device.",
    sectionId: "local-ai-device",
  },
] as const;

export const privacyOverviewCards = [
  {
    number: "01",
    title: "What we collect",
    description:
      "What you provide and what the network needs to work: account details, content you create, and basic device and usage data.",
    sectionId: "what-we-collect",
  },
  {
    number: "02",
    title: "Local AI on your device",
    description:
      "Where offered, Local AI runs on your device. Your prompts and data are processed locally where possible, and you are responsible for reviewing AI output.",
    sectionId: "local-ai-device",
  },
  {
    number: "03",
    title: "Sharing and processors",
    description:
      "We never sell personal data. We share only what is necessary with service providers who help us host, store and run De'System.",
    sectionId: "sharing-processors",
  },
  {
    number: "04",
    title: "Retention",
    description:
      "Active data is kept while your account is open, backups age out within 30 days, logs and audit records are kept up to 12 months, and payment or tax records up to 7 years where required.",
    sectionId: "retention",
  },
  {
    number: "05",
    title: "Your rights",
    description:
      "Access, correct, delete, object, export or complain. Change settings or contact support and we will act on your request.",
    sectionId: "your-rights",
  },
  {
    number: "06",
    title: "Security",
    description:
      "Access controls, row-level security, HTTPS/TLS in transit, private storage and field-level encryption for saved payment tokens. Chat is not end-to-end encrypted.",
    sectionId: "security",
  },
] as const;
