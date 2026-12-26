# First-party media delivery

Cloudflare Worker + edge cache at `https://media.system101.network` in front of
Supabase Storage, with a centralized app-side URL resolver.

## Status

- **Deployed Worker:** `desystem-media` version
  `091c577f-650d-420c-84ef-b87d8fc60fd2`, custom domain
  `media.system101.network` (Cloudflare account
  `23f5c46ad12acd734054a8f309672410`, zone `system101.network`).
- **Deployed app:** Vercel production deployment
  `dpl_5bNoEWEQVUb3yMw7ncnaX3q9c2WV` at `https://system101.network`.
- **Storage:** Supabase project `geqyrbpdxlqhicoytgrq` remains the origin and
  upload target. Only the five approved image buckets are public:
  `avatars`, `post-media`, `app-icons`, `app-screenshots`, `ebook-covers`.
  `chat`, `ebook-files` and `course-files` remain private and continue using
  signed URLs. No files were moved or deleted; bucket limits/MIME rules were
  preserved, except `avatars` was raised to 5 MB so profile banners can upload
  alongside 2 MB-cap app avatars.
- **Banner + branding overlay:** profile banners upload to
  `avatars/{userId}/banner-{uuid}.{ext}` (5 MB max, JPG/PNG/WebP) and resolve
  through `media.system101.network`. The silver spider-web overlay is a
  transparent PNG stored once at
  `avatars/brand/spider-web-overlay-7c49e4f1-6f07-4091-bf53-6b7f4396f388.png`
  and rendered over every banner via the Cloudflare media CDN.

## Architecture

```
Browser / Next.js
  └─ src/lib/media-url.ts (central resolver)
       ├─ public image path → https://media.system101.network/{bucket}/{path}
       └─ private/legacy/external → existing signed-URL or pass-through path

Cloudflare Worker (media.system101.network)
  └─ Cache API key (bucket + canonical path + transform/version + __media_v)
       ├─ HIT  → edge cache response
       └─ MISS → fixed Supabase public object origin
                 https://geqyrbpdxlqhicoytgrq.supabase.co/storage/v1/object/public/...
```

New uploads still go directly from the app to Supabase Storage. Supabase RLS,
insert/update/delete policies and bucket limits are unchanged.

### Worker source and config

| Path | Purpose |
| --- | --- |
| `workers/media/wrangler.toml` | Worker name, custom-domain route, fixed origin, bucket allowlist, cache version, timeout |
| `workers/media/src/index.ts` | Fetch handler, Cache API read/write, origin fetch, error mapping, timeout |
| `workers/media/src/media.ts` | Path/query validation, origin URL builder, cache policy, safe response headers, diagnostics |
| `workers/media/src/media.test.ts` | Unit tests (node:test via tsx) |
| `workers/media/package.json` | Wrangler/TypeScript/test scripts; lockfile committed |
| `workers/media/README.md` | Operator guide (cache policy, security, rollback) |

### Environment variables / secrets

Worker runtime vars (`workers/media/wrangler.toml`):

| Name | Value / purpose |
| --- | --- |
| `SUPABASE_ORIGIN` | `https://geqyrbpdxlqhicoytgrq.supabase.co` (bare HTTPS origin; request input never changes it) |
| `ALLOWED_BUCKETS` | `avatars,post-media,app-icons,app-screenshots,ebook-covers` (code also hard-caps to this set) |
| `CACHE_VERSION` | `1`; bump to invalidate all edge media cache keys |
| `ORIGIN_TIMEOUT_MS` | `10000` |

Deployment-only secret: `CLOUDFLARE_API_TOKEN` (scoped Cloudflare PAT with
Account Workers Scripts:Edit, Zone Workers Routes:Edit, Zone DNS:Edit). It is
never saved in the Worker or copied into app env.

App env (`.env.example`):

| Name | Default / purpose |
| --- | --- |
| `NEXT_PUBLIC_MEDIA_ORIGIN` | Optional; defaults to `https://media.system101.network`. Must be a bare URL origin. |
| `NEXT_PUBLIC_MEDIA_DISABLED` | Optional rollback switch; set to `1` (or set origin to `off`) to force Supabase signed URLs. |

No Supabase service-role key or other secret is present in the Worker. The
Worker only fetches public URLs.

## Deployment guide

### Prerequisites

1. The five public image buckets above are `public=true` in Supabase Storage.
   Migration: `supabase/migrations/20261226_media_public_buckets.sql`. The live
   project already matches; no other bucket is public.
2. Cloudflare API token with Account Workers Scripts:Edit, Zone Workers
   Routes:Edit and Zone DNS:Edit for the `system101.network` zone.
3. Wrangler CLI from `workers/media` (`npm install`).

### Deploy Worker

```powershell
cd workers/media
npm run typecheck
npm test
$env:CLOUDFLARE_API_TOKEN = "<scoped Cloudflare token>"
npm run deploy
```

`wrangler.toml` declares `routes = [{ pattern = "media.system101.network", custom_domain = true }]`
and `workers_dev = false`. Cloudflare creates the custom-domain DNS record and
certificate; no `workers.dev` URL is exposed.

### Deploy app

```powershell
# Optional: set NEXT_PUBLIC_MEDIA_ORIGIN / NEXT_PUBLIC_MEDIA_DISABLED in Vercel if overriding defaults
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js src/lib/media-url.ts src/lib/media-signing.ts
npx vercel deploy --prod --yes --token $env:VERCEL_TOKEN
```

`NEXT_PUBLIC_*` values are build-time inlined, so redeploy after changing them.
The current production deployment uses the default origin
(`https://media.system101.network`) and did not require a new Vercel env value.

### Verify

```bash
# MISS then HIT on a public object
curl -I "https://media.system101.network/post-media/<owner>/<uuid>.jpg"
curl -I "https://media.system101.network/post-media/<owner>/<uuid>.jpg"
# Reject private buckets / methods / traversal
curl -i "https://media.system101.network/chat/owner/user/file.jpg"
curl -i -X POST "https://media.system101.network/avatars/owner/file.jpg"
```

Check headers `X-Media-Cache-Status`, `X-Media-Origin`,
`X-Media-Origin-Status`, `X-Media-Bucket`, `X-Media-Versioned`,
`X-Media-Transform`.

## DNS change report

Cloudflare Worker Custom Domain automation created exactly one new record:

| Record | Value |
| --- | --- |
| `media.system101.network` | `AAAA 100::` (proxied, TTL auto) |

- Worker custom domain association: `media.system101.network` →
  `desystem-media` (production), certificate active.
- Nameservers unchanged: `ezra.ns.cloudflare.com`, `lia.ns.cloudflare.com`.
- Zone unchanged: `system101.network`, active, Free Website plan.
- Existing root/www/wildcard records were not modified:
  - root `system101.network`: `A 216.198.79.65`, `A 64.29.17.65` (both proxied)
  - `www.system101.network`: `A 216.198.79.65`, `A 216.198.79.1` (both proxied)
  - `*.system101.network`: `A 216.198.79.1`, `A 64.29.17.1` (both proxied)
- Post-deploy checks: `https://system101.network/` → `200`;
  `https://www.system101.network/` → `307` to apex; `media.system101.network`
  resolves through Cloudflare and serves HTTPS.
- No Vercel domain, Vercel project or unrelated DNS record was changed.

## Cache policy

- **Cache key:** canonical `GET` URL from validated bucket + object path +
  sorted transformation/version params + `__media_v=CACHE_VERSION`. Request
  cookies, authorization headers and tracking parameters (`utm_*`, `fbclid`,
  etc.) never enter the key.
- **UUID-named uploads** (new avatar, banner, post media, app assets, ebook
  covers): `Cache-Control: public, max-age=31536000, s-maxage=31536000, immutable`.
- **Other same-path replaceable paths:** `Cache-Control: public, max-age=300, s-maxage=3600`.
- **Only validated 200 image responses** with allowlisted content type
  (`image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`) are
  cached. 400/403/404/429/5xx/timeouts return `Cache-Control: no-store` and are
  not written to cache.
- **Origin headers:** only an allowlist is copied (`Content-Type`,
  `Content-Length`, `ETag`, `Last-Modified`, `Accept-Ranges`,
  `Content-Disposition`). Origin `Set-Cookie` (including Supabase Cloudflare's
  `__cf_bm` cookie) is stripped and never forwarded or cached.
- **Transformations:** `width`, `height`, `quality` (20-100), `resize`
  (cover/contain/fill), `format` (origin/avif/webp/jpeg/jpg/png) and `gravity`
  are validated, forwarded to `/storage/v1/render/image/public/...`, and
  included in the cache key. On the current Supabase plan transformations are
  not enabled; the origin returns `403` and the Worker passes it through as
  non-cached `403`. The app resolver does not add transform params.
- **Invalidation / replacement:** every new upload gets a unique UUID path, so
  replacing an avatar/banner/post/app/cover writes a new URL and naturally
  busts cache; old files are deleted from Storage and no longer referenced.
  Legacy same-path objects expire in `s-maxage=3600` (browser 300 s). Global
  invalidation: bump `CACHE_VERSION` and redeploy, or purge specific URLs in
  Cloudflare. Deleted objects may stay in edge cache until TTL/purge; purge the
  old URL if immediate edge removal is required.

## URL migration report

Central resolver and shared signing fallback:

- `src/lib/media-url.ts` — allowlisted public buckets, strict path validation
  (2-8 safe segments, image extension, no traversal/encoded traversal/dotfiles/
  URLs/control chars), optional version query, `NEXT_PUBLIC_MEDIA_ORIGIN` /
  `NEXT_PUBLIC_MEDIA_DISABLED` handling, default
  `https://media.system101.network`.
- `src/lib/media-signing.ts` — `resolveStorageUrls` / `resolveStorageUrl`
  return media-host URLs for valid public paths and fall back to batched
  Supabase signed URLs only for private buckets or legacy/unrecognised paths.
  Fallback refuses URLs, traversal and control characters before signing.
  `cachedSignedUrls` and `requestSignedChatPaths` keep their existing caching
  and tag semantics.

Migrated call sites:

| Area | File(s) | Result |
| --- | --- | --- |
| Avatars / banners / member previews | `src/lib/data/profiles.ts` (via `media-signing`), `network.ts`, `findem.ts`, `calls-server.ts`, `account-switcher.ts`, `home-posts.ts` | Public `avatars` paths → media host; external OAuth avatars pass through; invalid/legacy paths fall back signed |
| Home feed / profile posts / Suggy | `src/lib/data/home-posts.ts`, `src/lib/actions/home-posts.ts`, `src/lib/data/suggy.ts` | `post-media` images → media host; legacy chat-bucket Suggy media stays signed |
| Apps directory / dashboard / analytics / checkout | `src/lib/data/apps.ts` (`signPaths`), `src/lib/data/analytics.ts`, `src/app/(main)/apps/publish/checkout/[id]/page.tsx` | `app-icons` and `app-screenshots` → media host with signed fallback |
| Ebooku covers | `src/lib/data/ebooks.ts` (`signCovers`), `group-chat.ts` shelf covers | `ebook-covers` → media host with signed fallback |
| Profile banners | `src/lib/actions/profile.ts`, `src/components/profile/profile-media.tsx`, `signedBannerForUser` in `src/lib/data/profiles.ts` | 5 MB signed upload to `avatars` bucket → media host via `cachedSignedUrls`; legacy paths fall back signed |
| Branding overlay | `src/lib/media-url.ts` (`BANNER_SPIDER_WEB_PATH`/`bannerSpiderWebUrl`), `src/components/profile/BannerSpiderWeb.tsx`, `ProfileView.tsx`, `src/sections/profile/ProfileBanner.tsx` | Transparent spider-web PNG served from `media.system101.network/avatars/brand/...`; overlaid on uploaded/fallback banners in own and public profiles |
| Group/direct chat avatars | `src/lib/data/group-chat.ts` (`signedMap`), `src/lib/actions/group-chat.ts`, `src/lib/actions/direct-messages.ts` | `avatars` → media host; `chat` attachments remain signed |
| Private files | ebook/course download routes, `chat` attachments, `signedAttachment` | Unchanged, short-lived signed URLs |

Storage visibility migration: `supabase/migrations/20261226_media_public_buckets.sql`
sets `public=true` only for the five image buckets; `supabase/schema.sql`
bucket inserts were mirrored for those buckets. Existing objects were not
moved/deleted; uploads remain direct to Supabase. Banner upload limit migration
`supabase/migrations/20261226_banner_upload_limit.sql` raises only the
`avatars` bucket size cap to 5 MB; app-level validation still caps avatars at
2 MB and banners at 5 MB.

### Banner uploads and spider-web overlay

- **Upload path:** existing profile/settings banner controls call
  `prepareBannerUpload` → signed upload to
  `avatars/{userId}/banner-{uuid}.{ext}` → `setBanner` validates ownership,
  size (≤5 MB), MIME (JPG/PNG/WebP), saves the path in
  `user_metadata.banner_url`, and removes the replaced banner object.
- **CDN delivery:** `signedBannerForUser` resolves that path through
  `cachedSignedUrls("avatars", ...)`, so banner images are served from
  `https://media.system101.network/avatars/{userId}/banner-{uuid}.{ext}` with
  immutable 1-year edge/browser caching.
- **Spider-web overlay:** the transparent 1600×560 PNG
  `avatars/brand/spider-web-overlay-7c49e4f1-6f07-4091-bf53-6b7f4396f388.png`
  is cached as an immutable image by the Worker. Both the owner profile banner
  (`src/sections/profile/ProfileBanner.tsx`) and public profile banner
  (`src/components/profile/ProfileView.tsx`) render `BannerSpiderWeb` above
  the banner image (or fallback) and under the bottom fade/controls, so every
  uploaded banner carries the same branding overlay.
- **Fallback:** if image delivery is rolled back with
  `NEXT_PUBLIC_MEDIA_DISABLED=1`, banner images fall back to signed Supabase
  URLs; the brand overlay still points at the media host via
  `bannerSpiderWebUrl()`.

### Static left sidebar

The desktop sidebar is now fixed at the same viewport position on every
authenticated/visited shell: `position: fixed; left: 0; top: 0; width: 248px;
height: 100dvh` (shown from `md` upward). Main layout (`(main)/layout.tsx`),
profile, settings and the signed-in public-profile shell reserve the same
248px left offset. This removes the horizontal shift between `/home`, other
`(main)` routes, `/profile`, `/settings` and `/@handle`; mobile navigation
stays under `md` on the bottom bar/drawer as before.

Production verification: `https://system101.network/@captainlevi_bro` returned
`200` with 3 `https://media.system101.network/ebook-covers/...` image URLs and
no signed Storage URLs in the profile HTML; fetching one media URL returned
`200 image/jpeg` with `public, max-age=31536000, s-maxage=31536000, immutable`.
Public/index route `https://system101.network/` returned `200`.

## Security audit

- **Origin lock:** Worker origin comes only from `SUPABASE_ORIGIN`; path is
  appended after validation. No query/header/host value can choose an origin
  (no SSRF/open proxy). Redirect responses from origin are rejected with 502.
- **Bucket allowlist:** enforced twice — code constant `PUBLIC_IMAGE_BUCKETS`
  intersected with `ALLOWED_BUCKETS`, then allowlist check per request. Private
  `chat`, `ebook-files`, `course-files` are rejected `403` before any origin
  fetch (verified locally and in production).
- **Path validation:** max length 1024, 2-8 segments, segment charset
  `[A-Za-z0-9][A-Za-z0-9._-]{0,179}`, image extension only; rejects `..`,
  encoded `%2e%2e`, `%2f`, `%5c`, NUL/control chars, backslashes, dotfiles,
  double slashes and non-image files (`svg`/`pdf` rejected).
- **Query validation:** only known transform/version/tracking keys; duplicates,
  unknown keys, invalid transforms/versions rejected `400`. Tracking params are
  stripped from the cache key.
- **Methods:** GET/HEAD only; POST/PUT/PATCH/DELETE/OPTIONS return `405` with
  `Allow: GET, HEAD`.
- **Response safety:** image content type allowlist; Set-Cookie stripped;
  diagnostic headers exposed via CORS; `X-Content-Type-Options: nosniff`;
  `Cross-Origin-Resource-Policy: cross-origin`. Error bodies contain only a
  short JSON message/code, never upstream bodies or credentials.
- **Caching safety:** cookies/auth headers excluded from cache key; only 200
  image responses cached; errors/timeouts `no-store`; fixed origin means cache
  poisoning via alternate origin/query is blocked.
- **Secrets:** no Cloudflare/Supabase keys in Worker code, `wrangler.toml` or
  client bundle. Cloudflare token used only in deployment shell; Supabase
  service-role used server-side for bucket flag update and fallback signing.
- **Bucket visibility:** explicitly approved change; only the five image
  buckets are public. `chat`, `ebook-files`, `course-files` remain private.
  This is a deliberate access-control change: all objects in those five
  buckets are now readable by anyone with the object URL (no signed URL gate).
- **Known limitation:** Supabase image transformations return 403 on the
  current plan; not enabled and not worked around. No plan/billing change made.

## Automated test results

| Test | Result |
| --- | --- |
| Worker unit tests (`npm test` in `workers/media`) | **11/11 pass** |
| Worker TypeScript (`npm run typecheck`) | **pass** |
| Local Worker integration (wrangler dev + mock origin) | **31/31 pass** — MISS→HIT, HEAD, tracking param stripping, bucket isolation, immutable vs short cache, render forwarding, distinct transform/version keys, private/unknown bucket rejection, traversal/external URL/non-image/method rejection, 4xx/429/5xx/timeout handling, not-found 400 mapping, Set-Cookie stripping, CORS/diagnostics, zero origin fetches on rejected probes |
| Production Worker verification (`https://media.system101.network` with live Supabase objects) | **26/26 pass** — MISS/HIT across `post-media`, `app-icons`, `app-screenshots`, `ebook-covers`; HEAD HIT; tracking params HIT; version bust; immutable cache; 403 private buckets; 400 traversal/non-image/external/invalid transform; 405 POST/PUT/OPTIONS; 404 no-store not cached; transform 403 no-store; CORS/nosniff; no Set-Cookie leaked |
| App resolver checks (`src/lib/media-url.ts` + storage resolver) | **25/25** resolver path/origin checks + **6/6** live resolver checks (public CDN, duplicate collapse, invalid/external skipped, private chat signed fallback) |
| Banner upload / overlay checks | **3 MB signed upload** to `avatars` passed after 5 MB cap; uploaded banner fetched via media CDN `200 image/png` immutable; overlay PNG fetched via media CDN `200 image/png`, 50,462 bytes, immutable |
| App typecheck / targeted ESLint / production build | **pass** |
| Production app smoke | `/` 200; `www` 307→apex; `/@captainlevi_bro` 200 with 3 media-host covers and no signed Storage URLs |

Test scripts are local verification tooling; the committed Worker unit tests
are `workers/media/src/media.test.ts`.

## Egress measurement

Measured from Cloudflare GraphQL (`workersInvocationsAdaptive` and
`httpRequestsAdaptiveGroups` for host `media.system101.network`) at
**2026-12-26T17:54:51Z**, UTC day window 2026-12-26 to 2026-12-27:

| Metric | Value |
| --- | --- |
| Worker requests | 140 |
| Worker subrequests (origin fetches) | 36 |
| Worker errors | 0 |
| Derived cache hit ratio (`1 - subrequests / requests`) | **74.29%** |
| HTTP groups (`cacheStatus`) | `none`: 169 req / 12,688,239 B; `miss`: 35 req / 8,855 B; `hit`: 17 req / 5,722,293 B |
| Total edge-delivered bytes | 18,419,387 B (~17.6 MiB) |
| Bytes served from edge cache (avoided Supabase origin egress) | **5,722,293 B (~5.46 MiB)** |
| Share of delivered bytes avoided at origin in this window | **31.07%** |

Caveat: this window includes synthetic verification requests (MISS/HIT probes,
403/404 probes, version tests), so it demonstrates the mechanism rather than
long-run organic savings. In steady state every repeat request inside TTL is a
cache hit with zero Supabase egress; for example a 350,694 B post image fetched
10 times costs 350,694 B origin egress instead of 3.5 MB (~90% reduction for
that asset). No Supabase plan or limits were changed.

To re-measure later, query the same two GraphQL datasets or inspect
`X-Media-Cache-Status`/`X-Media-Origin` response headers during a sample period.

## Rollback

1. **App-only rollback (fastest, no data change):** set
   `NEXT_PUBLIC_MEDIA_DISABLED=1` in Vercel production (or remove/override
   `NEXT_PUBLIC_MEDIA_ORIGIN=off`) and redeploy. The resolver immediately falls
   back to Supabase signed URLs; images keep working. Private buckets remain
   private; public buckets stay public unless separately reverted.
2. **Worker rollback:** remove/disable the `media.system101.network` Worker
   custom domain and delete or redeploy the previous version of
   `desystem-media` in Cloudflare (`wrangler deployments`/dashboard). This
   removes the `AAAA 100::` custom-domain record; existing root/www/wildcard
   records are untouched.
3. **Bucket visibility rollback (requires explicit approval):** set
   `public=false` on the five image buckets (inverse of
   `20261226_media_public_buckets.sql`). App code keeps working through signed
   URL fallback for those buckets, but previously public media URLs stop
   resolving. No files were moved/deleted.
4. **Docs / config:** update `.env.example`, README/MEMORY and this report if
   the system is retired.

## Files changed

- Worker: `workers/media/*` (source, tests, config, README, lockfile).
- App: `src/lib/media-url.ts`, `src/lib/media-signing.ts`, data/action call
  sites listed above, `.env.example`, `.gitignore`, `tsconfig.json` (exclude
  `workers` from Next TS project).
- Banner/overlay/sidebar follow-up: `src/components/profile/BannerSpiderWeb.tsx`,
  `src/sections/profile/ProfileBanner.tsx`, `src/components/profile/ProfileView.tsx`,
  `src/lib/media-url.ts`, `src/app/(main)/layout.tsx`,
  `src/components/navigation/DesktopSidebar.tsx`, `src/components/shell/AppSidebar.tsx`,
  `src/sections/profile/ProfilePage.tsx`, `src/sections/profile/ProfileSidebar.tsx`,
  `src/sections/settings/SettingsPage.tsx`, `src/sections/settings/SettingsSidebar.tsx`,
  `supabase/migrations/20261226_banner_upload_limit.sql`.
- Database/docs: `supabase/migrations/20261226_media_public_buckets.sql`,
  `supabase/schema.sql`, `docs/features/media-delivery.md`, `README.md`,
  `.opencode/memory/MEMORY.md`.
