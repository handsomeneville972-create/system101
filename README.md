# De\`System

Find your people. Build. Grow. De\`System is a members' network of small,
member-run rooms for builders, with a member ebook library, free courses and an
app directory. A project of C. Levi Company.

- Production: https://system101.network
- Setup & deployment: [docs/setup/deploy.md](docs/setup/deploy.md)
- Feature briefs: [docs/features](docs/features)
- Database schema: [supabase/schema.sql](supabase/schema.sql)

## Getting started

```bash
npm install
cp .env.example .env.local   # fill Supabase + Paystack keys
npm run dev
```

Open http://localhost:3000.

## Routes

`/` is the login-first home: it renders the auth card (`src/app/page.tsx`) and
sends a signed-in member to `/home`.

Public, indexable pages live under `(marketing)` or beside the login shell:

`/about`, `/contact`, `/how-it-works`, `/findem`, `/ebooku`, `/decourse`,
`/apps`, `/suggy`, `/privacy`, `/terms`.

Sign-in and sign-up live at `/auth/sign-in` and `/auth/sign-up` and are
`noindex`. Product areas use the sidebar shell under `(app)`. Protected routes
redirect to `/auth/sign-in?next=…` from `src/proxy.ts`.

SEO resources: `/robots.txt` (`src/app/robots.ts`), `/sitemap.xml`
(`src/app/sitemap.ts`), `/llms.txt` and `/llms-full.txt` (route handlers in
`src/app/llms*.txt/route.ts`, plain text for AI agents). One JSON-LD `@graph`
(WebSite, Organization, WebApplication/SoftwareApplication) lives in
`src/lib/structured-data.ts`.

## Commands

```bash
npm run dev      # dev server
npm run build    # production build (set NEXT_PUBLIC_SITE_URL first)
npm run lint     # eslint
npx tsc --noEmit # typecheck
```

## Brand assets

`scripts/generate-brand-assets.py` regenerates `public/favicon.ico`,
`favicon-16/32/48.png`, `icon-192.png`, `icon-512.png`,
`icon-maskable-512.png`, `apple-touch-icon.png` and `og-image.png` from
`public/logo.png`. The script is idempotent and reads the brand name, tagline
and domain from `src/lib/site.ts`. Run it from the repo root with Python 3 and
Pillow (`python -m pip install Pillow`).

Brand constants (name, legal name, canonical URL, description, support email)
live in `src/lib/site.ts`. Page metadata helpers live in `src/lib/seo.ts`, and
JSON-LD builders in `src/lib/structured-data.ts`.

## Public URLs

All public link building lives in `src/lib/urls.ts`. Share buttons, copy-link
actions, canonical tags and the sitemap use it, so no component builds its own
URL. The origin comes from `NEXT_PUBLIC_SITE_URL` and falls back to
`https://system101.network`.

| Resource | Canonical URL | Legacy URL |
| --- | --- | --- |
| Profile | `/@username` | `/u/<id>` and `/u/<username>` redirect (308) |
| App listing | `/apps/<slug>` | `/apps/<uuid>` redirects (308) |
| Room | `/groups/<slug>` | none |
| Ebook | `/ebooku/<id>` | none |
| Course | `/decourse/<id>` | none |

Profile handles are lowercase, 3–20 characters, letters, numbers and
underscores. Reserved words cover the public URL space (`login`, `register`,
`support`, `settings`, `api`, `about`, `post`, `product`, `company`, `listing`,
and others). A username change keeps the old handle as an alias in
`public.username_aliases`; the proxy sends the old link to the current handle
with a 308 and refuses the name to other members. Apply
`supabase/migrations/20261219_public_identities.sql` to enable aliases and the
extended reserved list. Without it, current usernames still resolve.

Internal ids stay in the database. They are never required in a shared link.
Signed storage URLs stay private and short-lived; share the resource page
instead.
