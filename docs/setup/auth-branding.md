# Authentication branding setup

This page lists the settings that keep the application brand visible during
Google sign-in and email sign-in. Some of these settings live only in the
Google Cloud Console, the Supabase Dashboard or the DNS provider. The code
cannot set them.

Project: **De\`System** · site: `https://system101.network` · Supabase project
ref: `geqyrbpdxlqhicoytgrq`.

## 1. Why the Supabase project name appears

Three different layers are involved. They are separate settings.

| Layer | Where it comes from | How to brand it |
| --- | --- | --- |
| Google account chooser and consent screen | Google Cloud OAuth consent screen (app name, logo, support email, privacy/terms links) | Google Cloud Console, section 2 |
| Address the browser shows on the way back | Supabase Auth host, default `geqyrbpdxlqhicoytgrq.supabase.co` | Supabase custom domain, section 3 |
| Emails (confirm, recovery, magic link) | Supabase Auth email templates and SMTP sender | Supabase Dashboard, section 5 |

The app stores nothing that can change these three. Only the callback URL and
the Supabase endpoint are controlled by this repository.

## 2. Google Cloud Console — OAuth consent screen

Location: **Google Cloud Console → APIs & Services → OAuth consent screen**.

Use the existing OAuth client. Do not create a second provider.

| Field | Value |
| --- | --- |
| App name | `De\`System` |
| User support email | `support@system101.network` (the value in `src/lib/site.ts`) |
| App logo | `public/icon-512.png` (512 × 512, under Google's 1 MB limit) |
| Application homepage | `https://system101.network` |
| Privacy policy URL | `https://system101.network/privacy` |
| Terms of service URL | `https://system101.network/terms` |
| Authorized domains | `system101.network` |
| Developer contact email | an address the owner reads |

Notes:

- `geqyrbpdxlqhicoytgrq.supabase.co` is **not** an authorized domain. Only the
  app domain goes here.
- Publishing status and verification are controlled by Google. The owner must
  check the current status. Do not claim the app is verified.

Location: **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0
Client IDs → (web client)**.

| Field | Value |
| --- | --- |
| Authorized JavaScript origins | `https://system101.network` |
| | `https://www.system101.network` (only if `www` is served) |
| | `http://localhost:3000` (development only) |
| Authorized redirect URIs | `https://geqyrbpdxlqhicoytgrq.supabase.co/auth/v1/callback` |
| | `http://localhost:54321/auth/v1/callback` (only if local Supabase is used) |
| | `https://auth.system101.network/auth/v1/callback` (add after section 3 is active) |

The Google client redirects to the Supabase Auth callback, not to the app. The
app callback is `/auth/callback` and is already allowlisted in Supabase.

Do not add wildcards such as `https://*.vercel.app/**`. Add exact URLs only.

Copy the client ID and client secret from this screen into **Supabase Dashboard
→ Authentication → Providers → Google**. Keep the secret in that dashboard only.
Never put it in the repository, in chat, or in a `NEXT_PUBLIC_` variable.

## 3. Supabase custom auth domain (paid feature)

Supabase custom domains require a **paid plan** (Pro or above). The free plan
does not include this feature. Check the current plan before starting. If the
plan is free, stop here. Sign-in works on the default host until the owner
approves the upgrade.

Location: **Supabase Dashboard → Project Settings → Custom Domains**.

1. Choose the subdomain `auth.system101.network`.
2. Supabase shows the DNS target for that project. It is usually
   `geqyrbpdxlqhicoytgrq.supabase.co`. Use the exact value shown in the
   dashboard, not this document.
3. Create one DNS record at the domain host:

   | Type | Name | Value | TTL |
   | --- | --- | --- | --- |
   | CNAME | `auth` | target shown by Supabase (for example `geqyrbpdxlqhicoytgrq.supabase.co`) | 300 |

   If the DNS provider does not accept a CNAME at `auth`, use the flattened or
   ALIAS record that the provider offers.
4. Wait for Supabase to verify ownership and to issue the TLS certificate. The
   dashboard shows the activation state. This can take minutes to hours.
5. Confirm the endpoint answers before changing the app:

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' https://auth.system101.network/auth/v1/health
   ```

   A 200 means the domain is live. Do not change the app before this check.

### Activation steps (only after the health check passes)

1. Add `https://auth.system101.network/auth/v1/callback` to the Google OAuth
   client's authorized redirect URIs.
2. In **Supabase → Authentication → URL Configuration**, keep the Site URL and
   the existing redirect URLs, and add the same app URLs on the new host only if
   Supabase asks for them. The app callback stays
   `https://system101.network/auth/callback`.
3. In Vercel, set `NEXT_PUBLIC_SUPABASE_URL=https://auth.system101.network` for
   Production (and Preview if used). Keep the same publishable/anon key.
4. Redeploy. `NEXT_PUBLIC_*` values are inlined at build time.
5. The database host does not change. Only the Auth/API host changes. The
   project ref, database, RLS policies and data stay the same.
6. Cookie names are built from the project ref, which does not change, so
   existing sessions are expected to continue. This has not been verified in
   this environment. Test one signed-in session and one refresh after the
   switch. Keep the old value ready to roll back.

### Rollback

Set `NEXT_PUBLIC_SUPABASE_URL` back to
`https://geqyrbpdxlqhicoytgrq.supabase.co` and redeploy. Keep the old Google
redirect URI in place so the rollback works without another dashboard change.

## 4. Supabase URL configuration

Location: **Supabase Dashboard → Authentication → URL Configuration**.

| Field | Value |
| --- | --- |
| Site URL | `https://system101.network` |
| Redirect URLs | `https://system101.network/auth/callback` |
| | `https://www.system101.network/auth/callback` (only if `www` is served) |
| | `http://localhost:3000/auth/callback` (development) |

Exact strings only, no trailing slash, no wildcard. The app validates `next`
again on the server (`src/lib/auth-utils.ts` and the callback route), so a
tampered `next` cannot leave the site.

The callback route is `src/app/(app)/auth/callback/route.ts`. It exchanges the
PKCE code, then sends a completed profile to `/home` and a new user to
`/onboarding`. Magic links, recovery links and Google all use it through
`src/lib/auth-urls.ts`.

## 5. Email authentication branding

Location: **Supabase Dashboard → Authentication → Email Templates**.

Replace each template body with the branded version in
`docs/auth/email-templates.md`. Set the subjects there too.

Location: **Supabase Dashboard → Authentication → Email → SMTP Settings**.

| Field | Value |
| --- | --- |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | Resend API key |
| Sender email | `noreply@system101.network` |
| Sender name | `De\`System` |

The sender address only works after the domain is verified at the email
provider and the SPF, DKIM and DMARC records are published. Until then, do not
claim that a branded sender is active. Supabase's built-in sender also has a
low rate limit.

## 6. Verification after any change

1. Sign in with Google as an existing member. The account chooser and consent
   screen show `De\`System`, not the Supabase project name.
2. Sign in with Google as a new user. The callback sends the user to
   `/onboarding`, and a profile row exists with a username.
3. The browser address after Google contains `system101.network`, not
   `supabase.co` (after section 3).
4. Reload a signed-in page. The session survives.
5. Sign in with email and password, register, request a recovery link, use a
   magic link, then sign out. All five flows still work.
6. Check the confirmation and recovery emails: the subject, logo and links use
   the app brand.
7. Confirm no signed URL, token, service key or client secret appears in a page,
   a link or a log.

## 7. Security rules

- The Google client secret and the Supabase secret key stay in dashboards and
  server environment variables. They are never committed.
- No wildcard redirect URL is added to Google or Supabase.
- PKCE stays enabled. Do not disable code exchange to fix branding.
- RLS policies and the database host are untouched by this work.
