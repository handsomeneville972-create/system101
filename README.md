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

Public marketing pages live under `(marketing)` and are indexable:

`/`, `/about`, `/contact`, `/how-it-works`, `/findem`, `/ebooku`, `/decourse`,
`/apps`, `/suggy`, `/privacy`, `/terms`.

Sign-in and sign-up live at `/auth/sign-in` and `/auth/sign-up` and are
`noindex`. Product areas use the sidebar shell under `(app)`. Protected routes
redirect to `/auth/sign-in?next=…` from `src/proxy.ts`.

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
