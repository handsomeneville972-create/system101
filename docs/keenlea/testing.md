# Keenlea — Testing Record (Phase 7)

Audit date: 2026-12-29. This file records only commands that were actually run
and results that were actually observed. Labels: `[VERIFIED]` observed,
`[UNVERIFIED]` not tested, `[BLOCKED]` environment not available,
`[NOT IMPLEMENTED]` out of scope.

## 1. Commands run in this audit

Host: Windows, Git Bash, Node `v26.15.0`, Chrome `140.0.7339.128`, 7.9 GB RAM.

| Command | Result | Label |
| --- | --- | --- |
| `npx tsc --noEmit` | exit 0, no diagnostics | `[VERIFIED]` |
| `npx eslint src/components/keenlea src/lib/keenlea src/app/api` | exit 0, no output | `[VERIFIED]` |
| `node scripts/run-keenlea-tests.mjs` | 13 tests, 13 pass, 0 fail, ~370 ms | `[VERIFIED]` |
| `npm run build` | see §2 | `[VERIFIED]` |

The unit test runner compiles `tests/keenlea/keenlea.test.ts` with the repo
TypeScript compiler into `.keenlea-tests-out` and runs it with `node --test`,
then deletes the output directory. It needs no network and no model download.

### Covered by the 13 unit tests `[VERIFIED]`

- Approved manifest parses and pins the single Hugging Face model.
- Manifest validation rejects unsafe or inconsistent entries (non-HTTPS URL,
  `..` path, bad hash, wrong totals).
- Status labels and tones cover every contract status.
- Byte formatting and date grouping are deterministic for a fixed locale.
- Markdown parser renders structure and refuses unsafe links.
- System prompt includes memory only when the user opted in.
- Active history respects clear-context markers and drops failed empty turns.
- Context trimming stays inside the budget.
- Calculator and tool registry validate input and never execute code.
- Social context accepts only De'System post/Signal paths and
  permission-checked loaders.
- A tool run honours an already-aborted cancellation signal.
- Export validation normalises safe data and rejects malformed imports.
- The Strata adapter reports `DISCONNECTED` when no bridge exists.

### Not covered by automated tests

- `[UNVERIFIED]` Real model download, SHA-256 verification and worker load are
  not part of the unit suite; they need a browser and a ~139 MB transfer.
- `[UNVERIFIED]` IndexedDB persistence, streaming and cancellation are exercised
  only through the browser QA runs described in §3.

## 2. Production build

`npm run build` was run on the final tree. Result is recorded at the end of
this file in §5 after the run finished.

## 3. Browser QA recorded earlier in this implementation

The following was run in an earlier session of this implementation and is
recorded in `docs/keenlea/device-matrix.md`. It was **not** re-run in this
final audit; treat it as prior evidence, not as a fresh result.

- `[VERIFIED]` (earlier session) Headless Chrome 140 via CDP: model install
  with consent, SHA-256 verification, worker load, streamed generation, cancel,
  reload/reopen, local IndexedDB data, tamper detection, error recovery.
- `[VERIFIED]` (earlier session) 390×844 mobile emulation: off-canvas history
  drawer, full thread view, panel fits viewport, no horizontal overflow.
  `[UNVERIFIED]` generation on the emulated mobile profile.
- `[VERIFIED]` (earlier session) Network trace during generation showed no
  request leaving the device for inference; `env.allowRemoteModels = false` in
  `src/lib/keenlea/keenlea.worker.ts`.

## 4. Acceptance gates

| Gate | Status | Evidence |
| --- | --- | --- |
| Local-only inference | `[VERIFIED]` (code + earlier trace) | Worker disables remote models; only three `fetch` calls exist in `src/lib/keenlea`: manifest (`/keenlea/models.json`), model file download from the pinned HTTPS manifest URL, and a same-origin `HEAD` check of the bundled ORT WASM. No AI endpoint exists in the codebase. |
| Runtime truth | `[VERIFIED]` | Provider contract tests (`Strata` returns `DISCONNECTED`); status labels cover all contract states; UI reads `getStatus()` only. |
| Strata | `[BLOCKED]` | Strata not installed; no desktop bridge in the repo. Contract + disabled state only. |
| Model manager | `[VERIFIED]` (unit + earlier browser QA) | Consent, progress, pause/resume/cancel, integrity check, test load, cleanup; `[UNVERIFIED]` resume after a full page reload. |
| Conversation | `[VERIFIED]` (earlier browser QA) | Create, stream, cancel, regenerate, reopen, delete. |
| Media | `[BLOCKED]` | No verified local vision, ASR, TTS or video engine. Controls are disabled with reasons; transcript-only fallback cannot run without a local ASR engine. |
| Privacy | `[VERIFIED]` (code + earlier QA) | Export, import, delete and memory controls operate on IndexedDB only. |
| Plan parity | `[VERIFIED]` | No entitlement read in `src/lib/keenlea` or `src/components/keenlea`; no upgrade copy. |
| Regression | `[VERIFIED]` (build + typecheck) | `npx tsc --noEmit` and `npm run build` pass on the final tree; existing routes compile. |
| Security | `[VERIFIED]` (code review) | See `security-privacy-audit.md`. No secrets in client source; no browser-direct local endpoint. |
| Global | `[UNVERIFIED]` | Locale, RTL and low-bandwidth behaviour implemented in CSS and copy but not tested on a device matrix beyond Chrome. |

## 5. End-to-end run on 2026-12-29 (this audit)

Environment: Chrome 140 (the Desktop preview browser), `npm run start` on
`127.0.0.1:3001`, production build. A temporary Supabase user was created with
the admin API, used for every step, and deleted at the end.

| Step | Observed result | Label |
| --- | --- | --- |
| Sign in, open `/keenlea` | Workspace loaded with social sidebar, Keenlea sidebar and main column. Status "No model installed"; send disabled with a reason. | `[VERIFIED]` |
| Models panel | One pinned model card: 133 MB download, 605 MB memory estimate, 8,192 max / 2,048 active context, licence link, WASM · q8. | `[VERIFIED]` |
| Consent + install | Consent dialog stated size, source, pinned revision and SHA-256 verification. Download ran to completion (about 4 minutes; 67% at the mid-check). Five small files plus the 137 MB ONNX file were stored and hashed. Status became **Ready**. | `[VERIFIED]` |
| First message | Prompt "In one short sentence, what is a tomato?" produced a real generated answer. Status moved through `PROCESSING` back to `READY`. | `[VERIFIED]` |
| Local-only check | During generation the network log held no request to any AI host. Only the earlier Hugging Face model-file downloads appeared. | `[VERIFIED]` |
| Reload and reopen | After reload the conversation was in history and reopened with its reply. Status showed "Installed · not loaded" (honest unload on reload). | `[VERIFIED]` |
| Stop | Second prompt streamed, Stop was pressed mid-answer. Partial text stayed, with the notice "Stopped. Completed text was kept locally." | `[VERIFIED]` |
| Regenerate | Produced a different streamed answer for the same turn. | `[VERIFIED]` |
| Context bar | "Active context 4 messages · Model limit 8,192 · active window 2,048"; Count tokens returned 388 from the local tokenizer. | `[VERIFIED]` |
| Diagnostics | Real runtime (Transformers.js 4.4.0, ONNX Runtime Web 1.31.1), Tier 1, device memory 8 GB, 4 cores, and per-modality unavailable reasons. | `[VERIFIED]` |
| Memory | A fact was added and listed. The opt-in toggle stayed off, and the panel said facts are not sent to the model while disabled. | `[VERIFIED]` |
| Privacy | Usage showed "133 MB across 1 installed model" and "133 MB of 4.95 GB". Export ran without error, but this browser panel did not save a file to Downloads, so the file contents were not checked. Import was not run. | `[VERIFIED]` UI / `[UNVERIFIED]` export file |
| Delete all local data | Confirmation shown; after confirming, every IndexedDB store was empty, the model was uninstalled and status returned to "No model installed". | `[VERIFIED]` |
| Signed-in routes | `/home`, `/suggy`, `/messages`, `/notifications`, `/findem`, `/ebooku`, `/apps`, `/bookmarks`, `/settings`, `/subscription`, `/profile`, `/network`, `/groups`, `/dashboard`, `/search`, `/decourse`, `/keenlea` all returned HTTP 200. | `[VERIFIED]` |
| Mobile 390×844 | No horizontal overflow; Privacy and Memory panels fit the viewport and scroll; conversation header and composer stayed reachable. | `[VERIFIED]` |

Model-quality note: the 135M model drifted (it repeated the prompt and listed
"peach" many times, and called a tomato a fruit of the Solanaceae family). That
is a limit of this small model, not an application fault.

Harness note: synthetic clicks in the preview panel did not always reach React
handlers (the sign-in submit needed a native `requestSubmit()`); this is a test
harness limitation, not a product defect.

## 6. Final build result

`[VERIFIED]` `npm run build` finished with `BUILD_EXIT=0` on the final tree.
The route table includes `/keenlea` and `/suggy/[id]`; the proxy compiled.

`[VERIFIED]` `npx tsc --noEmit` exited 0 after the final edits.

`[VERIFIED]` `npm run start -p 63901` served `/keenlea/keenlea-mark.png` with
HTTP 200, and `/keenlea` returned 307 to sign-in for an anonymous request.

`[UNVERIFIED]` The Keenlea icon (`public/keenlea/keenlea-icon.png`, shown in the
sidebar brand mark and the landing state) was added after the browser QA runs.
It compiles and builds, but the rendered result was not viewed in a browser in
this audit.
