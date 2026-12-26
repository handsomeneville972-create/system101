# Group & Direct Calling (Self-Hosted LiveKit)

Calling runs on a **self-hosted LiveKit server** (single media infrastructure; no
LiveKit Cloud, mediasoup or Jitsi). Supabase remains the source of truth for
authentication, conversations, group membership, permissions, call records and
call history. Redis is used only when LiveKit is scaled across multiple media
nodes.

## Architecture

- **Media server:** LiveKit Server behind Caddy for HTTPS/WSS, with UDP media,
  optional embedded TURN, Prometheus metrics and Docker log rotation
  (`infra/livekit/`).
- **Auth:** Supabase session cookies. `POST /api/calls/token` verifies the
  signed-in user, call status and joined participant row, then signs a
  short-lived LiveKit token (`LIVEKIT_TOKEN_TTL_SECONDS`, default 300s) with
  room-scoped publish/subscribe grants. `LIVEKIT_API_SECRET` never reaches the
  browser.
- **Webhooks:** `POST /api/calls/webhook` verifies the LiveKit JWT signature and
  body SHA-256 using `WebhookReceiver`, stores every event in
  `call_webhook_events` with a unique event id (idempotent), and reconciles
  participant/room state.
- **Database:** `calls`, `call_participants`, `call_webhook_events` plus a new
  `call` message kind in the existing `messages` timeline. No duplicate group
  or conversation tables.
- **Realtime:** Supabase Realtime publishes `calls` and `call_participants` rows
  (RLS filtered to conversation members) to drive incoming-call overlays and
  live call state. A fallback poll reconciles missed events.
- **Clients:** `CallProvider` in `(main)/layout.tsx` owns call state globally so
  calls stay alive while navigating. One-to-one and group calls use the same
  backend actions and UI. The shared protocol in `src/lib/calls.ts` is kept
  free of web-only assumptions for reuse by a future LiveKit React Native app;
  native apps would use the same Supabase-auth token endpoint and actions with
  native call notifications.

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
- Configurable quality via `NEXT_PUBLIC_CALL_VIDEO_QUALITY` (`360p|540p|720p|1080p`)
  and participant limit via `LIVEKIT_MAX_PARTICIPANTS` (default 16, capped 100).
- Local tracks are unpublished/stopped on leave/unmount and on page leave.
- Speaker output selection, front/rear camera switching (mobile when multiple
  video inputs), screen sharing, fullscreen, PiP dragging, active speaker
  emphasis, participant panel and connection-quality display are included.

## Environment

Backend (Vercel / server environment):

```env
LIVEKIT_URL=wss://livekit.your-domain.com
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...
LIVEKIT_MAX_PARTICIPANTS=16
LIVEKIT_TOKEN_TTL_SECONDS=300
NEXT_PUBLIC_CALL_VIDEO_QUALITY=720p
```

Use the exact same API key/secret in `infra/livekit/livekit.yaml`. Empty
placeholders live in `.env.example`. Never commit real credentials and never
prefix the secret with `NEXT_PUBLIC_`.

## Local development

1. Copy `infra/livekit/livekit.local.yaml.example` to
   `infra/livekit/livekit.local.yaml`, then run:
   `docker compose -f infra/livekit/docker-compose.yml -f infra/livekit/docker-compose.dev.yml up livekit`.
   This exposes `ws://localhost:7880` with `use_external_ip: false`.
2. Set `LIVEKIT_URL=ws://localhost:7880`, `LIVEKIT_API_KEY` and
   `LIVEKIT_API_SECRET` in `.env.local` (matching the local config), then
   restart `npm run dev`.
3. Configure the LiveKit webhook to `https://<app-domain>/api/calls/webhook`.

## Deployment, scaling, monitoring & backups

See [`infra/livekit/README.md`](../../infra/livekit/README.md) for Docker
deployment, TLS/UDP/TURN/firewall setup, health checks, Redis distributed mode,
prometheus metrics, backup/recovery, cost metrics and the Phase 1–4 scaling
roadmap.
