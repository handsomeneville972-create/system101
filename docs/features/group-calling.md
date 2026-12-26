# Group & Direct Calling (LiveKit Cloud)

Calling uses **LiveKit Cloud** managed WebRTC media infrastructure. The app does
not self-host LiveKit, and production does not require a VPS, Docker Compose,
Redis, Caddy, custom DNS, or firewall port changes. Supabase remains the source
of truth for authentication, users, conversations, group membership,
permissions, call records and call history.

## Architecture

- **Application/backend:** Vercel hosts the Next.js app and server endpoints.
- **Identity & data:** Supabase Auth/session cookies authenticate users;
  Supabase Postgres stores conversations, memberships, `calls`,
  `call_participants`, `call_webhook_events` and call history (`call` timeline
  messages).
- **Media:** LiveKit Cloud manages rooms, signalling, TURN and WebRTC media.
  Browser and future native clients connect directly to the LiveKit Cloud URL
  returned by the backend.
- **Credentials:** server-only Vercel environment variables:
  `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. The API secret is
  used only by trusted server code and is never exposed to the browser or
  prefixed with `NEXT_PUBLIC_`.

## Backend endpoints

- **`POST /api/calls/token`**: requires the signed-in Supabase user, validates
  the call id and status, requires the user to be a `joined` call participant
  and an active member of the call's conversation, then creates a short-lived
  LiveKit Cloud access token scoped to that room identity. Moderator/admin
  participants receive room-admin grants; regular participants do not. The
  response returns only the participant token, LiveKit Cloud URL, room name,
  expiry and call metadata with `Cache-Control: no-store`.
- **`POST /api/calls/webhook`**: verifies LiveKit Cloud webhook JWT signatures
  and body hashes with the same API key/secret via `WebhookReceiver`; stores
  events idempotently in `call_webhook_events`; reconciles participant/room
  status and finalizes ended calls.
- **Room names & identities:** room names are generated server-side when the
  call row is created; participant identity is the authenticated Supabase user
  id. Client input cannot choose an arbitrary room or identity.
- **RoomService lifecycle:** `RoomServiceClient` uses the LiveKit Cloud HTTPS
  host derived from `LIVEKIT_URL` for room creation, moderator removal and room
  deletion. Room auto-creation on first join remains a fallback.

## Permissions & lifecycle

- Direct calls are allowed only for the two conversation participants.
- Group calls use the existing `group_members` table: all members can start or
  join an ongoing call, and only group members can be invited. Founder/admins
  and the call initiator are moderators (can remove participants / end for all).
- One live call per conversation. Invitations accept/decline individually.
- The call stays active while any joined participant remains; the initiator
  leaving a group call does **not** end it. Direct calls end when either side
  leaves. Empty calls finalize automatically.
- Finalized calls write one `call` history message with outcome/duration; the
  timeline card shows incoming/outgoing/missed/declined/group outcomes and a
  callback button.

## Media behavior

- Audio-first join: room connects with mic first, then camera for video calls.
- Simulcast + Dynacast + Adaptive Stream enabled in `RoomOptions`.
- Selective video subscriptions: audio tracks subscribe for everyone; remote
  camera tracks subscribe only for visible tiles (active speakers first,
  bounded by viewport), screen share subscribes when active.
- Optional, genuinely referenced settings:
  - `NEXT_PUBLIC_CALL_VIDEO_QUALITY` (`360p|540p|720p|1080p`, default `720p`)
    is read by `ActiveCallOverlay` and `CallRoomStage`.
  - `LIVEKIT_MAX_PARTICIPANTS` (default 16, capped 100) is enforced by call
    join validation and room creation.
  - `LIVEKIT_TOKEN_TTL_SECONDS` (default 300, 30-3600) sets token expiry.
- Local tracks are unpublished/stopped on leave/unmount and on page leave.
- Speaker output selection, front/rear camera switching (mobile when multiple
  video inputs), screen sharing, fullscreen, PiP dragging, active speaker
  emphasis, participant panel and connection-quality display are included.
- Reconnection and network-quality handling use the LiveKit client SDK
  (`LiveKitRoom` / `livekit-client`) with Supabase Realtime call-state
  reconciliation and polling fallback.

## Environment variables (Vercel)

Required for calling in Production/Preview/Development:

```env
LIVEKIT_URL=wss://<your-livekit-cloud-project>.livekit.cloud
LIVEKIT_API_KEY=<LiveKit Cloud API key>
LIVEKIT_API_SECRET=<LiveKit Cloud API secret>
```

Optional (only if the defaults need changing; both are referenced in code):

```env
LIVEKIT_MAX_PARTICIPANTS=16
LIVEKIT_TOKEN_TTL_SECONDS=300
NEXT_PUBLIC_CALL_VIDEO_QUALITY=720p
```

Never commit real credentials and never prefix `LIVEKIT_API_SECRET` with
`NEXT_PUBLIC_`. Empty placeholders live in `.env.example`.

## LiveKit Cloud project setup

1. Use the existing LiveKit Cloud project; obtain its WebSocket URL and API
   key/secret from the LiveKit Cloud dashboard.
2. In Vercel → Project → Settings → Environment Variables, add
   `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` for
   Production/Preview/Development (and optional quality/limit values if
   needed).
3. In the LiveKit Cloud dashboard, configure the project webhook URL to
   `https://system101.network/api/calls/webhook` (use the preview URL if
   testing preview deployments). No extra webhook secret is needed: the
   backend verifies the webhook JWT with the API key/secret.
4. Redeploy the Vercel production app after setting/changing the variables.
5. Local development uses a LiveKit Cloud project (`ws`/`wss` URL) in
   `.env.local`; no local Docker/LiveKit server is required.

## Final deployment checklist

1. LiveKit Cloud project created.
2. LiveKit Cloud URL and API credentials obtained.
3. Vercel environment variables configured (`LIVEKIT_URL`,
   `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`).
4. Vercel application redeployed.
5. Backend token-generation endpoints verified (authenticated participant
   gets a short-lived room-scoped token; non-members/unjoined users are
   rejected).
6. Real one-to-one and group media calls tested (voice/video, mic/camera
   permissions, mute/camera controls, participant join/leave, reconnection
   after network interruption, cross-device/mobile browser).

**Do not deploy `infra/livekit/` for production.** Those files are legacy
self-hosted LiveKit scaffolding retained only for reference; the running
application does not import or require them. Do not rent a VPS, run Docker
Compose/Redis/Caddy, open media-server firewall ports, or create LiveKit DNS
records for this architecture.
