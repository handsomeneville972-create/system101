# De\`System

Find your people. Build. Grow. De\`System is a members' network of small,
member-run rooms for builders, with a member home feed, realtime messages,
passed-signal showcase (Suggy), an app directory, an ebook library and free
courses. A project of C. Levi Company.

- Production: https://system101.network
- Setup & deployment: [docs/setup/deploy.md](docs/setup/deploy.md)
- Feature briefs: [docs/features](docs/features)
- Database schema: [supabase/schema.sql](supabase/schema.sql)
- Android release notes: [docs/android-release.md](docs/android-release.md)

## Architecture

- **Framework:** Next.js 16 App Router (Cache Components), React 19, TypeScript strict.
- **Styling:** Tailwind CSS v4 + design tokens in `src/app/globals.css`
  ("De'System Home design layer": `--bg`, `--surface*`, `--line*`, `--silver`,
  `--muted`, `--green`, octagon `.oct`/`.rail-tile`/`.oct-frame`, cards, hover
  motion, composer and pill inputs).
- **Backend:** Supabase Postgres with row-level security, Supabase Auth (email
  password, Google OAuth, recovery), Supabase Realtime, and private Supabase
  Storage buckets. Server Actions under `src/lib/actions/*` are the API layer;
  every action authenticates, validates input, applies ownership/membership
  checks and uses the RLS-scoped server client (or service role only after an
  explicit check). There is **no** file-based records API or local JSON database.
- **Data layer:** `src/lib/data/*` reads through request-scoped Supabase
  clients; public feeds use Next `"use cache"` (`src/lib/cache.ts`); signed
  Storage URLs are generated server-side (`src/lib/media-signing.ts`).
- **Package manager / scripts:** npm. See `package.json` scripts below.

## Modules

| Area | Route | Data / actions |
| --- | --- | --- |
| Auth / landing | `/`, `/auth/sign-in`, `/auth/sign-up`, `/auth/reset-password` | Supabase Auth (`src/components/auth`) |
| Home | `/home` | Standalone reference Home page (`src/sections/home/*`, route `src/app/(home)/home/page.tsx`): seed composer/posts with real 1-4 photo uploads (shared MediaUploader -> post-media bucket + home_posts persistence; own posts restored on reload), one-image-at-a-time arrow carousel previews across all post/Group/Suggy media (shared PostMediaGrid + MediaLightbox) and blue auto-linked URLs in descriptions, right-rail Network + shelves (Suggy, Apps, Books on Ebooku, Groups for you), local interactions and inline-SVG honeycomb backdrop; `HomeRoute` maps callbacks to real routes (profile, Messages `?to=`, `/suggy`, `/groups`, `/apps`, `/ebooku`, sign out). `home_posts` tables + `src/lib/*home-posts.ts` remain for member-profile posts |
| Network | `/network` | `connections`, profiles; optimistic `NetworkButton`, direct-message `MessageButton` |
| Messages | `/messages`, `/messages/[slug]`, `/messages/dm/[username]` | `conversations`, `messages`, `conversation_reads`, `message_reactions`; reference three-column Messages shell (`src/lib/messages-reference.ts`, `src/components/messages/inbox/*`) with real DB profile picker/thread send, reference-contact overlay, GIF picker (`GIPHY_API_KEY`); full-screen group/DM rooms keep realtime, attachments, pins, reactions |
| Group Chat | `/groups`, `/messages/[slug]` | `/groups` integrates the controlled Group Chat reference page (`src/components/groupchat/*`, seed groups/threads, inline members/shelf/profile/group-management sheets, localStorage state per member, sidebar unread synced via `groupchat-unread.ts`); `onCreateGroupRequest` → `/groups/new`, messages → `/messages?to=`, Suggy/Ebooku hooks route to real feeds; `/messages/[slug]` remains the realtime room |
| Suggy | `/suggy` | published signals (`suggies`, `suggy_votes`, `suggy_comments`, `suggy_saves`), 1–4 images, create/suggest sheet, group Create Suggy |
| Find'em / groups | `/findem`, `/findem/[interest]`, `/groups`, `/groups/[slug]` | `groups`, `group_members`, `join_requests`, `request_votes`, `group_invites` |
| Apps directory | `/apps`, `/apps/[slug]`, `/apps/publish` | `apps`, `app_events`, `payments`; Paystack checkout |
| Ebooku | `/ebooku`, `/ebooku/[id]`, `/ebooku/upload` | `ebooks`, `reviews`, `payments`; private `ebook-files` / `ebook-covers` |
| De-Course | `/decourse`, `/decourse/[id]`, `/decourse/upload` | `courses`; `course-files` bucket |
| Profile | `/profile`, `/@username` (legacy `/u/*` 308) | `/profile` renders the standalone reference Profile page (`src/sections/profile/*`, route `src/app/profile/page.tsx`): seed Captain Levi own profile + member variant, banner/avatar cameras, local Edit profile and Networking sheets, Posts/Apps/Books tabs, Suggested to network, Your web/Online/Trending right rail, sidebar-only flat-top honeycomb; all cross-section actions are callback props mapped by `ProfileRoute`. `/@username` keeps the real Supabase profile page |
| Notifications | `/notifications` | `notifications`, join-request/review actions |
| Dashboard | `/dashboard`, `/dashboard/apps`, `/dashboard/earnings` | analytics + payouts |
| Settings | `/settings`, `/settings/payouts` | `/settings` renders the standalone reference Settings page (`src/sections/settings/*`, route `src/app/settings/page.tsx`): 18 categories + search, all reference controls (toggles, segmented, selects, text, rows, locked, slider, chips, blocked/muted, sessions, storage, buttons, legal sheets, danger confirmations, Edit profile and sign-out/signed-out flows), shared `Sheet`/`OctIcon`/`Honeycomb`, Group Chat-style large hex honeycomb (sidebar bottom-left + panel corners), live display settings and localStorage preview persistence with the reference fallback toast; `onNavigate` maps cross-section routes. `/settings/payouts` keeps the real payout details form |

The shared sidebar rail (`src/components/shell/*`) wraps the app routes and
collapses to a 64/76px octagon rail from the logo with hover/focus tooltips.
`/home` is standalone (outside `(app)`): it renders the reference Home page
(`src/sections/home/*`) with its own fixed sidebar (slim rail default,
expandable via the logo, mobile drawer), an independently scrolling middle feed
(composer + posts) and an independently scrolling right rail ("Your web":
Network, Suggested to network, Online members, Trending in the web, Suggy,
Apps, Books on Ebooku, Groups for you). Smaller screens stack the right-rail
cards below the feed. Honeycomb clusters are flat-top inline SVG outlines clipped
to the sidebar, rail gutters and drawer. `/messages` is the three-column
Messages shell (sidebar + conversation list + chat/details); group rooms and
legacy DM deep links stay full-screen standalone surfaces
(`shell-visibility.ts`). `/profile` is a separate standalone reference surface
with its own fixed sidebar (slim rail default, expanded 248px via logo, mobile
drawer), independently scrolling middle profile column and right rail (Your web,
Suggested to network, Online members, Trending in the web). Its honeycomb is
sidebar-only (smaller 140×121 flat-top cells, no right-side clusters).

`/settings` is another standalone reference surface (outside `(app)`): the left
sidebar (expanded 248px or slim rail toggle) carries large thin pointy-top
honeycomb outlines behind Settings/Sign out/footer, while the right settings
panel card carries the same honeycomb in its top-right and bottom-left corners.
The panel and category column scroll independently; below `md` the header logo
button opens the mobile drawer and categories become horizontally scrolling
chips. Shared UI lives in `src/components/ui/sheet.tsx`,
`src/components/ui/honeycomb.tsx` and `src/components/shell/oct-icon.tsx`.

## Database & migrations

All database changes live in `supabase/migrations/` and are idempotent. Apply
new migrations through the Supabase dashboard SQL editor or Management API
before deploying code that depends on them, and mirror standing changes into
`supabase/schema.sql` where appropriate.

Recent feature migrations:

- `20261223_home_posts.sql` — home posts, likes, replies and RLS.
- `20261224_post_media.sql` — `home_posts.media` (≤4 images, image-only posts),
  Suggy media cap, owned-path validation trigger, private `post-media` bucket
  (10 MB, JPEG/PNG/WebP/GIF, own-folder policies), `create_group_suggy` accepts
  up to 4 images, performance indexes.
- `20261224_chat_giphy_media.sql` — allows GIPHY-hosted media URLs in the
  `messages` insert policy for `kind='gif'`.
- `20261225_post_media_limit.sql` — raises the `post-media` bucket limit to
  10 MB (large phone photos are resized/compressed in-browser before upload).
- Earlier migrations cover auth/profile identities, groups/votes, ebooks,
  courses, apps, notifications, analytics, payouts, chat pass 2 (replies,
  edits, pins, reactions, receipts), direct messages, Suggy showcase and group
  chat.

There is **no production seed step**. Live member data is real; QA scripts only
create temporary users/rows and clean them up afterwards. Storage buckets are
private and served through short-lived signed URLs.

## Environment

Copy `.env.example` to `.env.local` and fill in the values. Never commit real
keys.

```bash
cp .env.example .env.local
```

Required: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`,
`NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `NEXT_PUBLIC_SITE_URL`.
Optional/operational: `PLATFORM_SPLIT_PERCENT`, `APP_LISTING_FEE_CENTS`,
`PAYOUT_MIN_CENTS`, `ADMIN_EMAILS`, `ANALYTICS_SALT`, `GITHUB_TOKEN`,
`GIPHY_API_KEY`.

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
