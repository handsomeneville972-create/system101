# De\`System media Worker

First-party Cloudflare Worker that proxies allowlisted public Supabase Storage
image buckets at `https://media.system101.network`.

Supabase Storage stays the origin and upload target. New uploads still go
directly to Supabase from the app.

## Routes

```
GET|HEAD https://media.system101.network/{bucket}/{owner}/{file}.{ext}
```

- Allowed buckets: `avatars`, `post-media`, `app-icons`, `app-screenshots`,
  `ebook-covers`.
- Private buckets (`chat`, `ebook-files`, `course-files`) are rejected in the
  Worker even if `ALLOWED_BUCKETS` is misconfigured.
- Only plain image object paths with 2-8 segments and an image extension
  (`jpg`, `jpeg`, `png`, `webp`, `gif`, `avif`) are accepted.
- GET and HEAD only; every other method returns `405` with `Allow: GET, HEAD`.
- The origin is a fixed deployment variable. Request host, query parameters
  and headers can never change the origin (no open proxy/SSRF).

## Files

- `wrangler.toml` — Worker name, custom domain route, origin and allowlist.
- `src/index.ts` — fetch handler, cache lookup/put, origin fetch, error mapping.
- `src/media.ts` — path/query validation, origin URL builder, cache policy,
  response header allowlist, diagnostics.
- `src/media.test.ts` — unit tests for validation, cache keys and query rules.

## Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `SUPABASE_ORIGIN` | `wrangler.toml` `[vars]` | Fixed Supabase project origin. Must be a bare HTTPS origin with no path. |
| `ALLOWED_BUCKETS` | `wrangler.toml` `[vars]` | Comma-separated subset of the five public image buckets. |
| `CACHE_VERSION` | `wrangler.toml` `[vars]` | Bump to invalidate every edge cache entry. |
| `ORIGIN_TIMEOUT_MS` | `wrangler.toml` `[vars]` | Origin fetch timeout (1000-30000 ms, default 10000). |
| `CLOUDFLARE_API_TOKEN` | local/deploy env only | Scoped Cloudflare PAT with Account Workers Scripts:Edit, Zone Workers Routes:Edit and Zone DNS:Edit. Never stored in the Worker. |

No Supabase keys, cookies or secrets are copied into the Worker runtime. The
Worker only fetches public URLs.

## Commands

Run from `workers/media`:

```bash
npm install
npm run typecheck
npm test
npm run dev
npm run deploy
```

Deployment requires `CLOUDFLARE_API_TOKEN` in the shell environment (the token
must not be committed). The config uses a Worker Custom Domain; Cloudflare
creates the DNS record and certificate for `media.system101.network` itself.
Existing root, `www`, wildcard and Vercel records are not edited.

## Cache policy

- Cache key: canonical `GET` request built only from the validated bucket/path,
  sorted transformation/version query parameters and `__media_v=CACHE_VERSION`.
  Cookies, auth headers and tracking parameters (`utm_*`, `fbclid`, etc.) never
  enter the cache key.
- UUID-named uploads (new avatars, banners, posts, app assets, ebook covers):
  `Cache-Control: public, max-age=31536000, s-maxage=31536000, immutable`.
- Other same-path replaceable image paths:
  `Cache-Control: public, max-age=300, s-maxage=3600`.
- Only successful `200` image responses with an allowlisted image content type
  are cached. Origin `Set-Cookie` headers (for example Supabase's Cloudflare
  bot-management cookie) are stripped by the header allowlist and never
  forwarded or cached. 4xx/5xx/timeouts return `Cache-Control: no-store` and
  are not written to cache.
- Browser/edge CORS is enabled (`Access-Control-Allow-Origin: *`) with
  diagnostics exposed through `Access-Control-Expose-Headers`.

### Invalidation / replacement

- Avatars, banners, home post media, app icons/screenshots and ebook covers use
  unique UUID paths per upload. Replacing an asset writes a new path, so the
  new URL is a natural cache bust; old files are deleted from Storage and stop
  being referenced by the app.
- Legacy same-path assets expire from cache after `s-maxage=3600` (browser 300 s).
- For immediate global purge, use Cloudflare cache purge for the URL(s) or bump
  `CACHE_VERSION` and redeploy (invalidates all media URLs at once).
- Deleted objects may remain at the edge until TTL expiry or purge; delete flows
  should purge the old URL if immediate removal from edge caches is required.

### Transformations

Image transformation parameters (`width`, `height`, `quality`, `resize`,
`format`, `gravity`) are validated, forwarded to Supabase's
`/storage/v1/render/image/public/...` endpoint, and included in the cache key.
Supabase image transformations are a plan-dependent feature; on a project where
they are not enabled the origin returns `403`, which the Worker passes through
as a non-cached `403`. The app does not add transformation parameters.

## Diagnostics headers

Responses include `X-Media-Cache-Status` (`HIT`/`MISS`/`BYPASS`),
`X-Media-Origin` (`edge-cache`/`supabase`/`none`), `X-Media-Origin-Status`,
`X-Media-Bucket`, `X-Media-Versioned`, `X-Media-Transform`, plus sanitized
`Content-Type`, `Content-Length`, `Cache-Control`, `ETag`, `Last-Modified`
and `Accept-Ranges` from origin. Upstream headers such as `Set-Cookie` or CORS
are not copied.

## Security summary

- Allowlisted buckets only, enforced in code and config.
- Fixed HTTPS origin; rejects redirects (`manual` redirect handling), non-image
  content types, malformed/encoded traversal, backslashes, NUL and dotfiles;
  strips origin `Set-Cookie` and never forwards it.
- Rejects duplicate/unknown query parameters and arbitrary URLs/query keys.
- Request methods limited to GET/HEAD.
- No credentials in Worker code/config; no user data or request headers
  forwarded to origin beyond a fixed `Accept` and `User-Agent`.
- Errors are JSON with `no-store` and do not leak upstream bodies.

## Rollback

1. App-only rollback: set `NEXT_PUBLIC_MEDIA_DISABLED=1` in Vercel and redeploy
   (or remove `NEXT_PUBLIC_MEDIA_ORIGIN`/set it to `off`). The resolver falls
   back to Supabase signed URLs; storage stays public but images are delivered
   through Supabase again.
2. Worker rollback: disable/remove the Worker Custom Domain and delete the
   `desystem-media` Worker in Cloudflare, or redeploy the previous version.
3. Bucket rollback (only if explicitly approved): set `public=false` on the five
   image buckets. Existing app code keeps working through signed URL fallback,
   but old public media URLs stop resolving. No files were moved or deleted.
