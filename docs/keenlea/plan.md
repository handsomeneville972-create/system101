# Keenlea — Phased Plan (Phase 0–7)

Owners are role-based as directed in the brief: Product Design, Frontend,
Local-AI Infrastructure, Security Architecture, UX. Status labels follow the
operator contract. Dates are 2026-12-29 (implementation session).

## Phase 0 — Repository audit

Owner: Security Architecture + Frontend. Deliverable: `repo-map.md`.

| Item | Status | Evidence |
| --- | --- | --- |
| Framework, routing, auth, tokens, navigation, messaging, storage, native packaging, CI/deploy mapped | `[VERIFIED]` | `docs/keenlea/repo-map.md` |
| Existing Local AI state audited (entitlement only, no runtime/UI) | `[VERIFIED]` | `repo-map.md` §7, `rg` results |
| Existing sidebars/shell constraints documented | `[VERIFIED]` | `MainColumn.tsx`, `WorkspaceFrame.tsx`, `MobileBottomNav.tsx`, `DesktopSidebar.tsx` |

## Phase 1 — Feasibility matrix

Owner: Local-AI Infrastructure + Security Architecture. Deliverable:
`feasibility.md`.

| Item | Status | Evidence |
| --- | --- | --- |
| Host/browser/runtime probes recorded | `[VERIFIED]` | Node 26, Chrome 140, WebGPU headless adapter probe, repo tools check |
| Model metadata and hashes verified for one small browser text model | `[VERIFIED]` | Hub API + local hashing; `feasibility.md` §3 |
| Strata verification | `[BLOCKED]` | Not installed; no bridge/endpoint/docs |
| WhisperFlow/ASR verification | `[BLOCKED]` | Not installed; no verified engine |
| TTS / FFmpeg / native desktop / mobile runtime | `[BLOCKED]` | Not installed; no device attached |
| Next/Turbopack browser bundle spike | `[UNVERIFIED]` → test in Phase 3 | Unit/browser integration evidence to be appended |

## Phase 2 — Architecture

Owner: Local-AI Infrastructure + Security Architecture + Frontend.

Planned modules:

- `src/lib/keenlea/types.ts` — provider-independent interfaces:
  `getCapabilities`, `getStatus`, `listModels`, `loadModel`, `unloadModel`,
  `chatStream`, `cancel`, `healthCheck`, modality interfaces (vision/ASR/TTS/
  media), tool registry interfaces, status/error contract.
- `src/lib/keenlea/manifest.ts` + `public/keenlea/models.json` — runtime-fetched
  approved model metadata; no provider catalogue hardcoded in adapter.
- `src/lib/keenlea/model-store.ts` — IndexedDB model file storage, download
  progress with pause/resume/cancel/retry, SHA-256 verification, cleanup.
- `src/lib/keenlea/browser-provider.ts` — Transformers.js/ONNX browser adapter
  using custom cache, `allowRemoteModels=false` during inference, real
  streaming (`TextStreamer`) and cancellation
  (`InterruptableStoppingCriteria`), honest status/error mapping.
- `src/lib/keenlea/strata-provider.ts` — allowlisted local provider contract
  with desktop-bridge transport injection; when no bridge exists returns
  `DISCONNECTED` with setup instructions. No browser-direct endpoint calls.
- `src/lib/keenlea/db.ts` — IndexedDB `keenlea` local database:
  `conversations`, `messages`, `attachments`, `memories`, `settings`,
  `modelFiles`, `modelPartials`, `installs`; export/import/clear.
- `src/lib/keenlea/context.ts` — active context builder, tokenizer-aware
  context guard/compaction (local summarisation attempt + deterministic
  fallback), separate history / active context / memory.
- `src/lib/keenlea/tools.ts` — tool registry with Zod-like manual validation,
  permission/confirmation metadata, timeouts, cancellation, result validation.
- `src/lib/actions/keenlea-context.ts` — narrow server action to fetch a
  user-authorised post/signal context using existing data helpers; no AI
  inference/content sent to server beyond the requested existing item lookup.
- Media interfaces: capability-gated unavailable/unsupported states for
  vision, ASR, TTS, video until verified runtimes/models are available.
- UI: `src/components/keenlea/*` + `src/app/keenlea.css`; `/keenlea` route in
  existing authenticated shell; desktop 3-region workspace (social nav,
  conversation sidebar, workspace), mobile full-screen conversation; model
  manager, memory/privacy/settings/diagnostics panels; conditional nav entry in
  desktop sidebar + mobile drawer; preserve existing routes.

Security boundaries:

- `[VERIFIED]` Browser-origin IndexedDB only; no AI prompts/transcripts/memory
  to Supabase or any server action.
- `[VERIFIED]` No browser-direct Strata call; bridge security boundary is a
  documented contract and remains unavailable until a bridge exists.
- `[VERIFIED]` Model files accepted only from pinned approved manifest URLs
  with SHA-256 verification; no auto-installer/script execution.
- `[UNVERIFIED]` Browser storage encryption: not implemented; UI/privacy copy
  says storage is origin-local browser storage, not encrypted at rest.

## Phase 3 — Vertical slice (browser text)

Owner: Local-AI Infrastructure + Frontend.

| Step | Status target | Evidence required |
| --- | --- | --- |
| Create local conversation | `[VERIFIED]` when implemented/tested | Browser CDP + IndexedDB inspection |
| Download/install small local model after consent + SHA-256 verify | `[VERIFIED]` if host/budget permits; else `[BLOCKED]` | Manifest/consent/verification logs + screenshot/state |
| Load model from local cache only | `[VERIFIED]`/`[BLOCKED]` | Network trace shows no inference request; runtime status |
| Stream real response, cancel generation | `[VERIFIED]`/`[BLOCKED]` | Captured streamed text + cancel preserving partial output |
| Persist locally, reopen conversation, delete | `[VERIFIED]` | Reload check + IndexedDB |
| Real status/error mapping | `[VERIFIED]` | Provider contract tests + UI states |

Do not build the full UI before the slice works; a minimal harness can be used
first, then wired into the workspace.

## Phase 4 — Provider integration

Owner: Local-AI Infrastructure.

| Adapter | Target | Status |
| --- | --- | --- |
| Browser Transformers.js (WASM, WebGPU reported if actual) | Small local text | Implement after Phase 3 spike; `[VERIFIED]` only after runtime test |
| Strata via desktop bridge | Allowlisted loopback + per-session bearer token + Host/Origin validation | `[BLOCKED]` no Strata installation/bridge; contract + disabled state only |
| Mobile native / Android AICore / Apple Foundation Models | Not verified | `[BLOCKED]`/`[NOT IMPLEMENTED]`; responsive web mobile UI only, no fake mobile runtime |
| WhisperFlow / local ASR | Not verified | `[BLOCKED]`; capability interface + disabled UI |
| TTS / media | Not verified | `[BLOCKED]`; capability interface + disabled UI |

## Phase 5 — UI

Owner: Product Design + Frontend + UX.

- Desktop `/keenlea`: existing social nav preserved + Keenlea conversation
  sidebar (identity, New, search, collapse, date-grouped history, rename/delete
  via context menu, local status, active model, Models/Settings) + main
  workspace (header, messages, tool activity, composer, context info, local
  processing indicator).
- Landing: restrained `KEENLEA`, one sentence, composer, four suggestion
  shortcuts.
- Conversation: Markdown/code/tables/maths/citations-when-supplied, real
  streaming/stop/copy/regenerate/read-aloud-disabled-if-unavailable/share/more;
  controls progressive, not all shown on every message.
- Composer: multiline, Enter/Shift+Enter, attachments gating, voice disabled
  with reason, send/stop, previews don't push composer away.
- Mobile: full-screen conversation, compact header, history drawer, new,
  bottom composer, attachment/voice controls, local status/context controls,
  no desktop provider cards.
- Panels: Models manager, Memory, Privacy (export/import/delete), Settings &
  diagnostics.
- States: real `READY`, `MODEL_LOADING`, `MODEL_DOWNLOADING`, `NOT_INSTALLED`,
  `DISCONNECTED`, `INSUFFICIENT_RESOURCES`, `PROCESSING`, `ERROR`, `PAUSED`.
- Plan parity: no plan checks or upgrade prompts in Keenlea UI/code.

## Phase 6 — Media and tools

| Area | Plan | Status |
| --- | --- | --- |
| Vision | Capability gate; text-only model explains and offers local vision setup; attachments kept local; no fake analysis | `[BLOCKED]` model/runtime unavailable; UI gates with clear reason |
| ASR | Local recording UI only behind verified local engine; no upload | `[BLOCKED]` engine unavailable; disabled control with reason |
| Video | Size/format validation, local preview; transcript/visual distinction only when real engines exist | `[BLOCKED]` FFmpeg/vision unavailable; explicit unavailable state |
| TTS | Installed verified voices only; play/pause/resume/stop/speed | `[BLOCKED]` no verified local voice engine |
| Social context | Explicit user-supplied post/signal link fetched through permission-checked server data, sent client -> local model only | Implement and test with QA post/signal + non-member denial |
| Tools | Registry with schema/validation/permission/timeout/status/cancel/result validation; safe read-only local time/calculator/social context; no terminal/arbitrary code | Implement; test invalid args/timeouts/cancel |

## Phase 7 — Testing, audit and docs

Owner: all roles.

Deliverables to produce:
- `docs/keenlea/setup.md`
- `docs/keenlea/device-matrix.md`
- `docs/keenlea/model-compatibility.md`
- `docs/keenlea/security-privacy-audit.md`
- `docs/keenlea/known-limitations.md`
- `docs/keenlea/testing.md` (commands + actual results)

Acceptance gates: see table in the brief; record Pass / Blocked / Not tested
with actual evidence in `known-limitations.md` and `testing.md`. Never mark a
gate pass based only on a 200 response; verify actual local inference/state.

## Immediate execution order

1. Finish docs (this file, repo-map, feasibility).
2. Install/verify browser runtime dependency & self-host WASM assets.
3. Implement provider/types/model store/db/context/tools with unit tests.
4. Run Phase 3 probe/vertical slice in a real browser; record evidence or
   blocker honestly.
5. Build `/keenlea` UI + navigation entry + CSS, connect to real provider
   state; add unavailable/disabled states for blocked modalities.
6. Implement social-context server action + tool registry + privacy/model
   manager panels.
7. Run tsc/ESLint/build, unit tests, browser CDP QA, network privacy trace,
   RTL/reduced-motion/mobile/tablet checks; clean up QA data.
8. Write audit/limitations/testing docs and update `.opencode/memory/MEMORY.md`.
