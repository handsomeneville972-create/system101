# Keenlea — Testing Record (Phase 7)

Audit date: 2026-12-29; final QA pass 2026-12-30/31. This record lists commands
actually run and results actually observed on the final tree. Labels:
`[VERIFIED]` observed, `[UNVERIFIED]` not tested, `[BLOCKED]` environment not
available, `[NOT IMPLEMENTED]` out of scope.

## 1. Host and commands

Host: Windows, Node `v26.15.0`, Chrome `140.0.7339.128` (headless CDP),
reported 8 GB device memory / 4 logical cores in the browser environment.
PowerShell blocks `npm.ps1` on this host, so npm commands run through
`cmd /c`.

| Command | Result | Label |
| --- | --- | --- |
| `cmd /c npx tsc --noEmit` | exit 0, no diagnostics | `[VERIFIED]` |
| `cmd /c npx eslint src/components/keenlea src/lib/keenlea src/lib/actions/keenlea-context.ts "src/app/(app)/(main)/keenlea" tests/keenlea scripts/run-keenlea-tests.mjs` | exit 0, no output | `[VERIFIED]` |
| `node scripts/run-keenlea-tests.mjs` | 14 tests, 14 pass, 0 fail | `[VERIFIED]` |
| CDP QA harness scripts executed (`node ...`) | QA2B exit 0 (32/32), QA4 exit 0 (23/23), production smoke exit 0 (14/14) | `[VERIFIED]` |
| `cmd /c npm run build` | exit 0; Next.js 16.4.6 (Turbopack), Cache Components + Partial Prefetching enabled; compiled in 19.3 s; TypeScript finished in 13.7 s; 79/79 static pages generated; no warnings or errors in build log; routes include `/keenlea` and `/suggy/[id]` | `[VERIFIED]` |

The unit test runner compiles `tests/keenlea/keenlea.test.ts` with the repo
TypeScript compiler into `.keenlea-tests-out` and runs it with `node --test`,
then removes the output directory. It needs no network and no model download.

### Unit tests covered (14) `[VERIFIED]`

- Approved manifest parses all three pinned Hugging Face models, checks their
  WASM text runtime, file size totals, SHA-256 format, pinned revision in URLs
  and memory estimate bounds.
- Manifest validation rejects unsafe or inconsistent entries (non-HTTPS URL,
  `..` path, bad hash, wrong totals, invalid shape).
- Status labels and tones cover every contract status.
- Byte formatting and date grouping are deterministic for a fixed locale.
- Markdown parser renders structure and refuses unsafe link schemes.
- System prompt includes memory only when the user opted in.
- Active history respects clear-context markers and drops empty failed turns.
- Context trimming stays inside the token budget.
- Calculator and tool registry validate input and never execute code.
- Social context only accepts De'System post/Signal paths and
  permission-checked loaders.
- A tool run honours an already-aborted cancellation signal.
- Export validation normalises safe data and rejects malformed imports.
- Web reader safety helpers block loopback/private/link-local hosts and
  addresses, non-HTTPS redirects and missing redirect locations.
- Strata adapter reports `DISCONNECTED` when no bridge exists.

### Manifest provenance check (one-off, 2026-12-31) `[VERIFIED]`

A throwaway Node check outside the test suite compared
`public/keenlea/models.json` with Hugging Face at each pinned revision:

- All 22 manifest files across the three models matched the Hugging Face tree
  byte sizes.
- All 10 LFS files matched the tree `lfs.oid` (SHA-256) values; the large
  weight files were not downloaded.
- All 12 non-LFS files were fetched from their pinned `resolve/<revision>`
  URLs and their downloaded byte length and SHA-256 matched the manifest.
- The 12 small files for `qwen3.5-0.8b-text-q4f16` / `qwen3.5-4b-q4` were
  checked this way; their runtime download/load/generation was not exercised.

### Not covered by unit tests

- `[UNVERIFIED]` Real worker model load, streaming, cancellation, IndexedDB
  persistence and IndexedDB download verification are exercised by the browser
  QA below, not by the unit suite.
- `[UNVERIFIED]` The `fetchKeenleaWebPage` server action was not invoked against
  a live third-party site in the final QA; its pure safety helpers are unit
  tested and full type/build checks pass.

## 2. Browser QA evidence

Harness: Node CDP scripts kept outside the repo drive real Chrome 140 against
the local app (`http://localhost:3000`), copy a persistent browser profile that
already contains the verified `smollm2-135m-q8` model, and create/delete a
temporary Supabase QA user per run. After QA, the cleanup script found no
leftover `qa.keenlea.*` / `qa.chat.*` users, all temporary Chrome profiles were
removed and no `chrome-keenlea` processes remained.

### Model presence and install lifecycle

- `[VERIFIED]` The persistent QA profile contained one install record and six
  verified model files for `smollm2-135m-q8`; QA3/QA4 verified startup status
  `Installed · not loaded`, and QA2B loaded the model from that local cache and
  generated real text.
- `[VERIFIED]` Earlier QA1 partial-lifecycle run (not re-run in the final pass)
  verified: fresh profile shows `No model installed`, landing setup strip,
  disabled send/voice controls with visible reasons, Keenlea in shell
  navigation, model details include pinned source + SHA-256, no model download
  before consent, card starts Available/Not installed, consent explains
  source/size/SHA-256/memory budget/Wi-Fi-only, still no model request after
  opening consent, blocked download shows honest error + Retry, download
  reports progress, pause transitions to `PAUSED` and preserves verified/partial
  bytes, paused UI offers Resume + Cancel, resume continues, cancel removes
  partial/installed files and returns to `NOT_INSTALLED` with no uncaught
  exceptions.
- `[UNVERIFIED]` Earlier QA1 did not finish the full 139 MB transfer: its
  full-install checks failed after 5 files (about 2.1 MB) when the transfer
  stalled, and one model-card metadata harness assertion failed (not
  diagnosed). The complete 6-file + install-record state was later present in
  the persistent profile used by QA2B/QA3/QA4. A full fresh 139 MB reinstall
  and downloading either Qwen entry were not repeated in the final audit.

### QA2B — Workspace, generation, memory, tools, media gate, cancel

`[VERIFIED]` Final result after fixing QA harness-only issues (Windows
clipboard CRLF normalization, local `blob:` preview URLs excluded from network
checks, markdown ordered-list markers normalized when comparing rendered DOM
text with stored Markdown): **32/32 checks passed** (`qa2b.log`).

- Copied profile starts installed with prior conversations and memory (two QA
  conversations and `My favourite editor is Neovim.` persisted in IndexedDB
  across browser restarts).
- Model loads and streams a real local reply; status reaches `Ready`; local DB
  stores the complete user and assistant messages matching the DOM.
- Generation network trace contains only same-origin `localhost:3000` requests;
  no request body contained the test prompt; no external AI provider host
  appears.
- Copy response and Share response (Web Share unavailable and Web Share
  rejecting) write the assistant text to the clipboard locally with no network
  request (compared after normalizing Windows CRLF line endings).
- Local tokenizer reports real counts; in the passing run memory on = 338, off
  = 306, edited and re-enabled = 337, cleared active context = 168, proving the
  count changes with local context and memory; no invented count.
- Memory panel shows the existing fact, toggle off reduces tokens, edit
  (`My favourite editor is Helix.`) and add/delete persist locally, re-enable
  raises tokens; Clear context keeps history in DB (`contextStartAt` set) while
  active window becomes 0 messages.
- Local tools: local time returns real local date/time; calculator `(12 + 8) *
  3` returns `60`; `process.exit(1)` rejected safely; social context with an
  external URL rejected with zero network requests; missing Signal handled
  only through the same-origin permission-checked server action; five tool
  messages persisted locally; audio/video tool rows disabled with reasons and
  no buttons.
- Image attachment stays local (`blob:` preview only), is gated as "Text-only
  model" with send disabled/title, makes no network request, writes no
  attachment row; removing the image re-enables send and preserves the draft.
- Stop during streaming persists `status: "cancelled"`, error `"Stopped by
  user."`, non-empty partial output (`1. A cat` / `2. A dog`; rendered DOM
  text omits list numbers), shows "Stopped. Completed text was kept locally.",
  re-enables composer, reports `Installed · not loaded` (truthful unload after
  cancel), keeps conversation count, leaks no prompt, zero uncaught page
  exceptions.

### QA3 — Runtime truth, failure paths, tamper, removal, delete-all

`[VERIFIED]` **30/30 checks passed** (`qa3.log`).

- Blocked manifest read: status `Error`; honest notice with next step; no model
  cards; Models action in notice; Models panel shows manifest error and
  **Retry manifest**; retry restores the model cards and real status `Installed
  · not loaded`, clears stale notice; manifest read retried same-origin only;
  no uncaught exceptions.
- Tampered installed model: same-size one-byte change to `config.json` (861 B)
  detected at startup as `Error` with exact integrity copy ("The installed
  model files are missing or do not match their verified sizes/hashes." +
  "Open Models and remove then reinstall this model. Existing conversations and
  memory are preserved."); composer send disabled with visible reason and
  tooltip; draft preserved; no model load attempted.
- Model removal: confirmation warns `133 MB` and references 2 conversations;
  after removal active conversation/messages remain, stale error notice
  cleared, send disabled with reason "Model not installed"; New conversation
  shows no-model setup strip while old conversations remain in DB.
- Delete all: explicit confirmation, cancel keeps data, confirm clears all
  eight stores (attachments, conversations, installs, memories, messages,
  modelFiles, modelPartials, settings), resets status to `No model installed`,
  workspace returns to setup state, and made no external requests.
- Copied profile start state verified: 1 install, 6 files, 2 conversations.

### QA4 — Privacy, diagnostics, accessibility, RTL, reduced motion, mobile

`[VERIFIED]` **23/23 checks passed** (`qa4.log`).

- Export through browser download: file `keenlea-export-2026-12-31.json`
  downloaded; parsed JSON had `format: "keenlea-export"`, `version: 1`, 2
  conversations, 5 messages, 1 memory, only allowed settings (`memoryEnabled`),
  no model/attachment data; export made no network request. (Harness note:
  Windows Chrome required a backslash-absolute download path for
  `Browser.setDownloadBehavior`; this was a harness fix.)
- Import: invalid JSON shows "That file is not valid JSON."; non-Keenlea
  schema shows "This is not a Keenlea version 1 export." and preserves data;
  confirm button is disabled until checkbox acknowledgement; valid modified
  export replaces conversation title/memory, drops unknown setting key
  (`notAllowedKey`), syncs Wi-Fi-only setting, preserves 6 model files + 1
  install record and `Installed · not loaded`, keeps panel open without stale
  confirm form, and updates sidebar history.
- Diagnostics shows real runtime (`Browser WASM · Transformers.js 4.4.0 · ONNX
  Runtime Web 1.31.1`), status, active model `SmolLM2 135M Instruct`, `Browser
  local runtime (Tier 1)`, device memory, logical cores, and capability labels
  `Text`, `Vision`, `ASR`, `TTS`, `Video` with honest unavailable reasons
  (WhisperFlow not detected; no verified TTS voice).
- Diagnostics names blocked optional providers (Strata, WhisperFlow, local TTS
  and media), states no wildcard CORS / no auto-installer / no plan-based AI
  lock; no upgrade wording in `.kn-root`.
- Wi-Fi-only preference toggles and persists in local settings.
- Health check returns 6 real items: Browser runtime APIs (ok), Origin storage
  (ok), Local inference runtime asset (ok, self-hosted ONNX WASM reachable),
  WebGPU probe (warning in headless Chrome — navigator.gpu exposed no adapter),
  Verified local model (ok, `Installed (not loaded): smollm2-135m-q8`), Remote
  inference (ok, no remote inference endpoint configured).
- Automated DOM accessibility audit: no visible unnamed buttons/icon-only
  buttons/unlabeled fields (hidden file input has an accessible label), page
  has `h1`, main, labelled nav and labelled aside.
- Long title (rename UI) truncates with ellipsis and no document overflow.
- RTL: setting `dir="rtl"` flips sidebar to the right (`sidebarLeft: 884`),
  root stays in viewport, `.kn-root` has no hard-coded `dir` attribute.
- Reduced motion: `prefers-reduced-motion: reduce` computed transition and
  animation durations are effectively 0 on sampled controls.
- 390×844 mobile emulation (DPR 2): shell dock count 0, sidebar off-canvas
  hidden, no horizontal overflow, composer/header inside viewport, mobile
  history button visible; drawer opens within viewport with backdrop; selecting
  a conversation closes drawer and shows 2 messages without overflow; panel
  fits 390 px viewport; zero uncaught page exceptions.

### Not tested in browser QA `[UNVERIFIED]`

- Fresh full `smollm2-135m-q8` download end-to-end in the final pass (the
  139 MB transfer stalled in the earlier QA1 run before a later installed
  state appeared in the persistent profile).
- Download, install, load or generation with either Qwen manifest entry.
- Partial download resume after a full page reload.
- `fetchKeenleaWebPage` against a live third-party page through the browser UI.
- Physical touch device, screen reader, Firefox/Safari/Edge, low-memory device,
  WebGPU inference, Strata bridge, ASR/TTS/vision/video pipelines.

## 3. Acceptance gates

| Gate | Status | Evidence |
| --- | --- | --- |
| Local-only network trace | `[VERIFIED]` | Worker `allowRemoteModels = false`; QA2B generation/cancel traces show only `localhost:3000` (+ existing `supabase.co` auth when applicable), no prompt in request bodies, no AI provider origins; model files only from pinned manifest URLs during install. Production smoke had no model/AI inference requests (only existing Supabase + social media/image origins). |
| Runtime truth | `[VERIFIED]` | Unit status label/tone test; QA3 manifest error, tampered model error, model removal, no-model state; QA2B `Installed · not loaded` -> `Ready` -> cancel -> `Installed · not loaded`; QA4 diagnostics shows real runtime facts; production smoke fresh profile shows `No model installed`. |
| Strata / desktop provider | `[BLOCKED]` | Strata not installed, no desktop bridge in repo; `StrataBridgeProvider` returns `DISCONNECTED` (unit test + diagnostics UI). |
| Model manager failure paths | `[VERIFIED]` | QA3 manifest blocked/retry, same-size tamper detection, removal confirmation + preservation of conversations/memory, delete-all clears 8 stores; QA1 partial lifecycle pause/resume/cancel/cleanup; manifest provenance check for all 3 entries. `[UNVERIFIED]` full fresh reinstall, Qwen downloads/loads, resume after full reload. |
| Conversation end-to-end | `[VERIFIED]` | QA2B local generation, IndexedDB persistence, token counts, memory, clear context, copy/share, cancel/partial; QA4 rename/import/history; production smoke loads routes with persistent sidebar. |
| Media capability gating | `[BLOCKED]` | Vision/ASR/TTS/video engines/models not installed; QA2B verified image stays local + gated with disabled send reason, unavailable audio/video tool rows disabled with reasons; QA4 diagnostics capability reasons. |
| Privacy data paths | `[VERIFIED]` | QA4 export file contents/no network, invalid schema preserve, confirm checkbox, valid import replaces + drops unknown keys + preserves model files; QA3 delete-all clears every store; Privacy copy states not encrypted. |
| Plan parity | `[VERIFIED]` | No plan entitlement code in Keenlea (`rg`); QA4 found no upgrade wording and diagnostics states no plan-based AI lock. |
| Regression | `[VERIFIED]` | Production build exit 0; §4 route status + signed-in smoke checks; existing auth/social/messaging/navigation routes compile and load. |
| Security | `[VERIFIED]` | Code review in `security-privacy-audit.md`; unit tests for markdown links, tools, web-reader safety; manifest hashes/sizes verified against pinned Hugging Face revisions; no client secrets/AI keys; Strata browser isolation. Residual DNS-rebinding window `[UNVERIFIED]`. |
| Global matrix | `[UNVERIFIED]` | Chrome 140 desktop + 390×844 emulation, RTL/long-title/reduced-motion checks passed; no physical mobile/desktop matrix, Safari/Firefox/Edge, locale strings or screen reader. |

## 4. Production build and regression smoke

`[VERIFIED]` `cmd /c npm run build` on the final tree exited 0 with Next.js
16.4.6: compiled in 19.3 s, TypeScript finished in 13.7 s, 79/79 static pages
generated, no warnings/errors in the log.

Logged-out probes against `next start -p 3000`:

- `/`, `/auth/sign-in`, `/faq`, `/legal/terms`, `/suggy`: HTTP 200.
- `/keenlea`, `/home`, `/messages`, `/notifications`, `/settings`, `/profile`,
  `/network`, `/groups`, `/subscription`: HTTP 307 redirect (auth protection).

Signed-in production CDP smoke (`14/14 passed`, temporary QA user and fresh
browser profile, cleaned afterwards):

- `/keenlea` renders `[data-testid="keenlea-root"]` and truthfully reports
  `No model installed` in a fresh browser profile.
- Persistent desktop sidebar (`aside[aria-label="Primary navigation"]`) is
  visible with links to `/home`, `/profile`, `/findem`, `/suggy`, `/keenlea`,
  `/groups`, `/messages`, `/notifications`, `/ebooku`, `/apps`, `/bookmarks`,
  `/settings`, plus legal links; Keenlea conversation sidebar/rail is present.
- Same-origin `/keenlea/models.json` returns HTTP 200 with the three pinned
  model ids; self-hosted ONNX WASM asset HEAD returns HTTP 200.
- `/suggy`, `/home`, `/messages`, `/notifications`, `/groups` and `/settings`
  load on production with the desktop sidebar visible; returning to `/keenlea`
  keeps both the Keenlea root and the persistent sidebar mounted.
- No uncaught page exceptions. External origins during smoke were existing
  Supabase auth/data, `media.system101.network` and `lh3.googleusercontent.com`
  social media/images; no `huggingface.co` or AI inference requests were made.

QA cleanup `[VERIFIED]`: temporary QA users removed (cleanup script found none
remaining), temporary QA Chrome profiles deleted, no `chrome-keenlea` processes
left; dev and production servers stopped after checks.

## 5. Reproducing the checks

```powershell
cmd /c npx tsc --noEmit
cmd /c npx eslint src/components/keenlea src/lib/keenlea src/lib/actions/keenlea-context.ts "src/app/(app)/(main)/keenlea" tests/keenlea scripts/run-keenlea-tests.mjs
node scripts/run-keenlea-tests.mjs
cmd /c npm run build
```

The browser CDP QA scripts are local harness files outside the repository and
reference the local `.env.local`; they are not required to run the app.
