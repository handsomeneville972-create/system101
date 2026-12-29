import { INTERESTS } from "@/lib/domain";
import { SITE } from "@/lib/site";


/**
 * `/llms.txt` — a short, machine-readable map of the public site for AI agents
 * and research tools. Every statement below comes from the product itself,
 * `README.md` and `docs/features/`. Keep it factual.
 */
export function GET() {
  const interests = INTERESTS.map((interest) => `- ${interest.label}: ${SITE.url}/findem/${interest.slug}`).join("\n");

  const body = `# ${SITE.name}

> ${SITE.shortDescription} Rooms are member-run, founders and admins review join requests, in-room proposals settle at 80% of cast votes inside 48 hours, and members can publish ebooks, courses and apps.

${SITE.name} (also written DeSystem) is a members' network for builders. It is not a public feed and it does not show follower counts. The site began in ${SITE.founded}. Official website: ${SITE.url}

## What the platform does

- Organises members into small rooms (groups) inside twelve interest areas.
- Lets the founder and admins review who joins. An applicant writes a reason; members still see the request in Inbox, but only the founder and admins can approve or decline. A denied applicant can ask again after 7 days. A founder can let members add people from the same interest.
- Lets a room settle proposals ("signals") with the 80% / 48 hour voting rule. A no vote can carry a reason, which stays with the result. The group leader breaks an exact tie.
- Publishes a member library of ebooks (free and paid), free courses that play from YouTube or Vimeo with optional PDF notes, a public feed of settled room signals, and a directory of member-built apps.
- Gives each member a public profile at /@username showing the work they have published.
- Handles payments for paid ebooks, subscriptions and ads through Paystack. Authors keep 90% of an ebook sale; the platform keeps 10%. Paid ebooks are priced in USD with a $2.99 minimum. App listings are free: Basic and Pro include 1 listing and Plus includes up to 5. Accounts are free with optional paid plans: Basic $0, Pro $4.60/month or $45.84/year, Plus $10.76/month or $107.40/year.

## Who it is for

People who are building something, in any field: founders, traders, developers, creators, designers, musicians, fitness and health practitioners, readers and students, gamers, marketers, people working on personal growth, and people building in faith and purpose. Membership is decided by the room a person applies to, not by the platform.

## Terminology

- Room: a small, member-run group inside one interest. Rooms are also called groups.
- Interest: one of the twelve top-level areas listed below.
- Join request: an application to enter a room, with a written reason, reviewed by the founder and admins.
- Signal: a proposal a room leader posts for the members to vote on.
- Guilds: the interest and room discovery area. Find your people, build together.
- Signals: the public feed of ideas that passed their room vote. Ideas that deserve to travel further.
- Shelf: the member ebook library. Knowledge worth keeping.
- De-Course: the member course catalogue.
- Apps: the directory of member-built software.
- Vote rule: 80% yes among the votes actually cast, measured after the 48 hour window, or earlier when every member has voted. Leader tie-break on an exact tie.
- Signed link: a time-limited download link used for private files.

## Public areas of the site

- ${SITE.url}/ : sign-in and account creation.
- ${SITE.url}/about : who runs the network and what it believes.
- ${SITE.url}/faq : answers about verification, voting, cancellation, ads and Basic.
- ${SITE.url}/how-it-works : the room, voting and publishing rules in full.
- ${SITE.url}/findem : Guilds — the twelve interests and the rooms inside them.
- ${SITE.url}/ebooku : Shelf — the member ebook library.
- ${SITE.url}/decourse : the member course catalogue.
- ${SITE.url}/apps : the directory of member-built apps.
- ${SITE.url}/suggy : Signals — ideas that rooms have passed.
- ${SITE.url}/contact : support contact.
- ${SITE.url}/privacy and ${SITE.url}/legal/terms : policies.

## Interest pages

${interests}

## Public documentation

- README and setup: https://github.com/handsomeneville972-create/system101
- Feature briefs: https://github.com/handsomeneville972-create/system101/tree/main/docs/features
- Database schema: https://github.com/handsomeneville972-create/system101/blob/main/supabase/schema.sql

## Not public

Rooms, messages, Inbox, onboarding, settings, dashboards, admin, upload pages and app publishing need an account. These areas hold member data and are excluded from search indexing. No user data is published here.

## Technical note

The site is a Next.js web application. Files that are not free are served through time-limited signed links. App analytics are first-party, aggregate and cookie-free. There are no advertising trackers.

Contact: ${SITE.email}
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
