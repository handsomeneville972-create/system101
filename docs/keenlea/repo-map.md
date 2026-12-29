# Keenlea — Repository Map (Phase 0)

Audit date: 2026-12-29. Scope: existing De'System repository only. Labels:
`[VERIFIED]` observed in source/runtime, `[UNVERIFIED]` plausible but untested,
`[BLOCKED]` requires hardware/credentials/download/access not available,
`[NOT IMPLEMENTED]` intentionally out of scope.

## 1. Framework and build

- `[VERIFIED]` Next.js `16.4.6` App Router with `cacheComponents: true` and
  `partialPrefetching: true` in `next.config.ts`; React `19.3.1`; TypeScript
  strict; Tailwind CSS v4 via `@tailwindcss/turbopack`.
- `[VERIFIED]` Package manager is npm (`package.json` scripts: `dev`, `build`,
  `start`, `lint`, `android:sync`, `android:apk`). PowerShell blocks `npm.ps1`
  on this host, so commands run via `cmd /c npm ...` / `cmd /c npx ...`.
- `[VERIFIED]` App code lives under `src/app`, `src/components`, `src/lib`,
  `src/sections`, `src/content`. Path alias `@/* -> ./src/*`.
- `[VERIFIED]` No external AI SDK, inference key, AI API route, AI server
  action, WebLLM/Transformers.js dependency or model runtime exists in
  `package.json`, `src/`, `docs/` or `supabase/` today.
- `[VERIFIED]` `AGENTS.md` requires Next App Router, strict TS, Tailwind +
  shadcn/ui conventions, lucide-react icons only, dark UI tokens
  (`#000` background, `#0A0A0A` card, `rgba(255,255,255,0.08)` border),
  Geist/Inter typography, Supabase RLS, no client-side service keys.

## 2. Routing map

- `[VERIFIED]` Route groups:
  - `src/app/(app)/layout.tsx` — authenticated persistent shell. Redirects
    signed-out users to `/auth/sign-in?next=...`, loads profile, unread counts,
    saved accounts, entitlements and mounts `DesktopSidebar`,
    `MobileBottomNav`, `CreatePostDialog`, `CallProvider`,
    `ProfilePreviewProvider`.
  - `src/app/(app)/(main)/layout.tsx` — protected main layout: `WorkspaceFrame`
    → `MainColumn` + optional `RightRailSlot`. `MainLayout` loads right-rail
    data.
  - `src/app/(marketing)` and `src/app/(legal)` — public marketing/legal chrome.
  - `src/app/api/*` — route handlers for auth callbacks, checkout, webhooks,
    calls, GIPHY, apps analytics/ads, preferences, cron.
- `[VERIFIED]` Main product routes under `(main)`: `/home`, `/profile`,
  `/findem`, `/suggy`, `/suggy/[id]`, `/groups`, `/messages`, `/notifications`,
  `/ebooku`, `/apps`, `/bookmarks`, `/search`, `/dashboard`, `/admin`,
  `/settings`, `/subscription`, `/decourse`, `/posts/[id]`, `/network`.
- `[VERIFIED]` Existing client-side detail/state patterns: Signals now has a
  direct `/suggy/[id]` route; Home posts have `/posts/[id]`; Messages uses
  `/messages` with DM threads under `/messages/dm/[username]` and group routes
  under `/groups`.

## 3. Authentication and authorisation

- `[VERIFIED]` Supabase Auth (SSR cookie sessions) via
  `src/lib/supabase-browser.ts` and `src/lib/supabase-server.ts`;
  `src/proxy.ts` verifies sessions per request and forwards internal headers
  (`x-ds-user-id`, `x-ds-user-email`, `x-ds-auth-checked`). `getUser()` in
  `src/lib/auth.ts` reads these cached headers.
- `[VERIFIED]` Protected path prefixes in `src/proxy.ts`: `/home`, `/bookmarks`,
  `/profile`, `/network`, `/messages`, `/notifications`, `/groups/new`,
  `/onboarding`, `/settings`, `/subscription`, `/search`, `/admin`, `/ebooku`,
  `/decourse/upload`, `/dashboard`, `/apps` (note `/suggy` and `/groups` are
  also gated by server layouts). A new `/keenlea` route should use the same
  authenticated shell and server session check.
- `[VERIFIED]` Age gate: profiles with `age_gate_required && !age_verified_at`
  redirect to `/onboarding?age=1`. Existing profiles default not gated.
- `[VERIFIED]` Account switching uses an httpOnly cookie session id backed by
  `account_switcher_sessions` encrypted server-side; no tokens stored in web
  localStorage for the account switcher.
- `[VERIFIED]` Server Actions under `src/lib/actions/*` authenticate, validate
  input, rate-limit and use the RLS-scoped server client (service role only
  after explicit ownership/membership checks). No file-based local JSON API.

## 4. Navigation and responsive shell

- `[VERIFIED]` Desktop social sidebar: `DesktopSidebar.tsx` renders
  `aside[aria-label="Primary navigation"]`, fixed `--ds-sidebar-w: 248px`,
  `hidden md:flex`, plain lucide 26px icons, nav order from
  `src/components/navigation/nav-items.ts`:
  Home, Profile, Guilds, Signals, Group Chat, Messages, Inbox, Shelf, Apps,
  Bookmarks; then Upload button, Settings, Account, legal links.
- `[VERIFIED]` Mobile navigation: `MobileBottomNav.tsx` mounts `MobileDock`
  (4 slots: Home/Create/Inbox/Messages) and `MobileGlobalDrawer.tsx` (drawer
  links list, including Profile, Guilds, Signals, Group Chat, Messages, Inbox,
  Shelf, Apps, Bookmarks, Settings). `MobileBottomNav` hides for `/home`,
  `/settings`, group-chat paths, `/posts/[id]` and open inline conversations.
- `[VERIFIED]` Shell width behaviour: `WorkspaceFrame` max width `1265px`
  (messages/groups `1760px` xl); `MainColumn` max width `680px` (messages/groups
  `1000px lg / 1512px xl`); `RightRailSlot` hides the right rail on wide routes
  and mounts `EbookRightRail` on `/ebooku`. `MainColumn` bottom padding is
  `pb-20 md:pb-0` except full-height/profile/post routes.
- `[VERIFIED]` `DesktopSidebar` and `RightRail` are persistent across product
  navigation; the previous Signals work verified they were untouched and
  measured left 248px / right 350px at 1440px viewport.
- `[VERIFIED]` Existing route-specific full-screen handling is centralized in
  `MainColumn.tsx` / `WorkspaceFrame.tsx` / `MobileBottomNav.tsx`; Keenlea can
  add `/keenlea` to the wide/wide-height route checks without redesigning the
  social shell.
- `[VERIFIED]` Design language: dark OLED canvas, hairline borders, white
  primary pills, muted zinc text, Geist/Inter, octagon avatars (reserved for
  people), lucide icons, 20px/rounded cards, reduced-motion and high-contrast
  classes applied by `PreferencesApplier`. No existing `keenlea` CSS namespace.

## 5. Messaging and social data reusable for authorised context

- `[VERIFIED]` Messages data: `src/lib/data/messages.ts`,
  `src/lib/data/direct-messages.ts`, `src/lib/data/group-chat.ts`,
  `src/lib/data/chat-rooms.ts`, `src/lib/data/conversation-prefs.ts`.
  Server Actions: `src/lib/actions/direct-messages.ts`,
  `src/lib/actions/messages.ts`, `src/lib/actions/group-chat.ts`.
  Realtime via Supabase channels; RLS/membership enforced in actions/RPCs.
- `[VERIFIED]` Home posts and conversation retrieval:
  `listHomePosts`, `getPostConversation`, `loadPostReplies`, `searchHomePosts`
  in `src/lib/data/home-posts.ts`; `PostConversation.tsx` already renders
  threaded conversations with permission-aware actions.
- `[VERIFIED]` Signals retrieval: `listSuggyPage`, `getSuggySignalById`,
  `publishedFeed` in `src/lib/data/suggy.ts`; `setSuggyVote`,
  `addSuggyComment`, etc. in `src/lib/actions/suggy.ts`.
- `[VERIFIED]` Profile preview data has permission checks via
  `profilePreviewData` / `getProfilePreviewAction`; follow actions in
  `src/lib/actions/social.ts`.
- `[VERIFIED]` Keenlea social-context support can reuse these read paths
  server-side to return only content the signed-in user is authorised to view,
  then pass that returned text to the client and local model. No existing
  generic "fetch arbitrary conversation by id" action should be exposed
  without an explicit membership check.

## 6. Storage and privacy primitives

- `[VERIFIED]` Supabase Postgres + RLS is authoritative for accounts, social
  data, messages, signals, posts, commerce; migrations are in
  `supabase/migrations/` and `supabase/schema.sql`.
- `[VERIFIED]` Supabase Storage buckets: public image buckets `avatars`,
  `post-media`, `app-icons`, `app-screenshots`, `ebook-covers` (served through
  media Worker), private `chat`, `ebook-files`, `course-files`; signed URLs for
  private files.
- `[VERIFIED]` Browser local storage today: `localStorage` for UI preferences,
  sidebar seen state, draft/pinned state, auth email; `sessionStorage` for feed
  state/scroll and engagement cache; `caches` API only cleared in Settings
  clear-cache. No IndexedDB usage exists in `src/`.
- `[VERIFIED]` Settings "Clear cache" (`SettingsDataLegalSection.tsx`) clears
  `localStorage` and Cache Storage only; it does not clear IndexedDB. Keenlea
  local data must have its own explicit privacy/delete path and copy explaining
  where it lives and what clearing does.
- `[VERIFIED]` Encryption: existing server-side field encryption uses
  `src/lib/crypto.ts` with `DS_ENCRYPTION_KEY`. No browser-local encryption or
  OPFS/SQLite abstraction exists. Any local AI storage must state truthfully
  that it is browser-origin storage, not encrypted at rest unless implemented
  and verified.

## 7. Subscription/plan facts relevant to plan parity

- `[VERIFIED]` Plans in `20261231_subscriptions.sql`: Basic/Pro/Plus; all three
  have `local_ai` = `true`. `src/lib/entitlements.ts` fallback Basic map also
  sets `local_ai: true`.
- `[VERIFIED]` Existing UI labels `local_ai` as "Local AI" /
  "Local AI included"; legal copy states local AI is included on every plan and
  runs on the device.
- `[VERIFIED]` Existing legal/FAQ/About/Privacy copy contains no implemented
  Keenlea feature yet; do not add subscription gates, upgrade prompts or model
  restrictions. Keenlea should not read plan entitlements for access decisions.

## 8. Native packaging, CI and deployment

- `[VERIFIED]` Android is a Capacitor `9.2.0` shell (`capacitor.config.ts`)
  that loads the live production site `https://system101.network` in a WebView;
  `capacitor-web/` is only an offline fallback. Android Gradle toolchain exists
  locally at `D:\Users\SCORPTEC\android-toolchain`; `adb devices` reported no
  attached devices. No iOS project exists.
- `[VERIFIED]` No Electron/Tauri/desktop packaging exists. No native inference
  plugin, no local server bridge, no local SQLite/OPFS adapter exists.
- `[VERIFIED]` `vercel.json` configures APK download headers and a daily
  `/api/cron/subscriptions` cron. `docs/setup/deploy.md` documents manual
  Supabase/Vercel setup. No `.github/workflows` CI files were found (only
  `eslint.config.mjs` and npm scripts).
- `[VERIFIED]` Existing production media origin is Cloudflare Worker
  (`media.system101.network`); unrelated to local AI except that model/artifact
  downloads should not be proxied through AI servers.

## 9. Reusable UI primitives and patterns for Keenlea

- `[VERIFIED]` `src/components/ui/avatar.tsx` (octagon avatar),
  `src/components/ui/anchored-menu.tsx` (viewport-aware portaled menu),
  `src/components/ui/skeleton.tsx` (`LoadingRegion`, `Skeleton`,
  `SkeletonOctagon`), `src/components/ui/linkified-text.tsx`.
- `[VERIFIED]` `src/components/media/MediaUploader.tsx` handles image uploads
  to `post-media`; it is not needed for local AI attachments (Keenlea should
  keep AI attachments local, not upload to Supabase).
- `[VERIFIED]` `src/app/signals.css` + `src/components/signals/*` demonstrate
  the recent pattern for scoped feature CSS, client-side state hooks, direct
  detail routes and reduced-motion rules.
- `[VERIFIED]` Global `.reduce-motion`, `.high-contrast`, font-size preference
  classes are applied to `<html>` by `PreferencesApplier`; Keenlea CSS must
  honour these and `prefers-reduced-motion`.

## 10. Gaps and boundaries for Keenlea

- `[NOT IMPLEMENTED]` No AI assistant route, local runtime provider, model
  manager, local conversation DB, context/memory manager, media pipeline, tool
  registry or privacy panel exists.
- `[NOT IMPLEMENTED]` No local desktop bridge for Strata exists; the browser
  must not call a Strata endpoint directly.
- `[NOT IMPLEMENTED]` No mobile native inference adapter or Capacitor plugin
  exists (`[BLOCKED]` by no verified device/native runtime).
- `[VERIFIED]` Existing social/auth/messaging/navigation must remain intact;
  all new AI logic should be client-local and isolated under `src/lib/keenlea`
  + `src/components/keenlea`, with only a narrow server action for
  permission-controlled social context fetching and static model metadata.
