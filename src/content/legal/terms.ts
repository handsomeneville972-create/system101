/**
 * Structured content for the De'System Terms page.
 * Content lives here so legal copy can be reviewed and versioned separately
 * from the shell, navigation, table of contents and animation components.
 */

export type LegalBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "subheading"; text: string }
  | { kind: "visual"; visual: "pass-rule" };

export type LegalSection = {
  id: string;
  number: number;
  title: string;
  summary: string;
  blocks: LegalBlock[];
};

export type LegalDefinition = {
  term: string;
  definition: string;
};

export type LegalVersion = {
  version: string;
  date: string;
  summary: string;
};

function p(text: string): LegalBlock {
  return { kind: "paragraph", text };
}

function list(items: string[]): LegalBlock {
  return { kind: "list", items };
}

function sub(text: string): LegalBlock {
  return { kind: "subheading", text };
}

export const termsDocument = {
  title: "Terms",
  description:
    "The rules for using De'System: accounts, Networking, posts and media limits, Signals and the 80% pass rule, Guilds, Rooms, chats, Shelf books, Apps, subscriptions, local AI, ads, reporting, moderation and account deletion.",
  version: "1.0",
  lastUpdated: "29 December 2026",
  intro:
    "Welcome to De'System. These Terms explain the agreement between you and De'System when you use Signals, Guilds, Rooms, Shelf, or Apps. By creating an account or using the network, you agree to these Terms.",
  definitions: [
    {
      term: "Signal",
      definition:
        "A proposal posted inside a Guild or suggested from a Guild chat for members to vote on. A Signal has a title, a description, optional Supporting material, a voting window and a result. Signals that pass appear in the Signals showcase; Signals that do not pass remain outside it.",
    },
    {
      term: "Pass rate",
      definition:
        "The share of cast votes on a Signal that are yes votes, calculated as yes votes divided by all cast yes and no votes, shown as a rounded percentage. A Signal needs a pass rate of at least 80% and at least one cast vote to pass.",
    },
    {
      term: "Supporting material",
      definition:
        "The optional images, structured list items and bundle material attached to a Signal to help members understand it. Depending on the plan and feature availability, bundle material can use Research, Demo or Documents labels, with a plan bundle-size allowance of 25 MB on Basic, 100 MB on Pro and 500 MB on Plus.",
    },
    {
      term: "Guild",
      definition:
        "A member-run group organised around one of De'System's interests. A Guild has a founder (its leader), may have admins and members, receives join requests and can hold Signals, Rooms and group chats.",
    },
    {
      term: "Room",
      definition:
        "A conversation space inside a Guild or a direct message. A Guild starts with a Main Room; additional text or voice Rooms can be created for a Guild or a DM. Group Rooms are managed by the Guild founder and admins, while DM Room creators can manage their own Rooms.",
    },
    {
      term: "Shelf",
      definition:
        "De'System's ebook library, where members publish free or paid books, readers save and buy books, and signed-in readers can leave reviews. Authors set the price of paid books within the platform's price rules.",
    },
    {
      term: "App",
      definition:
        "A software listing submitted to the Apps directory by a member developer. A listing includes the developer's description, links, media and other details. Submitting a listing is free and places it in the live-under-review state, where it may be shown publicly until an admin approves or removes it.",
    },
  ] satisfies LegalDefinition[],
  sections: [
    {
      id: "agreement",
      number: 1,
      title: "Agreement to these Terms",
      summary:
        "By using De'System you agree to these Terms. If you do not agree, do not use the service.",
      blocks: [
        p(
          "These Terms form an agreement between you and De'System, which operates system101.network and related apps and services (together, \"De'System\", \"we\", \"us\" or \"our\"). They apply whenever you visit De'System, create an account, post content, join a Guild, vote on a Signal, send a message, publish a book or App, buy something or subscribe to a paid plan.",
        ),
        p(
          "You must follow these Terms together with our Privacy page and any rules shown inside a Guild or at checkout. If a Guild has its own rules, those rules govern how that Guild is run, but they do not replace these Terms. If any part of these Terms conflicts with a rule a Guild sets, these Terms control.",
        ),
        p(
          "If you do not agree to these Terms, do not create an account or use De'System. If you are already using De'System and do not agree to an update, stop using the service and delete your account from Settings.",
        ),
      ],
    },
    {
      id: "who-can-use",
      number: 2,
      title: "Who can use De'System",
      summary:
        "You need an account to take part, you must meet the age and capacity requirements, and you must not be barred from using the service.",
      blocks: [
        p(
          "You may browse public pages without an account. An account is required to post, reply, network, send messages, join Guilds, vote, save items, publish books or Apps, buy paid books, subscribe to a plan or use other member features.",
        ),
        p(
          "You must be at least 13 years old (or the higher minimum age required where you live) and old enough to enter into a binding contract in your country. When you create an account we ask for your date of birth to confirm that you meet the minimum age before you can complete onboarding. You must not use De'System if you are barred from doing so by law or if we have previously closed your account for a serious breach.",
        ),
        p(
          "You are responsible for making sure your use of De'System is lawful where you live. We do not verify every member's age or identity. Identity verification is an admin-managed badge and is separate from any paid plan badge; it is not a guarantee that a member is who they claim to be.",
        ),
      ],
    },
    {
      id: "account-security",
      number: 3,
      title: "Your account and security",
      summary:
        "Keep your sign-in details safe, use an email you control and tell us quickly if you think your account has been compromised.",
      blocks: [
        p(
          "You can create an account with an email address and password, a one-time email sign-in link, or Google sign-in. Supabase Auth handles sign-in, and Google shares your name, email address and profile picture when you choose Google sign-in. We never receive your Google password.",
        ),
        p(
          "You must give accurate account information and keep your email address current, because it is where security and billing messages are sent. You are responsible for keeping your password, email account, linked Google account and devices secure, and for activity carried out through your account.",
        ),
        p(
          "Do not share your sign-in credentials, sell or transfer your account, or create an account for someone else. If you believe someone has accessed your account without permission, change your password or sign-in method and contact support@system101.network. De'System lets you switch between saved accounts on a device; if you use that feature on a shared device, sign out of the accounts you do not want to remain available.",
        ),
        p(
          "We may use security measures such as rate limits, session checks, encryption of stored payment authorisation tokens and account recovery controls. No system is perfectly secure, so keep your own backups of important content and do not store secret information in posts or chats.",
        ),
      ],
    },
    {
      id: "networking",
      number: 4,
      title: "Networking and My Network",
      summary:
        "Networking lets you connect with other members. Connections are voluntary and can be removed.",
      blocks: [
        p(
          "De'System includes member profiles, a Network page and a profile preview that shows a member's name, handle, bio, interest, avatar, banner and mutual members. Networking lets you follow or connect with other members, see your Network connections and discover people with shared interests. The exact controls shown depend on the profile and the device you use.",
        ),
        p(
          "Sending a network request, following a member or viewing a public profile does not give you the right to their private information, their account or their consent to be contacted off the platform. Members can block or ignore you, and a block stops direct contact between the blocked members.",
        ),
        p(
          "Do not use Networking to spam, mass-follow, harass, impersonate or scrape member profiles. Do not misrepresent your identity or affiliation, and do not ask people for passwords, payment card details, verification codes or other secret credentials.",
        ),
      ],
    },
    {
      id: "your-content",
      number: 5,
      title: "Your content and the licence to host it",
      summary:
        "You keep ownership of what you post. You give De'System permission to host, store and show it so the service can work.",
      blocks: [
        p(
          "You keep the ownership rights you have in content you create or upload, including posts, replies, images, videos, profile details, messages, attachments, Signals, books, comments, App listings and other material (your \"content\"). These Terms do not transfer ownership of your content to De'System.",
        ),
        p(
          "To run De'System, you grant us a non-exclusive, worldwide, royalty-free licence to host, store, copy, resize, compress, transcode, display, distribute and make available your content to the people and systems that need to see it for the service to work. This includes showing posts and replies to signed-in members, showing passed Signals in the Signals showcase, delivering messages to conversation participants, serving book files through time-limited signed links to buyers and uploaders, displaying App listings and processing content for safety and security.",
        ),
        p(
          "You promise that you own your content or have all the permission and rights needed to upload it and to grant this licence. You must not upload content that infringes someone else's copyright, trademark, privacy or other rights, or content you are not allowed to share under law or an agreement.",
        ),
        p(
          "You can delete content using the controls available in the product, or delete your account in Settings. Deletion removes content from the active service, subject to the account deletion process described in section 20. Some copies may remain for a period in backups, logs, caches or records we must keep for legal, tax, security or payment reasons. We may remove or restrict content that breaks these Terms, is reported to us or is required to be removed by law.",
        ),
      ],
    },
    {
      id: "posting-limits",
      number: 6,
      title: "Posting, video and attachment limits by plan",
      summary:
        "Plans set the length and size limits for posts, videos and attachments. Limits are checked by the platform, not just by your browser.",
      blocks: [
        p(
          "Posts can include text, up to four images and one video. Replies can include text and up to four images. The platform checks post length, media ownership, video duration, file size and plan limits on the server before publishing or sending. The limits below are the current defaults and may be adjusted by the platform; the limits shown on your plan page or in the upload screen at the time you post apply.",
        ),
        sub("Post text"),
        list([
          "Basic and Pro: up to 1,200 characters per post.",
          "Plus: long-form posts up to 20,000 characters. Replies remain limited to 500 characters.",
          "Posting or editing a post above the standard length requires the long-form feature included with Plus.",
        ]),
        sub("Videos"),
        list([
          "Basic: up to 2 minutes and 100 MB per video.",
          "Pro: up to 10 minutes and 500 MB per video.",
          "Plus: up to 60 minutes and 2 GB per video.",
          "Videos must be MP4/M4V files. We check the uploaded file's actual size and read the MP4 duration before accepting the video. Videos that exceed your plan's limit are rejected.",
        ]),
        sub("Chat attachments"),
        list([
          "Basic: up to 10 MB per attachment.",
          "Pro: up to 50 MB per attachment.",
          "Plus: up to 200 MB per attachment.",
          "The storage layer accepts images, GIFs and PDFs within the 200 MB ceiling; the plan limit for your account is checked when a message is sent.",
        ]),
        sub("Other plan limits"),
        list([
          "Rooms: up to 10 live Rooms on Basic, 25 on Pro and 50 on Plus.",
          "Guilds you lead: up to 3 on Basic, 10 on Pro and 25 on Plus.",
          "App listings: 1 on Basic and Pro, up to 5 on Plus.",
          "Editing posts with edit history and scheduling posts are Pro features; Plus includes them as well.",
        ]),
        p(
          "If you downgrade or a paid plan ends, your existing content is not deleted. Existing long videos and long-form posts remain viewable, but new uploads, edits or posts must stay within the limits of your current plan. De'System may reject, compress or remove files that are corrupted, unsafe, above the hard storage ceiling or not permitted by these Terms.",
        ),
      ],
    },
    {
      id: "signals",
      number: 7,
      title: "Signals: suggesting, voting, the 80% pass rule, passed-only showcase, pass rate, Supporting material with Research, Demo and Documents",
      summary:
        "Signals are group proposals. Members vote yes or no; a Signal passes at 80% of cast votes once at least one vote is cast. Paid plans never buy extra voting power, ranking or a pass.",
      blocks: [
        p(
          "A Signal is a proposal for a Guild to consider. A Guild founder or leader can post a Signal to their Guild, and members can suggest a Signal from a Guild chat where that option is available. A Signal has a title, a description of up to 4,000 characters, optional hashtags, optional Supporting material, a voting window chosen when it is posted (24, 48 or 72 hours; older Signals use 48 hours) and a status. Signals are posted into the Guild's conversation and pinned there for voting.",
        ),
        sub("Who may vote"),
        p(
          "Only members of the Guild may vote on that Guild's Signal, and the author cannot vote on their own Signal. Each member gets one vote per Signal and may change it or clear it before voting ends. A member may add a reason when voting no where the Signal form offers one. Votes cast after the voting window ends are rejected by the server.",
        ),
        sub("The 80% pass rule"),
        p(
          "A Signal passes when at least one vote has been cast and at least 80% of the cast votes are yes. The pass rate is calculated from cast yes and no votes only; abstentions, views and comments do not count as votes. The server checks the threshold after each vote, so a Signal can pass before its voting window closes. If the voting window ends without the Signal reaching the threshold, it is rejected and does not enter the Signals showcase. There is no leader tie-break or discretionary override in the current product.",
        ),
        { kind: "visual", visual: "pass-rule" },
        sub("Passed-only showcase and pass rate"),
        p(
          "The Signals showcase displays passed Signals only. A rejected Signal is not shown in the passed feed, although its group record may remain visible to the Guild. The pass rate shown on a Signal is yes votes divided by all cast yes and no votes, rounded to a whole percentage. A Signal with no votes has a 0% pass rate and cannot pass.",
        ),
        sub("Supporting material: Research, Demo and Documents"),
        p(
          "Supporting material helps voters understand a Signal. A Signal can include up to four images and structured list items in its description. Bundle categories are labelled Research, Demo or Documents where the bundle-type feature is available (Pro and Plus). Bundle-size allowances are 25 MB on Basic, 100 MB on Pro and 500 MB on Plus. Supporting material must be relevant, lawful and owned or licensed by you. It does not guarantee a Signal will pass or be ranked higher.",
        ),
        sub("Paid plans never buy votes"),
        p(
          "Paid plans do not give extra votes, extra vote weight, a higher pass rate, priority ranking or a guaranteed pass. Plan features affect limits such as bundle size and bundle-type labels, not the outcome of any Signal. Manipulating votes, using multiple accounts, coordinating off-platform brigading or attempting to bypass Guild membership checks is prohibited.",
        ),
      ],
    },
    {
      id: "guilds",
      number: 8,
      title: "Guilds: creation, membership, admin powers",
      summary:
        "Guilds are member-run. Founders and admins manage membership and settings; members take part in good faith.",
      blocks: [
        p(
          "A Guild is a member-run group organised around one of De'System's interests. Any signed-in member who meets the plan's Guild limit can create a Guild. The creator becomes the founder (leader) and is responsible for the Guild's name, rules and conduct. Creating more Guilds than your plan allows is blocked by the server.",
        ),
        p(
          "To join a Guild, a signed-in member sends a join request with a written reason of at least 50 characters. The founder and admins can approve or decline requests; other members are notified of requests but do not decide them. A declined request may include feedback and a cooldown before the person can ask again. A Guild becomes active after at least two distinct members join, where that rule is enforced by the product. A founder can allow members to add people from the same interest; founders and admins can add members regardless of that setting.",
        ),
        p(
          "The founder can edit the Guild, assign or remove admins, remove members and transfer leadership to another member. Admins can manage join requests, Rooms, Signals and members within the powers the product gives them. A founder cannot leave while they remain leader; they must transfer leadership first. If a founder deletes their account, the platform hands the Guild to the most active remaining member (or deletes the Guild if it has no remaining members) and notifies the Guild.",
        ),
        p(
          "Guild founders and admins must act fairly and consistently with these Terms. They may set Guild rules for their own Guild, but those rules cannot override these Terms or the law. Plus includes private and paid Guild settings. A private Guild limits access to members admitted by its founder and admins. A paid Guild sets a membership price shown before purchase, collected through De'System's payment provider; membership lasts for the period shown at checkout, and expired or cancelled paid membership loses paid Guild access while any content you published remains subject to these Terms. Subscriber-only posts in a paid Guild are visible only to that Guild's active paid members and the post author. Nothing in a Guild's rules creates a right to abuse, harass or discriminate against members.",
        ),
      ],
    },
    {
      id: "rooms",
      number: 9,
      title: "Rooms: DM Rooms, and group Rooms created, deleted or paused only by admins and the group creator",
      summary:
        "Rooms keep conversations organised. Group Rooms are controlled by the Guild founder and admins; DM Rooms belong to the chat.",
      blocks: [
        p(
          "Each direct message (DM) conversation and each Guild group chat has a Main Room and may have additional Rooms. Rooms are organised into sections such as text and voice Rooms and can be used for different topics. The Main Room in a Guild or DM cannot be deleted.",
        ),
        p(
          "In a Guild, only the Guild founder and its admins can create, edit, pause, resume, delete or restore group Rooms and decide room requests. Other Guild members can request a new Room where the request option is available, but a request does not create a Room until a founder or admin approves it. Pausing a Room stops new messages being sent there; existing messages remain visible to members who can see the Room. Deleting a Room marks it deleted and it can be restored where the restore window and controls are available.",
        ),
        p(
          "In a DM, the two participants have access to the conversation's Rooms. A DM Room creator can delete their own Room, and either participant can hide a Room for themselves. DM Rooms cannot be used to contact someone who has blocked you, and private Rooms can be limited to selected Guild members where the privacy control is available.",
        ),
        p(
          "You must not use Rooms to evade a block, harass people, share unlawful or infringing content or bypass Guild moderation. Plan limits apply to live Rooms: up to 10 on Basic, 25 on Pro and 50 on Plus. Pinned and archived Room controls are included with Plus where shown in the product.",
        ),
      ],
    },
    {
      id: "chat-attachments",
      number: 10,
      title: "Chat and attachments: images, GIFs, PDFs, conduct in private and group chats",
      summary:
        "Chat is for direct and Guild conversations. Upload only files you have the right to share and respect the people you are talking to.",
      blocks: [
        p(
          "De'System provides direct messages between members, Guild group chats and voice/video calling where calling is configured. You can send text, images, GIFs and PDFs in DMs and group chats within your plan's attachment limit. GIFs and stickers selected through the GIPHY picker are loaded from GIPHY and are subject to GIPHY's own terms and availability. GIPHY does not report a file size, so GIFs are recorded with a nominal size for storage accounting.",
        ),
        p(
          "Attachments are stored in a private storage bucket and served through short-lived signed URLs or, for GIF URLs from GIPHY, the original GIPHY URL. Chat is not end-to-end encrypted: messages, metadata and attachments are stored on our servers and can be accessed by the service providers that host the database and storage, and by people who have access to those systems for operation and security. Other conversation participants can see, copy or screenshot what you send.",
        ),
        p(
          "You must only send content you own or have permission to share. Do not send malware, phishing links, non-consensual intimate images, content that sexualises minors, death threats, targeted harassment or another person's private information without permission. In group chats, remember that messages go to every member of the conversation. You can delete your own messages; deleting a message hides it for participants, but other people may already have copied or captured it.",
        ),
        p(
          "You can block another member in direct messages, which stops direct messages and calls between you. Blocking does not remove you from a Guild or erase past messages. Report abuse to support@system101.network with the conversation, member handle and any relevant screenshots or message details. We may remove content, restrict features or close accounts that break these Terms.",
        ),
      ],
    },
    {
      id: "shelf",
      number: 11,
      title: "Shelf: books, reading, copyright and takedown requests",
      summary:
        "Shelf is the ebook library. Authors own their books, paid books run through Paystack, and copyright issues can be sent to support.",
      blocks: [
        p(
          "Shelf lets members publish free or paid ebooks, browse the library, save books and leave reviews. Reading is available through De'System; paid books are purchased in US dollars through Paystack. The uploader sets the price of a paid book, subject to a minimum price of $2.99 USD and any processing minimum applied by our payment provider. Free books can be downloaded by signed-in members, and paid books are available to buyers and the uploader.",
        ),
        p(
          "By default, the author keeps 90% of the price of a paid ebook sale and De'System keeps 10% as a platform fee. Those percentages are configuration values that may change for future sales and are not a promise of a fixed rate forever. Sellers can request a payout from their dashboard once their available balance reaches the payout minimum shown in the product (currently $10.00 USD by default). Payouts are made through Paystack after bank account verification. Sellers are responsible for their own taxes and for any tax reporting required where they live.",
        ),
        p(
          "When you upload a book, you confirm that you wrote it or have the right to publish and sell it, and that it does not infringe anyone else's copyright, trademark, privacy or other rights. Do not upload books you obtained without permission, including pirated copies or content generated by copying someone else's work. You keep ownership of your book; you give us the licence described in section 5 so we can store the file and deliver it to readers.",
        ),
        p(
          "If you believe a book on Shelf infringes your copyright or other rights, email support@system101.network with the book link, the work you say is infringed, your contact details, a description of the infringement and a statement that you are the rights holder or authorised to act for them. We will review the request and may remove or restrict the book while we investigate. Uploaders may respond to a takedown request. Repeated infringement can lead to account closure.",
        ),
        p(
          "Paid purchases are non-refundable to the fullest extent permitted by law, except where the law requires a refund or we choose to approve one. Email support@system101.network with your Paystack reference and the book details for any refund request. If a refund is processed through Paystack, the payment is marked refunded and access to the paid file may end.",
        ),
      ],
    },
    {
      id: "apps",
      number: 12,
      title: "Apps: submission, live-under-review, no guaranteed approval or listing, developer responsibility",
      summary:
        "Developers submit their own apps for free and go live under review. We do not guarantee approval or placement.",
      blocks: [
        p(
          "The Apps directory lets members list software they built. A listing can include an icon, screenshots, description, category, tags, platforms, pricing details, links, screenshots and a developer profile. You must own the rights to everything you submit and must confirm that ownership when you submit the listing. Apps that you do not own or are not authorised to list are not allowed.",
        ),
        p(
          "Listing an App is free. When you submit a completed listing, it enters the Apps directory with a live-under-review status and an Under review badge. An admin may later approve the listing, leave it under review or decline or remove it. No payment is required to submit or keep an App listing, and no App listing fee is charged. Basic and Pro plans allow one App listing each; Plus allows up to five App listings. App listing analytics (views, clicks and related aggregate metrics) require Pro, and CSV export requires Plus. Analytics are aggregate and may be affected by deduplication, bot filtering and collection limits.",
        ),
        p(
          "Because App listings are free, no listing fee is charged and no refund arises for a listing. If a listing is removed for breaking these Terms, we may remove it without notice. Paid promotion of an App is separate from submitting a listing and is covered in section 15.",
        ),
        p(
          "You are responsible for your App, its code, content, privacy practices, security, licences, updates, support, pricing and any claims made about it. De'System does not test, host, distribute, endorse or support third-party Apps, and does not guarantee that an App is safe, accurate, lawful or compatible with any device. If you discover a problem with an App, report it to support@system101.network and to the developer where appropriate.",
        ),
      ],
    },
    {
      id: "subscriptions",
      number: 13,
      title: "Subscriptions: Basic, Pro and Plus, video lengths per plan, billing, renewal, cancellation keeping access to period end, failed payments, refunds as implemented, downgrade keeping existing content",
      summary:
        "Basic is free. Pro and Plus add higher limits and features, billed through Paystack. Cancelling keeps access until the end of the paid period; downgrades and expiry do not delete your content.",
      blocks: [
        p(
          "De'System offers three plans: Basic (free), Pro ($149 per month or $1,490 per year by default) and Plus ($349 per month or $3,490 per year by default). Annual prices are set to ten times the monthly price. Prices, plan features and limits are configurable by platform administrators and may change for future billing periods. The price shown at checkout at the time you subscribe is the price that applies to that purchase.",
        ),
        sub("What each plan includes"),
        list([
          "Basic: posting, replies and reactions, Networking, images, GIFs and PDFs, DMs and group chat, Guilds, Rooms, Signals, Shelf reading and saving, one App listing, local AI, and video up to 2 minutes / 100 MB. Basic may see ads in the Home feed and sponsored App placements.",
          "Pro: longer videos (up to 10 minutes / 500 MB), ad-free browsing, post editing with edit history, scheduled posts, advanced search, chat organisation, larger attachments (50 MB), more Rooms (25) and Guilds (10), larger Signal bundles (100 MB and Research/Demo/Documents labels), post and Signal analytics, Shelf collections, one App listing with App listing analytics, bookmark folders, profile themes and banner customisation, higher media quality.",
          "Plus: very long videos (up to 60 minutes / 2 GB), largest chat attachments (200 MB), up to 5 App listings, advanced analytics with export, private and paid Guilds, subscriber-only posts in paid Guilds visible only to active paid members, highest limits (Rooms 50, Guilds 25), pinned/archived Room controls, long-form posts (20,000 characters), a premium profile badge, early access and priority support where available.",
        ]),
        p(
          "Plan limits are enforced on the server. We never activate a paid plan from browser state alone: activation happens only after we verify a Paystack payment through our server-side callback or signed webhook. Card details are processed by Paystack and never stored on our servers. If you save a card, we store the reusable Paystack authorisation token encrypted with AES-256-GCM and masked display details (brand, last four digits and expiry). Adding a card may run a small Paystack verification charge shown at checkout.",
        ),
        sub("Billing, renewal and cancellation"),
        p(
          "Paid plans renew automatically at the end of each billing period through Paystack recurring billing when recurring billing is enabled. Checkout is not available while recurring billing is disabled; the plan page shows a clear not-configured state and no payment is taken. When a renewal payment fails, the subscription enters a past-due state with a grace period (currently 3 days by default, configurable by administrators) during which paid access can continue while payment is retried or you update your payment method. If payment is not recovered before the grace period ends, the plan falls back to Basic.",
        ),
        p(
          "You can cancel a paid subscription from the subscription page. Cancellation stops future renewal, keeps your paid access and features active until the end of the current paid period and schedules a move to Basic at period end. You can resume before the period ends. You can also schedule a downgrade to a lower paid plan at period end. An upgrade to a higher plan takes effect after payment is verified and starts a new billing period; we do not apply hidden proration charges. Downgrades and expiry never delete your posts, videos, Guilds, Rooms, saved books, followers or other existing content. Existing long videos stay playable; new uploads and posts must fit your current plan.",
        ),
        sub("Invoices, receipts and refunds"),
        p(
          "The subscription page shows your current plan, renewal or end date, saved payment method, billing history and receipts. Payment records are also kept in your payment history for accounting and support. Subscription payments are non-refundable to the fullest extent permitted by law, except where the law requires a refund or we choose to approve one. If Paystack processes a refund, our webhook marks the payment refunded, voids the related invoice, expires the subscription and updates access. Nothing in these Terms removes a statutory right you have. Contact support@system101.network with your Paystack reference for billing questions.",
        ),
      ],
    },
    {
      id: "local-ai",
      number: 14,
      title: "Local AI: what it does, limits, user responsibility for output",
      summary:
        "Local AI is included on every plan and runs on your device. There are no cloud AI quotas or AI tiers, and you are responsible for reviewing any AI output you use.",
      blocks: [
        p(
          "Local AI is included on Basic, Pro and Plus. It runs on your device, in your browser or in your local environment rather than on a De'System cloud model. There are no cloud AI quotas, AI subscription tiers or pay-per-query AI charges, and De'System does not send your prompts, posts, messages, books or files to a third-party AI provider as part of local AI.",
        ),
        p(
          "Because local AI operates on your device, what it can do, which local data it reads and where its output goes depend on the device, browser and settings you use. De'System does not control or verify the output of local AI and is not responsible for third-party local AI tools you choose to install.",
        ),
        p(
          "You are responsible for reviewing AI output before you rely on it or publish it. Check facts, quotations, code, licences and images, and do not use AI output to impersonate someone, infringe copyright or privacy rights, produce unlawful content or make decisions that require professional advice. AI output can be wrong or incomplete, and we do not guarantee any particular result.",
        ),
      ],
    },
    {
      id: "ads",
      number: 15,
      title: "Ads: Basic plan, feed only, never in private chats",
      summary:
        "Basic members may see ads: promoted video in the Home feed and promoted Apps in the Apps directory. Pro and Plus are ad-free, and ads never appear in private or group chats.",
      blocks: [
        p(
          "Ads are the only paid promotion on De'System. Basic plan members may see two kinds of advertising: promoted video placements in the Home feed, and promoted Apps shown in the Apps directory as clearly labelled sponsored cards. Advertisers can buy campaigns through Paystack in KES for monthly or yearly periods; the price shown at checkout applies. Placement weight and rotation affect which eligible campaign may be shown, but we do not guarantee any number of impressions, clicks, installs or conversions.",
        ),
        p(
          "Pro and Plus plans are ad-free: active Home feed video promotions and sponsored App placements are hidden for members with the ad-free entitlement. Advertisements are never inserted into private chats, direct messages, group chats or Rooms, and we do not sell targeted advertising based on the content of your messages.",
        ),
        p(
          "Advertisers must provide accurate, lawful information and must not submit misleading, harmful, infringing or prohibited content. We may reject, pause or remove a campaign, or decline to show an ad, at our discretion. Advertisers are responsible for their video, landing pages, products and compliance with applicable advertising and consumer laws. Campaign impressions, clicks and statuses are tracked for the advertiser's dashboard and may be deduplicated or filtered.",
        ),
      ],
    },
    {
      id: "prohibited-conduct",
      number: 16,
      title: "Prohibited conduct",
      summary:
        "Do not break the law, harm people, cheat votes, abuse the platform or infringe other people's work.",
      blocks: [
        p(
          "You must not use De'System to do any of the following, or to help someone else do them:",
        ),
        list([
          "Break any law or regulation that applies to you, or encourage or help another person to do so.",
          "Harass, threaten, stalk, bully, dox or intimidate another person, or publish someone's private information without permission.",
          "Promote violence, terrorism, child sexual abuse material, non-consensual sexual content, hate speech or discrimination against protected groups.",
          "Impersonate another person, brand or organisation, or claim a false identity, affiliation or verification status.",
          "Send spam, mass unsolicited messages, fraudulent offers, phishing links, malware or deceptive App links.",
          "Manipulate Signals, votes, Guild membership, join requests, followers, likes, views or analytics, including by using multiple accounts, automated tools, coordinated brigading or exploiting bugs.",
          "Scrape, crawl, overload, disrupt, reverse-engineer or bypass the security, rate limits, plan limits or access controls of De'System or its providers.",
          "Upload or share content you do not have the right to share, including pirated books, infringing software, stolen images or another person's confidential information.",
          "Use De'System to collect payments for unlawful goods or services, or to evade fees, refunds, tax or payment-provider rules.",
          "Abuse a Guild's admin powers, use a Room to evade a block or suspension, or interfere with another member's lawful use of the service.",
        ]),
        p(
          "We may investigate suspected prohibited conduct and act under section 17. Attempting to commit a prohibited act through another person or account is also a breach of these Terms.",
        ),
      ],
    },
    {
      id: "moderation",
      number: 17,
      title: "Moderation, reporting, suspension and appeals as implemented",
      summary:
        "Report abuse by email to support. Guild founders and admins moderate their own Guilds, and platform admins can act on content, Apps and accounts.",
      blocks: [
        p(
          "The product includes several moderation and reporting tools. On a Signal menu, Report opens your email app with a report addressed to support@system101.network. On mobile Home posts, the report control lets you pick a reason and shows an acknowledgement; on some profile views a report control shows an acknowledgement. Those in-app post and profile acknowledgements do not currently create a stored review ticket, so if you need a report to be reviewed, email support@system101.network with the link, handle and details.",
        ),
        p(
          "Guild founders and admins moderate their own Guilds: they decide join requests, can remove members, manage and pause Rooms, delete group content through the controls available to them and set Guild rules. A Guild admin's powers are limited to that Guild. Members can delete their own messages; messages cannot be removed by other members. You can block a member in direct messages to stop direct messages and calls between you.",
        ),
        p(
          "Platform administrators can review App listings, verify or remove identity verification, manage payouts, remove content that breaks these Terms, and restrict or close accounts. We may remove content, restrict a feature, pause a listing or suspend or close an account when we reasonably believe these Terms or the law have been broken, when an account is used for fraud or abuse, when a payment is reversed or disputed, or when needed to protect members, the service or third parties. We do not operate an automated appeal form or guarantee a response time. To appeal a moderation decision, email support@system101.network with your account email, the content or decision concerned and any context you want us to consider. We will review appeals in good faith and may keep records needed for safety, fraud prevention or legal reasons.",
        ),
      ],
    },
    {
      id: "ip-copyright",
      number: 18,
      title: "Intellectual property and copyright complaints",
      summary:
        "De'System owns the platform, you own your content, and rights holders can send copyright complaints to support.",
      blocks: [
        p(
          "De'System, its name, logos, octagon marks, interface, software, website design and original platform content are owned by De'System or its licensors and are protected by applicable intellectual property laws. These Terms do not give you permission to use De'System's name, logo or branding except as allowed by law or with our written permission.",
        ),
        p(
          "Member content remains the property of the member who created or uploaded it, and each member is responsible for having the rights needed to post it. Public profile pages, posts, passed Signals, Shelf books and App listings may be shared or embedded by other people through links or features provided by the service; that does not transfer ownership of the content.",
        ),
        p(
          "Copyright takedown notices are required for any copyright complaint and must be sent to support@system101.network. A valid notice must include: your name, contact details and relationship to the rights holder; identification of the work you say is infringed; the link or location of the alleged infringing content; a description of why it infringes; a statement that you believe in good faith that the use is not authorised; and a statement that the information in your notice is accurate. We may remove or restrict the content while we review the notice and may let the uploader respond. If you believe your content was removed by mistake, you can email the same address with an explanation and supporting information. Repeated infringement may lead to suspension or account closure.",
        ),
      ],
    },
    {
      id: "third-party",
      number: 19,
      title: "Third-party apps, books and links",
      summary:
        "Apps, books and links from other people are not ours. Check third-party terms and use them at your own risk.",
      blocks: [
        p(
          "De'System hosts a directory of Apps submitted by members, a Shelf of member-published books and links to external websites, repositories, documentation, downloads and videos. Those items are created or controlled by their authors or third parties, not by De'System. A listing, link, badge or mention does not mean we endorse, verify, support or warrant the item.",
        ),
        p(
          "Courses may embed videos hosted by YouTube or Vimeo, and loading a course or notes page contacts those providers. GIPHY supplies GIFs and stickers. Google provides optional sign-in. Supabase provides authentication, database and file storage. Paystack processes payments. LiveKit provides calling where configured. Those providers operate under their own terms and privacy policies, and your use of them may involve their separate rules.",
        ),
        p(
          "If you download or use a third-party App, book, file or website, you do so at your own risk. Check that it is lawful, safe and compatible with your device and that you have any licence or subscription needed. We are not responsible for third-party content, services, availability, security, pricing or claims, and we do not provide support for third-party products.",
        ),
      ],
    },
    {
      id: "termination",
      number: 20,
      title: "Suspension and termination",
      summary:
        "You can stop using De'System or delete your account in Settings. We may suspend or close accounts that break the Terms or put people at risk.",
      blocks: [
        p(
          "You can stop using De'System at any time. You can delete your account from Settings. When you use the account deletion control, the service immediately hands any Guilds you lead to the most active remaining member (or deletes a Guild with no remaining members and notifies the Guild), deletes Apps, ebooks and courses you uploaded, removes your owned storage files including avatars, post-media, App assets, book covers and files, course files and your chat attachments, and deletes your authentication account and profile. The process starts when you confirm deletion and cannot be undone. Some information may be retained in backups, logs, audit records, payment and tax records, or where the law or fraud prevention requires it, and content copied or shared by other people may remain with them.",
        ),
        p(
          "We may suspend, restrict or close your account, remove content or pause an App listing if we reasonably believe you have broken these Terms, if we are required to do so by law, if your account is used for fraud, abuse or security threats, or if continuing to provide the service would harm members or the platform. Where reasonable, we will tell you the reason and how to contact us about it. Suspension does not cancel any payment obligation already due or any statutory right you have.",
        ),
        p(
          "If a paid subscription is active when your account is closed for a breach, we may end the subscription and, where required by law, refund the unused portion. If you close your account normally, any active subscription should be cancelled first; cancelling stops future renewals but does not by itself refund past charges.",
        ),
      ],
    },
    {
      id: "disclaimers",
      number: 21,
      title: "Disclaimers and limitation of liability",
      summary:
        "The service is provided as it is. To the extent the law allows, our liability is limited to what you paid us in the previous twelve months.",
      blocks: [
        p(
          "De'System is provided on an \"as is\" and \"as available\" basis. To the fullest extent permitted by law, we disclaim all warranties, express or implied, including warranties of merchantability, fitness for a particular purpose, non-infringement, accuracy, availability and uninterrupted or error-free operation. We do not guarantee that content on De'System is accurate, complete, lawful in your jurisdiction, secure or suitable for your needs, or that any Signal, App, book, message or local AI output will meet your expectations.",
        ),
        p(
          "Nothing on De'System is legal, medical, financial, tax or other professional advice. You are responsible for your own decisions and for checking information before relying on it. We are not responsible for the conduct of members, Guild founders or admins, App developers, book authors, advertisers or other third parties, whether on or off the platform.",
        ),
        p(
          "To the extent permitted by law, our total liability to you for all claims arising out of or relating to De'System or these Terms is limited to the greater of the amount you paid us in the twelve months before the event giving rise to the claim, or the minimum amount required by applicable law. We are not liable for indirect, incidental, special, consequential or punitive damages, or for lost profits, revenue, data, goodwill or opportunities, even if we were warned such damages were possible. Nothing in these Terms limits liability that cannot be limited or excluded by law, including liability for fraud, wilful misconduct or death or personal injury caused by negligence where the law prohibits exclusion.",
        ),
      ],
    },
    {
      id: "changes",
      number: 22,
      title: "Changes to these Terms and how users are notified",
      summary:
        "We may update these Terms. The page shows the version and last-updated date, and continuing to use De'System after a change means you accept it.",
      blocks: [
        p(
          "We may change these Terms as the product, the law or our practices change. When we make a change, we will update this page, increment the version number where appropriate and revise the last-updated date. For material changes, we may also provide notice in the app or by email where practical. The version history table at the end of this page records previous versions and their dates.",
        ),
        p(
          "Changes apply when posted unless we state a later date. If you continue to use De'System after a change takes effect, you accept the updated Terms. If you do not agree to an update, stop using the service and delete your account. Changes do not retroactively affect rights that have already accrued or reduce rights that cannot be reduced by law.",
        ),
      ],
    },
    {
      id: "contact",
      number: 23,
      title: "Contact",
      summary:
        "Questions, reports, appeals, copyright notices and billing requests go to support@system101.network.",
      blocks: [
        p(
          "If you have a question about these Terms, a report about a member, Signal, post, Room, Guild, book or App, a copyright notice, a billing or refund request, or an appeal about a moderation decision, email support@system101.network. Include your account email, relevant links or references and enough detail for us to investigate.",
        ),
        p(
          "For billing or refund requests, include the Paystack reference shown in your payment history or receipt. For security reports, do not include passwords or full card numbers; we will never ask you to send those by email.",
        ),
      ],
    },
  ] satisfies LegalSection[],
  versionHistory: [
    {
      version: "1.0",
      date: "29 December 2026",
      summary:
        "Full structured Terms replacing the previous short page: added definitions, plan limits, the 80% Signal pass rule, Guilds, Rooms, chat and attachments, Shelf, Apps, subscriptions, local AI, ads, reporting and account deletion details.",
    },
    {
      version: "Legacy",
      date: "17 November 2026",
      summary:
        "Previous concise Terms page. Superseded by version 1.0.",
    },
  ] satisfies LegalVersion[],
} as const;


export const termsHeroSummary =
  "Signals pass by community vote at 80 percent. Paid plans never buy vote weight or a pass. Your content stays yours.";

export const termsStackFloors = [
  { number: 1, title: "Account", description: "profile, settings, identity, eligibility", sectionId: "account-security" },
  { number: 2, title: "Content", description: "you retain ownership of what you create", sectionId: "your-content" },
  { number: 3, title: "Signals", description: "votes, passes, community decisions", sectionId: "signals" },
  { number: 4, title: "Guilds", description: "rooms, roles and moderation", sectionId: "guilds" },
  { number: 5, title: "Subscriptions", description: "plans, billing and access", sectionId: "subscriptions" },
] as const;

export const termsPlanCards = [
  { id: "account", plan: "PLAN A", title: "Account", description: "Identity, access, and responsible use of your account.", sectionId: "account-security" },
  { id: "content", plan: "PLAN B", title: "Content", description: "Your work, your rights, and what you allow us to process.", sectionId: "your-content" },
  { id: "signals", plan: "PLAN C", title: "Signals", description: "Votes at 80% to pass, no pay-to-win weight or pass.", sectionId: "signals" },
  { id: "subscriptions", plan: "PLAN D", title: "Subscriptions", description: "Plans, billing, renewals, and fair access.", sectionId: "subscriptions" },
] as const;

export const termsOverviewCards = [
  {
    number: "01",
    title: "Agreement",
    description: "By using De'System you agree to these Terms and our Privacy Policy. If you do not agree, you cannot use the network. Changes apply when you continue after an update.",
    sectionId: "agreement",
  },
  {
    number: "02",
    title: "Your account",
    description: "You are responsible for your account, credentials, and activity. Keep your information accurate, secure your device, and do not share, sell, or transfer access without permission. You must be eligible to use the service.",
    sectionId: "account-security",
  },
  {
    number: "03",
    title: "Signals and the 80 percent rule",
    description: "Signals are community proposals. A Signal passes only at 80 percent or higher approval from eligible voters. Paid plans, Guild rank, or holdings never increase vote weight, buy a pass, or override a vote.",
    sectionId: "signals",
  },
  {
    number: "04",
    title: "Guilds and Rooms",
    description: "Guilds and Rooms are community spaces. Guild owners set rules, moderate content, and manage membership within these Terms and applicable law. You remain responsible for your conduct and content in any space you join or run.",
    sectionId: "guilds",
  },
  {
    number: "05",
    title: "Subscriptions",
    description: "Paid plans provide features and capacity, not governance power. Prices, renewals, and cancellation are shown before purchase. Cancel anytime from Settings; access continues until the end of the current period.",
    sectionId: "subscriptions",
  },
  {
    number: "06",
    title: "Local AI",
    description: "Local AI runs on your device. Your prompts and data are processed locally where possible and are not used to train shared models unless you explicitly opt in. You are responsible for reviewing AI output.",
    sectionId: "local-ai",
  },
] as const;

export const termsToc = [
  { id: "definitions", title: "Definitions" },
  ...termsDocument.sections.map((section) => ({
    id: section.id,
    title: section.title,
    number: section.number,
  })),
  { id: "version-history", title: "Version history" },
];
