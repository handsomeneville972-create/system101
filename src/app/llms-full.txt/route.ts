import { INTERESTS } from "@/lib/domain";
import { SITE } from "@/lib/site";


/**
 * `/llms-full.txt` — the longer version of `/llms.txt`. Facts come from the
 * product code, README and `docs/features/`. No invented features.
 */
export function GET() {
  const interests = INTERESTS.map(
    (interest) => `- ${interest.label} (/findem/${interest.slug}) — ${interest.blurb}`,
  ).join("\n");

  const body = `# ${SITE.name} — full description

Official name: ${SITE.name}
Other spellings: ${SITE.alternateNames.join(", ")}
Website: ${SITE.url}
Tagline: ${SITE.tagline}
Founded: ${SITE.founded}
Support: ${SITE.email}

## Identity

${SITE.name} is a members' network for builders. Its domain is ${SITE.domain}. The product is a small set of member-run rooms, organised by interest, with a member ebook library, a free course catalogue and a directory of member-built apps beside them. It is a web application; the public marketing pages are indexable and the product areas need an account.

## Purpose

Give people who are building something a small, accountable group to build with, and a way to finish work and show it. The platform provides the structure (rooms, votes, publishing, payments) and stays out of the way. It deliberately avoids a public follower feed and does not measure members by audience size.

## Who it serves

Builders and learners across twelve interests:

${interests}

A person creates one account, picks an interest, and either asks to join an existing room or creates one. Membership is decided by the room, not by the platform.

## Core functionality

### Accounts and sign-in
Email and password, a one-time email sign-in link, or Google sign-in. New accounts finish a short onboarding step, then land on the home area. Password recovery is available from the sign-in card.

### Guilds — rooms
Find your people, build together. A public list of the twelve interests and the rooms inside each one. A signed-in member opens a room and sends a join request with a written reason of at least 50 characters. The founder and admins review requests; members receive the request in Inbox without approval controls. A denial includes feedback and a 7 day cooldown before the person can ask again. A founder can let members add people from the same interest. A new room becomes active only after two distinct members have joined. A room has a founder who can edit the room, assign admins, remove a member and transfer leadership. If a founder deletes their account, the most active remaining member becomes leader and the group is notified; that member can pass leadership on but cannot opt out. Members can leave.

### Signals — ideas
Ideas that deserve to travel further. A room leader posts a signal (title, description, hashtags). Members vote over 48 hours; a signal passes at 80% of cast votes. A down vote needs a reason. Passed signals appear in the public feed with the room name and a join call to action. The public feed accepts global up and down votes from signed-in members.

### Shelf — ebooks
Knowledge worth keeping. Members upload ebooks. Free books download at once. Paid books are priced in US dollars with a $2.99 minimum, the author sets the price, and the platform keeps 10% of each sale. Purchases run through Paystack; the payment webhook is verified by signature and duplicates are ignored. Private files are served through time-limited signed links. Readers can leave one review per book, and a purchase-verified badge marks buyers.

### De-Course — courses
Members publish free courses by pasting a YouTube or Vimeo link, including unlisted links, and may attach one PDF of notes (up to 20MB). The server re-validates the provider and video id, and rebuilds the embed URL itself. The notes file sits in a private bucket and is served through a 5 minute signed link. Courses are free to watch; uploading needs an account. A paid course tier is not built.

### Apps — directory
Members list software they built: icon, screenshots, description, category, platforms, pricing, links and a developer bio. Listing an app is free; submissions go live under review. Basic and Pro include 1 listing and Plus includes up to 5. Each public listing page records views and outbound clicks; owners see aggregate counts, click-through rate and a CSV export in their dashboard. Duplicate events inside 5 minutes, owner clicks and bots are excluded. Analytics are first-party and cookie-free.

### Profiles and Inbox
Each member has a public profile at /@username showing the work they published. Old /u/<id> links redirect to the current handle; a changed username keeps its old handle working as a redirect. An in-app Inbox records join requests and their outcomes, new members, signals opening and settling, leadership changes, purchases, reviews and published apps. Inbox items are private to the recipient. There is no product email, no push and no digest at present.

### Payments and payouts
Paystack handles cards for paid ebooks, subscriptions, ads and payouts. Paid ebooks are in USD with a $2.00 processing minimum and a $2.99 price floor. Authors keep 90%. Sellers request a payout from their dashboard once the balance clears the payout minimum (10.00 USD). The platform split is a configuration value, not a promise.

## Important terminology

- Room / group: a small member-run group inside one interest.
- Interest: one of the twelve areas above.
- Join request: an application to enter a room, with a written reason, decided by member vote.
- Signal: a proposal posted by a room leader and voted on by the room.
- Signals: the public feed of settled ideas.
- Guilds: room and interest discovery.
- Shelf: the ebook library.
- De-Course: the course catalogue.
- Signed link: a time-limited URL for a private file.
- 80% rule: a proposal passes with 80% yes among votes cast, checked after 48 hours, or early when all members have voted.

## Public pages

- / — sign-in and account creation, with a link to create an account.
- /about — the network, its principles and how it is run.
- /how-it-works — the exact steps and rules.
- /findem and /findem/<interest> — Guilds: interests and rooms.
- /ebooku, /decourse, /apps, /suggy — Shelf, De-Course, Apps and Signals catalogues and feeds.
- /@username — a member's public profile, for example /@ada_lovelace. Old /u/<id> links redirect here.
- /contact, /privacy, /legal/terms — support and policies.

## Private areas

Signed-in only and excluded from indexing: home, messages, Inbox, onboarding, settings, payouts, dashboards, admin review, upload and publish pages, and authentication callbacks. Authentication routes are noindex. Member data is never published on the public pages beyond what a member chooses to list or share.

## Documentation

- Repository: https://github.com/handsomeneville972-create/system101
- Setup and deploy: https://github.com/handsomeneville972-create/system101/blob/main/docs/setup/deploy.md
- Feature briefs: https://github.com/handsomeneville972-create/system101/tree/main/docs/features
- Database schema: https://github.com/handsomeneville972-create/system101/blob/main/supabase/schema.sql

## Limits

Accounts are free to create, but admission to a room is a decision of that room. Optional paid plans are Basic ($0), Pro ($4.60/month or $45.84/year) and Plus ($10.76/month or $107.40/year); paid plans change limits and tools, not votes. There is no public algorithmic feed or third-party tracking. Basic may see labelled ads in the Home feed and Apps directory; Pro and Plus are ad-free, and ads never appear in chats. Some features are intentionally not built yet: paid courses, product email and push notifications, and search across the catalogues.
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
