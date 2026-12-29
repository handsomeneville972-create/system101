# Branded Supabase email templates

Paste each subject and body into **Supabase Dashboard → Authentication → Email
Templates**. The code cannot apply these templates. Keep the Supabase variables
(`{{ .ConfirmationURL }}`, `{{ .Email }}`, `{{ .SiteURL }}`) as written.

Send from `noreply@system101.network` only after the domain is verified with the
email provider and SPF, DKIM and DMARC are published.

Brand: `De\`System` · site `https://system101.network` · support
`support@system101.network` · logo `https://system101.network/icon-512.png`.

## Confirm signup

Subject: `Confirm your De\`System account`

```html
<div style="background:#000;color:#e4e4e7;font-family:Arial,Helvetica,sans-serif;padding:32px">
  <img src="https://system101.network/icon-512.png" width="56" height="56" alt="De`System" style="border-radius:12px" />
  <h1 style="font-size:22px;margin:20px 0 8px;color:#fff">Confirm your email</h1>
  <p style="font-size:14px;line-height:22px;color:#a1a1aa;margin:0 0 20px">
    Confirm {{ .Email }} to finish creating your De`System account.
  </p>
  <p style="margin:0 0 24px">
    <a href="{{ .ConfirmationURL }}" style="background:#fff;color:#000;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px;font-weight:bold">Confirm email</a>
  </p>
  <p style="font-size:12px;line-height:20px;color:#71717a;margin:0">
    The link expires in one hour. If you did not create an account, ignore this email.
  </p>
  <p style="font-size:12px;line-height:20px;color:#71717a;margin:16px 0 0">
    De`System · A members' network for builders who ship
  </p>
</div>
```

## Magic link

Subject: `Your De\`System sign-in link`

```html
<div style="background:#000;color:#e4e4e7;font-family:Arial,Helvetica,sans-serif;padding:32px">
  <img src="https://system101.network/icon-512.png" width="56" height="56" alt="De`System" style="border-radius:12px" />
  <h1 style="font-size:22px;margin:20px 0 8px;color:#fff">Sign in to De`System</h1>
  <p style="font-size:14px;line-height:22px;color:#a1a1aa;margin:0 0 20px">
    Use the button below to sign in as {{ .Email }}. Open it on this device.
  </p>
  <p style="margin:0 0 24px">
    <a href="{{ .ConfirmationURL }}" style="background:#fff;color:#000;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px;font-weight:bold">Sign in</a>
  </p>
  <p style="font-size:12px;line-height:20px;color:#71717a;margin:0">
    The link works once and expires shortly. Request a new one if it has gone stale.
  </p>
</div>
```

## Recovery

Subject: `Reset your De\`System password`

```html
<div style="background:#000;color:#e4e4e7;font-family:Arial,Helvetica,sans-serif;padding:32px">
  <img src="https://system101.network/icon-512.png" width="56" height="56" alt="De`System" style="border-radius:12px" />
  <h1 style="font-size:22px;margin:20px 0 8px;color:#fff">Reset your password</h1>
  <p style="font-size:14px;line-height:22px;color:#a1a1aa;margin:0 0 20px">
    We received a request to reset the password for {{ .Email }}.
  </p>
  <p style="margin:0 0 24px">
    <a href="{{ .ConfirmationURL }}" style="background:#fff;color:#000;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px;font-weight:bold">Choose a new password</a>
  </p>
  <p style="font-size:12px;line-height:20px;color:#71717a;margin:0">
    If you did not ask for this, ignore the email. Your password stays the same.
  </p>
</div>
```

## Change email address

Subject: `Confirm your new De\`System email`

```html
<div style="background:#000;color:#e4e4e7;font-family:Arial,Helvetica,sans-serif;padding:32px">
  <img src="https://system101.network/icon-512.png" width="56" height="56" alt="De`System" style="border-radius:12px" />
  <h1 style="font-size:22px;margin:20px 0 8px;color:#fff">Confirm your new email</h1>
  <p style="font-size:14px;line-height:22px;color:#a1a1aa;margin:0 0 20px">
    Confirm {{ .Email }} as the new address for your De`System account.
  </p>
  <p style="margin:0 0 24px">
    <a href="{{ .ConfirmationURL }}" style="background:#fff;color:#000;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px;font-weight:bold">Confirm new email</a>
  </p>
  <p style="font-size:12px;line-height:20px;color:#71717a;margin:0">
    Until you confirm, the old address stays active.
  </p>
</div>
```

Keep the existing email redirect URLs: they point at
`https://system101.network/auth/callback?next=...`, built by
`src/lib/auth-urls.ts`.
