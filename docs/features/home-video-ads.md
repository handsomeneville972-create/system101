# Home feed video ads — implementation plan

## Goal
Let advertisers buy a clearly labelled **video promotion in the Home feed** alongside the existing promoted App cards in the Apps directory. Ads are the only paid promotion on De'System. Basic members see ads; Pro and Plus are ad-free. Ads never appear in DMs, group chats or Rooms.

## Scope
- **Placement:** reuse `app_ad_campaigns` with two placements: `in-list` (Apps directory card) and `home-video` (Home feed video card). A campaign is purchased for one placement.
- **Tiers & billing:** reuse Silver ($2,940 KES/mo), Gold ($5,940 KES/mo), Platinum ($11,940 KES/mo) and monthly/yearly Paystack checkout + prepaid extensions.
- **Advertiser UI:** in Apps → Advertise and Settings → Ads, choose placement, add a valid `https://` video URL when choosing Home feed video, with live preview/clear disclosure. Existing campaigns show their placement.
- **Checkout & activation:** `/api/checkout/app-ad` validates placement/video URL, stores `placements` + `video_url`, and creates the pending campaign/payment. The signed Paystack webhook activates/renews campaigns as today; revalidates `/home` in addition to `/apps` and `/settings`.
- **Delivery:** Home server loader checks `ad_free`; when false it selects active `home-video` campaigns weighted by tier with the daily seed, and passes the selected ad to desktop and mobile Home. HomeCards play muted inline preview (`playsInline`, `muted`, loop), pause off-screen, can be opened/clicked to the destination, and include a Sponsored label.
- **Tracking:** `/api/apps/ads` accepts `placement` `in-list` or `home-video`, validates the campaign placement, dedupes impressions/clicks per campaign/placement/day, and records into `app_ad_events`. Home card sends impression when in view and click on CTA.
- **Moderation/safety:** campaign status pause/expire hides it immediately from Home; advertiser controls pause/resume/extend in Settings; video URLs must be HTTPS and no credentials.

## Data
- `app_ad_campaigns.video_url text` nullable, required when `placements` contains `home-video`.
- constraint: placements subset of `{in-list, home-video}`, cardinality 1–2.
- RLS unchanged (owner read; service role writes). Events table unchanged.

## QA plan
- SQL constraint validation + live migration idempotency.
- Checkout API rejects missing/non-HTTPS video URL for `home-video`, accepts valid URL, stores placement/video.
- Signed webhook activates campaign and `/home` shows it for Basic only; Pro/Plus `ad_free` hides it.
- Home card impression/click event persisted with `placement='home-video'`.
- Pause hides ad; extension keeps placement/video; Ads directory still shows only `in-list`.
- Desktop + mobile rendering, reduced-motion (no autoplay), no console errors, no horizontal overflow.

## Implementation status
- Implemented: migration `supabase/migrations/20261231_home_video_ads.sql` (applied live), `HomeVideoAdCard`, Home server selection with `ad_free` gating, placement/video validation in `/api/checkout/app-ad`, placement tracking in `/api/apps/ads`, Advertise placement tabs + video preview, and Settings campaign placement display.
- Verified: Basic Home renders a labelled video card and Autoplays muted only while in view; reduced-motion keeps it paused; Pro/Plus hide it; pause hides it; impressions/clicks persist with `placement='home-video'`; Apps directory still serves only `in-list`; desktop/mobile no horizontal overflow; production build green.
