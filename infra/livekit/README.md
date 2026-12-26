# Self-hosted LiveKit deployment (LEGACY — NOT USED FOR PRODUCTION)

> **Architecture correction:** Production uses **LiveKit Cloud** managed WebRTC.
> Nothing in `infra/livekit/` is imported or required by the application. Do not
> deploy this stack to a VPS or configure Docker/Redis/Caddy/DNS/firewall ports
> for production. Files are retained for reference only and can be removed in a
> later cleanup after refs/dependencies are confirmed gone. See
> [`docs/features/group-calling.md`](../../docs/features/group-calling.md).

Single media stack for voice/video calling. Use Docker Compose on a Linux VPS
with a public IPv4 address. LiveKit Cloud is not used by this legacy stack.

## Files

- `docker-compose.yml` — LiveKit, Caddy (HTTPS/WSS), Prometheus, node-exporter,
  cAdvisor; optional Redis under the `distributed` profile.
- `docker-compose.distributed.yml` — Phase 3 override enabling Redis and the
  distributed config.
- `docker-compose.dev.yml` — localhost override exposing `ws://localhost:7880`.
- `livekit.yaml.example` / `livekit.distributed.yaml.example` /
  `livekit.local.yaml.example` — copy and replace placeholders.
- `Caddyfile` — automatic TLS and WSS reverse proxy to `livekit:7880`.
- `prometheus.yml` — scrape config for LiveKit, cAdvisor and node-exporter.
- `.env.example` — deployment variables. `.gitignore` excludes real configs.

## Phase 1 — single node setup

1. DNS: point `LIVEKIT_DOMAIN` (e.g. `livekit.example.com`) to the server IPv4.
   If using embedded TURN, also point `turn.example.com` at the same server.
2. Firewall / security group:

   | Port | Protocol | Purpose |
   | --- | --- | --- |
   | 80 | TCP | ACME HTTP challenge (Caddy) |
   | 443 | TCP/UDP | HTTPS + WSS signalling |
   | 7881 | TCP | LiveKit ICE/TCP fallback |
   | 50000–50100 | UDP | LiveKit media (WebRTC) |
   | 3478 | UDP | Optional embedded TURN |
   | 5349 | TCP | Optional TURN over TLS |
   | 9090, 9100, 8080, 6789 | TCP | Monitoring only — keep bound to localhost/private network |

   Do not expose `7880` publicly when Caddy is in front; Caddy proxies it.
3. Copy configs:
   ```bash
   cd infra/livekit
   cp livekit.yaml.example livekit.yaml
   cp .env.example .env
   ```
   Fill in `LIVEKIT_DOMAIN`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (same values
   as the Vercel/server env), and optionally TURN fields.
4. Start:
   ```bash
   docker compose up -d
   docker compose ps
   ```
   Verify: `docker compose logs -f livekit`, `curl -fsS https://$LIVEKIT_DOMAIN`.
5. Configure the LiveKit webhook URL to
   `https://<app-domain>/api/calls/webhook`. The backend verifies the webhook
   JWT/body hash with the API key/secret; no extra webhook secret is required.
6. App environment: `LIVEKIT_URL=wss://<LIVEKIT_DOMAIN>`, `LIVEKIT_API_KEY`,
   `LIVEKIT_API_SECRET`, `LIVEKIT_MAX_PARTICIPANTS`,
   `LIVEKIT_TOKEN_TTL_SECONDS`, `NEXT_PUBLIC_CALL_VIDEO_QUALITY`.

## TURN / restrictive networks

Enable the commented `turn` block in `livekit.yaml` (TLS cert/key paths mounted
into the container) and open ports 3478/udp and 5349/tcp. LiveKit's embedded
TURN is part of the single LiveKit infrastructure; do not add a separate TURN
proxy unless your cloud requires it. UDP media should be allowed first.

## Phase 2 — monitoring & capacity testing

Prometheus runs on `127.0.0.1:9090` (SSH tunnel or private dashboard). Metrics:

- LiveKit (`:6789/metrics`): rooms, participants, tracks, packet loss, jitter,
  RTT, bitrate and bandwidth estimates.
- cAdvisor (`:8080/metrics`) and node-exporter (`:9100/metrics`): container and
  host CPU, memory, filesystem and network utilization.
- Supabase `call_usage_metrics()` (service role only): total/active calls,
  active participants, participant minutes, total call minutes, average call
  seconds.

Cost/capacity indicators to track: total participant minutes, aggregate inbound
and outbound traffic, concurrent rooms, concurrent participants, average video
bitrate, CPU/memory and network utilization. Keep `LIVEKIT_MAX_PARTICIPANTS`
and `NEXT_PUBLIC_CALL_VIDEO_QUALITY` tuned to host capacity. Run load tests
with realistic group sizes before raising limits.

## Phase 3 — distributed LiveKit

When one node is saturated or you need high availability:

```bash
cd infra/livekit
cp livekit.distributed.yaml.example livekit.distributed.yaml
docker compose --profile distributed \
  -f docker-compose.yml -f docker-compose.distributed.yml up -d
```

Redis is enabled via the profile and persists to the `redis_data` volume. Run
multiple LiveKit nodes behind a regional load balancer; every node must share
the same API key/secret and Redis address. LiveKit handles room placement in
Redis. Keep the app's token endpoint and webhook URL unchanged.

## Phase 4 — regional media

Deploy additional regional LiveKit stacks based on measured user locations.
Route clients to the nearest region in the token endpoint (per-region
`LIVEKIT_URL`/keys), keep Supabase as the single source of truth for calls and
history, and use per-region Prometheus dashboards. Do not add regions before
metrics show latency or capacity need.

## Health checks & logging

- Compose defines health checks for LiveKit, Caddy, Redis, Prometheus and the
  exporters; `depends_on` waits for readiness.
- Docker `json-file` logging is capped at 20 MB × 5 files for LiveKit/Caddy and
  smaller caps for monitoring/Redis. Ship logs to your platform log drain if
  needed.

## Backup & recovery

- **Supabase:** enable daily backups + PITR for `calls`, `call_participants`,
  `call_webhook_events` and conversation messages. Back up the same schema and
  restore with Supabase tooling.
- **LiveKit:** media nodes are stateless (no recordings are stored by this
  feature). Back up `livekit.yaml`, `livekit.distributed.yaml`, Caddy data
  volume (`caddy_data`) and `.env` in a secrets manager.
- **Redis:** AOF is enabled; snapshot `redis_data` if you need call placement
  continuity. Redis loss only affects active routing metadata; live calls
  reconnect.
- **Recovery drill:** restore Supabase, recreate the compose stack with the
  saved configs, point DNS at the new host, update `LIVEKIT_URL` in Vercel, and
  redeploy. Clients fetch a fresh short-lived token from `/api/calls/token`.
