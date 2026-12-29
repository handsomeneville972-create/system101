# De\`System

Find your people. Build. Grow. De\`System is a members' network of small,
member-run rooms for builders, with a member home feed, realtime messages,
Signals (passed ideas that deserve to travel further), an app directory,
Shelf (knowledge worth keeping) and free courses. A project of C. Levi Company.

- Production: https://system101.network
- Setup & deployment: [docs/setup/deploy.md](docs/setup/deploy.md)
- Feature briefs: [docs/features](docs/features)
- Media delivery: [docs/features/media-delivery.md](docs/features/media-delivery.md)
- Database schema: [supabase/schema.sql](supabase/schema.sql)
- Android release notes: [docs/android-release.md](docs/android-release.md)

## Architecture

- **Framework:** Next.js 16 App Router (Cache Components), React 19, TypeScript strict.
- **Styling:** Tailwind CSS v4 + design tokens in `src/app/globals.css`
  ("De'System Home design layer": `--bg`, `--surface*`, `--line*`, `--silver`,
  `--muted`, `--green`, octagon `.oct`/`.rail-tile`/`.oct-frame`, cards, hover
  motion, composer and pill inputs).
- **Backend:** Supabase Postgres with row-level security, Supabase Auth (email
  password, Google OAuth, recovery), Supabase Realtime, and Supabase Storage
  (public image buckets `avatars`, `post-media`, `app-icons`,
  `app-screenshots`, `ebook-covers`; private `chat`, `ebook-files`,
  `course-files`). Server Actions under `src/lib/actions/*` are the API layer;
  every action authenticates, validates input, applies ownership/membership
  checks and uses the RLS-scoped server client (or service role only after an
  explicit check). There is **no** file-based records API or local JSON database.
- **Data layer:** `src/lib/data/*` reads through request-scoped Supabase
  clients; public feeds use Next `"use cache"` (`src/lib/cache.ts`). Public
  image URLs resolve through `src/lib/media-url.ts` to the Cloudflare Worker at
  `media.system101.network`; private/legacy paths fall back to server-signed
  Supabase URLs in `src/lib/media-signing.ts`. The Worker source/config and
  deployment/rollback guide live in `workers/media/` and
  `docs/features/media-delivery.md`.
- **Package manager / scripts:** npm. See `package.json` scripts below.

## Modules

| Area | Route | Data / actions |
| --- | --- | --- |
| Auth / landing | `/`, `/auth/sign-in`, `/auth/sign-up`, `/auth/reset-password` | Supabase Auth (`src/components/auth`); server-managed saved accounts (`ds_accounts` httpOnly AES cookie, max 5) power the sidebar Account menu: Switch account / Sign out when another saved account exists, otherwise Sign out / Add account |
| Home | `/home` | Real-data Home feed (`src/sections/home/*`, route `src/app/(main)/home/page.tsx`): viewer identity, live `home_posts` with 1-4 photo uploads (shared `MediaUploader` -> `post-media`), like/reply/save/delete/load-more, one-image carousel, blue auto-linked URLs; no composer card in the feed ? Create Post opens from the sidebar Upload button as a modal, and Create Signal goes to `/suggy` |
| Network | `/network` | `connections`, profiles; optimistic `NetworkButton`, direct-message `MessageButton` |
| Messages | `/messages`, `/messages/dm/[username]` | Real direct-message inbox only — group chats never appear here (`inboxThreads` filters `kind=direct`); real `conversations`, `messages`, `conversation_reads`, signed viewer/peer avatars, GIF picker, unread clearing on visit; desktop inserts the shared **Rooms** panel between the conversation list and chat (`MessagesClient`, `DirectChat`) with Discord-style text/voice rooms, per-room unread/read state, hidden rooms, private group rooms, requests, pause/resume/delete/restore and live voice presence; deep links use `?dm=<username>&room=<id>`; mobile keeps the existing chat UI with the panel hidden; `/messages/[slug]` legacy group-chat URLs redirect to `/groups?group=<slug>`; chat headers expose real voice/video call buttons, overlays and call-history timeline cards |
| Group Chat | `/groups`, `/groups/[slug]` | `/groups` is the reference split workspace: 340px real group list with search/Create group, the shared 268px **Rooms** panel (collapses to a 64px emoji rail automatically under 1400px), and the selected group's realtime `GroupChat`; list previews show the latest room emoji/name plus total unread; deep links use `?group=<slug>&room=<id>`; mobile hides the list while chatting and shows a back link; `/groups/[slug]` remains the group info page; group headers expose voice/video calls, join banner, invitations, moderation, screen sharing and call history |
| Calling | global (`CallProvider`) + `/api/calls/token`, `/api/calls/webhook` | LiveKit Cloud managed WebRTC (no self-hosted server/VPS/Docker/Redis/Caddy): Supabase Auth + conversation membership checks, `calls`, `call_participants`, `call_webhook_events`, `call` timeline kind; server-signed short-lived room tokens (LiveKit API secret stays server-side via `LIVEKIT_URL`/`LIVEKIT_API_KEY`/`LIVEKIT_API_SECRET`), signed idempotent webhooks, audio-first join, simulcast/dynacast/adaptive stream, selective video subscriptions, active speaker, PiP, screen share, quality/permission/reconnecting states, group continuation after initiator leaves. Guide and LiveKit Cloud deployment checklist in `docs/features/group-calling.md` |
| Bookmarks | `/bookmarks` | Saved apps (`app_saves`), Signals (`suggy_saves`), Home posts (`home_post_saves`) and Shelf books (`ebook_saves`) with All/Apps/Signals/Posts/Books tabs; real bookmark buttons on app cards, Signals, Home/Profile posts and Shelf detail |
| Signals | `/suggy` | Ideas that deserve to travel further: published signals (`suggies`, `suggy_votes`, `suggy_comments`, `suggy_saves`), 1–4 images, create/suggest sheet, group Create Signal |
| Guilds / groups | `/findem`, `/findem/[interest]`, `/groups`, `/groups/[slug]` | Find your people, build together: `groups`, `group_members`, `join_requests`, `group_invites`; founder (`leader`) + `admin` approve/decline join requests (members only see them in Inbox), founder manages admin roles/group settings including `members_can_add_members`, assign leader; deleting a founder hands led groups to the most active member by message/vote/signal/shelf activity and announces it (empty groups are deleted) |
| Apps directory | `/apps`, `/apps/[slug]`, `/apps/publish`, `/dashboard/apps` | Signed-in `AppShell`; `apps`, `app_likes`, `app_saves`, `app_events`, `app_ad_campaigns`, `app_ad_events`, `payments`. Discover/Alternatives/Categories/Collections/My Apps/Submit App/Advertise, compact cards, real 30-min GitHub status cache (`github_cache`), $4.99 Paystack listing fee (paid listings go live as `live_under_review` with Under review badge until admin approval at `/admin/apps`), KES Paystack sponsored campaigns (Silver/Gold/Platinum monthly or yearly) with real impression/click stats |
| Shelf | `/ebooku`, `/ebooku/[id]`, `/ebooku/upload` | Knowledge worth keeping: Amazon/Welib-inspired member library inside the 3-column shell: compact honeycomb hero with search + upload, scrollable All/Free/Paid/Top rated/New + real tag filter rail, horizontal real-data shelves (New, Top rated, Free reads, Member shelf), compact cover cards with format/price/rating/tags/save, contextual `EbookRightRail` (search, Your library saved/owned/uploads, Categories from tags, Top rated, upload CTA), detail page buy/download box + save/share + about + reviews + More like this; real `ebooks`, `reviews`, `payments`, `ebook_saves`; upload flow unchanged (PDF/EPUB, cover, $2.99 floor, 90% split) |
| De-Course | `/decourse`, `/decourse/[id]`, `/decourse/upload` | `courses`; `course-files` bucket |
| Profile | `/profile`, `/@username` (legacy `/u/*` 308) | Real signed-in profile rebuilt in the rich standalone layout: fixed profile sidebar + honeycomb, banner/avatar upload+remove (`avatars` bucket; banner path in auth `user_metadata.banner_url`), persisted Edit Profile (display name, username via `set_username`, category, bio), real posts/apps/books/groups, and right rail (Your web, Suggested to network, People, Account); public `/@username` renders real avatar/banner/posts/content; no seed fixtures |
| Inbox | `/notifications` | `notifications`, join-request/review actions |
| Dashboard | `/dashboard`, `/dashboard/apps`, `/dashboard/earnings` | analytics + payouts |
| Settings | `/settings`, `/settings/payouts` | `/settings` uses real name/username/email/avatar/banner and persisted Edit Profile/avatar/banner actions across 18 categories; device-only preferences keep localStorage persistence and the reference fallback toast; `/settings/payouts` keeps the real payout details form. No mock account data |

Authenticated product routes (`/home`, `/apps`, `/messages`, `/notifications`,
`/findem`, `/suggy`, `/ebooku`, `/groups`, `/dashboard`, `/bookmarks`, etc.)
live under the `(main)` route group. Its layout renders the permanent,
non-collapsing De'System reference navigation shell
(`src/components/navigation/DesktopSidebar.tsx` and
`MobileBottomNav.tsx`): a centered `max-w-[1265px]` flex container with a
sticky 275px sidebar (`hidden md:flex`) using the De'System logo + wordmark,
octagon icon tiles, honeycomb bottom backdrop, reference nav order (Home,
Profile, Guilds, Signals, Group Chat, Messages, Inbox, Shelf, Apps),
active white pill, bottom Upload button opening the Create Post / Create Signal
menu, Settings, Sign out and legal links. No collapse toggle or icon-only rail
exists. The center feed column is `w-full max-w-[680px] min-h-screen` and
scrolls naturally with the window; the `hidden lg:block` 350px sticky right
rail keeps the search bar at the top-right followed by real-data Your web cards
(Network, Suggested to network with working Network buttons, Trending in the
web). Below `md` desktop is untouched and the mobile-only experience
(`src/components/mobile/*`, `src/app/mobile.css`) takes over: a small top bar
with octagonal avatar drawer, centered percent mark, expanding search pill
(`Search posts and signals`) and `Posts | Signals | Shelf | Apps` rail; an
OLED posts feed with octagonal honeycomb icon frames, test posts/video, post
preview + paginated comments, TikTok-style share sheet, three-dot actions and
fullscreen media viewer; and an icon-only, scroll-minimizing bottom dock
(`Home`, `Create`, `Inbox`, `Messages`) with an elastic sliding pill and a
five-option Create bloom. Signals, Shelf, Apps and Guilds render clean empty
states; `/home` desktop keeps the real-data `HomePage` feed untouched.
`/messages` widens its center column on desktop and hides the right rail.
`/profile`, `/@username`, and `/settings` keep their rich reference surfaces
with permanently expanded sidebars (no collapse control).

## Database & migrations

All database changes live in `supabase/migrations/` and are idempotent. Apply
new migrations through the Supabase dashboard SQL editor or Management API
before deploying code that depends on them, and mirror standing changes into
`supabase/schema.sql` where appropriate.

Recent feature migrations:
- `20261231_social_conversations.sql` — social conversation upgrade: directional `follows`, real `home_post_reposts`, nested `home_post_replies.parent_reply_id` with thread guard policy, and `home_post_reply_likes` with RLS/grants for the profile preview and post conversation systems. Applied to production.
- `20261230_messaging_experience.sql` — persisted per-user conversation organization (`conversation_preferences`: pin, favorite, archive, mute, mark-unread), `user_blocks` with mutual direct-message/reaction/call block enforcement (trigger + `get_or_create_direct_conversation` guard), and the 15-minute server-enforced edit window. Applied to production.
- `20261228_chat_rooms.sql` — shared desktop Rooms system for Messages and Group Chat: `chat_rooms` (Main auto-created per conversation/group, text + voice, pause/delete soft-state, private allow-lists), `chat_room_state` (per-user unread, last read, notification level, hidden, New badge), `chat_room_parent_state` (last opened room), `chat_room_requests`, `chat_room_voice_presence`, `messages.room_id` backfill + guards, room-aware `mark_chat_room_read`/`unread_message_count`/`my_conversations`, hardened `edit_message`/reaction RPCs for paused rooms, and Realtime publication. Applied to production.

- `20261226_media_public_buckets.sql` — marks only `avatars`, `post-media`, `app-icons`, `app-screenshots`, `ebook-covers` public for delivery through the Cloudflare media Worker; private `chat`, `ebook-files`, `course-files` stay private.
- `20261227_calls.sql` — `calls`, `call_participants`, `call_webhook_events` (RLS read by conversation membership, service-only webhook events), `call` message kind with authenticated insert blocked for call rows, Realtime publication, `call_usage_metrics()` reporting function.
- `20261227_governance_accounts.sql` — group `admin` role, join-request founder/admin decisions (`decide_join_request`/`undo_join_decision`), retired join-request member voting, `members_can_add_members` setting + `add_group_member_by_username`, founder role assignment/leader transfer (`set_group_member_role`), activity successor + `prepare_account_deletion` handoff, new member/role/leader notifications.
- `20261223_home_posts.sql` — home posts, likes, replies and RLS.
- `20261224_post_media.sql` — `home_posts.media` (≤4 images, image-only posts),
  Suggy media cap, owned-path validation trigger, private `post-media` bucket
  (10 MB, JPEG/PNG/WebP/GIF, own-folder policies), `create_group_suggy` accepts
  up to 4 images, performance indexes.
- `20261224_chat_giphy_media.sql` — allows GIPHY-hosted media URLs in the
  `messages` insert policy for `kind='gif'`.
- `20261225_post_media_limit.sql` — raises the `post-media` bucket limit to
  10 MB (large phone photos are resized/compressed in-browser before upload).
- `20261227_bookmarks.sql` ? `home_post_saves` and `ebook_saves` tables with self-only RLS/grants for personal bookmarks.
- `20261226_apps_v3.sql` — Apps v3: new app metadata columns incl. GitHub cache,
  statuses `unpaid | live_under_review | approved` (`draft→unpaid`,
  `removed→unpaid+removed_at`, `published→approved`), `app_likes`, `app_saves`,
  `app_ad_campaigns`, `app_ad_events` with RLS/grants/indexes and updated
  listing triggers/RLS.
- Earlier migrations cover auth/profile identities, groups/votes, ebooks,
  courses, apps, notifications, analytics, payouts, chat pass 2 (replies,
  edits, pins, reactions, receipts), direct messages, Suggy showcase and group
  chat.

There is **no production seed step**. Live member data is real; QA scripts only
create temporary users/rows and clean them up afterwards. The five public image
buckets are served through the edge-cached Cloudflare media Worker; private
`chat`, `ebook-files` and `course-files` objects are served through short-lived
signed URLs.

## Environment

Copy `.env.example` to `.env.local` and fill in the values. Never commit real
keys.

```bash
cp .env.example .env.local
```

Required: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`,
`NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `NEXT_PUBLIC_SITE_URL`. Calling adds
server-only `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` from the
existing **LiveKit Cloud** project (never prefix the secret with
`NEXT_PUBLIC_`), optional referenced settings `LIVEKIT_MAX_PARTICIPANTS`,
`LIVEKIT_TOKEN_TTL_SECONDS`, and `NEXT_PUBLIC_CALL_VIDEO_QUALITY`. No
self-hosted LiveKit/VPS/Docker deployment is required; do not deploy
`infra/livekit/` for production.
Optional/operational: `PLATFORM_SPLIT_PERCENT`, `APP_LISTING_FEE_CENTS`,
`PAYOUT_MIN_CENTS`, `ADMIN_EMAILS`, `ANALYTICS_SALT`, `GITHUB_TOKEN`,
`CHAT_EDIT_WINDOW_MINUTES` (1-15, default 15; database backstop is 15),
`GIPHY_API_KEY`, `NEXT_PUBLIC_MEDIA_ORIGIN` (defaults to
`https://media.system101.network`), `NEXT_PUBLIC_MEDIA_DISABLED` (`1` rolls
back to signed Supabase URLs). Worker deployment uses the scoped
`CLOUDFLARE_API_TOKEN` only in the deploy shell; see
`docs/features/media-delivery.md`.

On Vercel the project `system101` has its serverless function region set to
`cdg1` (Paris), colocated with the Supabase project in `eu-west-3`.

## Commands

```bash
npm install
npm run dev                    # dev server (http://localhost:3000)
npm run build                  # production build
npm run start                  # serve production build
npm run lint                   # eslint
node node_modules/typescript/bin/tsc --noEmit   # typecheck
```

Android shell (Capacitor WebView loading the live site):

```bash
npm run android:sync           # npx cap sync android
npm run android:apk            # gradle assembleRelease (see docs/android-release.md)
```

The signed APK served at `/downloads/app-release.apk` is committed under
`public/downloads/`; rebuild notes (including the local Android toolchain) are
in `docs/android-release.md`.

## Routes & URLs

`/` is the login-first home: it renders the auth card (`src/app/page.tsx`) and
sends a signed-in member to `/home`. Sign-in/sign-up live at `/auth/sign-in`
and `/auth/sign-up` and are `noindex`.

Protected routes redirect to `/auth/sign-in?next=…` from `src/proxy.ts`, which
also verifies Supabase sessions locally (`auth.getClaims()` with cached JWKS for
ES256 tokens) and forwards trusted identity headers to server components and
actions.

Public, indexable pages live under `(marketing)` or beside the login shell:
`/about`, `/contact`, `/how-it-works`, `/findem`, `/ebooku`, `/decourse`,
`/apps`, `/suggy`, `/privacy`, `/terms`.

All public link building lives in `src/lib/urls.ts`. Profile handles are
lowercase, 3–20 characters, letters, numbers and underscores; username changes
keep aliases in `public.username_aliases` and old `/u/*` links 308-redirect to
`/@username`. Internal ids stay in the database and are never required in
shared links.

SEO resources: `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`,
JSON-LD in `src/lib/structured-data.ts`, brand assets regenerated with
`python scripts/generate-brand-assets.py` (Pillow).

## Verification

There is no unit-test runner in this repository; verification is done with:

1. `tsc --noEmit`, ESLint (pre-existing baseline issues live in a few untouched
   legacy files), and a production `next build`.
2. Temporary QA accounts + headless-browser (CDP) flows against a local
   production build for auth, the Home reference page (composer, posts, shelves, callbacks, honeycomb, independent scroll, drawer), Network, Suggy,
   Messages/DM/group chat, profile, settings and responsive breakpoints
   (390, 768, 1280, 1600), with QA rows/storage objects deleted afterwards.
3. Live smoke checks after Vercel deployment (protected routes 307, public
   routes 200, APK download headers/hash).
