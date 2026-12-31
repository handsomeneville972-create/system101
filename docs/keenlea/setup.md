# Keenlea — Setup and Operation (Phase 7)

Audit date: 2026-12-29 (final QA pass 2026-12-30/31). Keenlea runs inside the existing De'System Next.js app
at `/keenlea`. All AI inference described here happens on the user's device.
No external AI provider, API key or server-side inference is used.

## 1. Prerequisites

- `[VERIFIED]` Node.js `v26.15.0` and npm were used on the implementation host
  (Windows). PowerShell blocks `npm.ps1` on that host; run commands through
  `cmd /c npm ...` / `cmd /c npx ...` there.
- `[VERIFIED]` De'System environment variables are required for auth and the
  existing app (copy `.env.example` to `.env.local`):
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`,
  `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`.
- `[VERIFIED]` Keenlea adds no AI provider environment variables. It does not
  read any model/API key on the server or client.
- `[VERIFIED]` The Keenlea browser runtime is bundled from
  `@huggingface/transformers@4.4.0` (with its ONNX Runtime Web WASM dependency)
  and is started only inside a dedicated Web Worker.

## 2. Install, run and build

```powershell
# from the repository root on Windows (PowerShell execution policy blocks npm.ps1)
cmd /c npm install
cmd /c npm run dev          # http://localhost:3000
cmd /c npx tsc --noEmit     # [VERIFIED] strict TypeScript check
cmd /c npx eslint           # or pass specific paths for a faster targeted run
node scripts/run-keenlea-tests.mjs   # focused local-contract unit tests
cmd /c npm run build        # production build
```

- `[VERIFIED]` `/auth/sign-in` returns HTTP 200 with the local environment and
  the authenticated shell redirects signed-out visitors away from `/keenlea`
  (`src/proxy.ts` protects `/keenlea`).
- `[VERIFIED]` Sign in, then open **Keenlea** from the desktop sidebar or the
  mobile navigation drawer (or navigate directly to `/keenlea`).
- `[VERIFIED]` The final production build and route smoke results are recorded
  in `docs/keenlea/testing.md` §4.

## 3. Bundled local assets

| Asset | Location | Status |
| --- | --- | --- |
| Pinned model manifest (3 text entries) | `public/keenlea/models.json` | `[VERIFIED]` fetched same-origin at runtime, schema-validated by `src/lib/keenlea/manifest.ts`; sizes/SHA-256 checked against pinned Hugging Face revisions (`model-compatibility.md`) |
| ONNX Runtime WASM glue | `public/keenlea/ort/ort-wasm-simd-threaded.asyncify.mjs` | `[VERIFIED]` self-hosted, 53,457 bytes (`[VERIFIED]` observed size) |
| ONNX Runtime WASM binary | `public/keenlea/ort/ort-wasm-simd-threaded.asyncify.wasm` | `[VERIFIED]` self-hosted, 28,747,738 bytes (`[VERIFIED]` observed size) |

- `[VERIFIED]` No CDN is required at inference time; `env.allowRemoteModels` is
  disabled in the worker and verified local model files are served only from
  the IndexedDB cache.
- `[VERIFIED]` Updating the model catalogue is a reviewed manifest edit, not an
  automatic fetch of a live provider catalogue. Every entry must include the
  pinned revision, HTTPS Hugging Face file URLs, exact byte sizes and lowercase
  SHA-256 hashes; `parseManifest` rejects unsafe URLs, `..` paths, non-HTTPS
  URLs, invalid hashes and inconsistent totals.

## 4. First local model install

Models listed by the manifest:

| Model id | Download size | Format | Runtime status in QA |
| --- | --- | --- | --- |
| `smollm2-135m-q8` | 139,257,949 B (`133 MB`) | ONNX q8, text | `[VERIFIED]` install state (6 files), load, streaming, cancel, persistence (QA2B/QA3/QA4) |
| `qwen3.5-0.8b-text-q4f16` | 489,175,412 B (~466 MB) | ONNX q4f16, text | `[UNVERIFIED]` metadata/hashes pinned; not downloaded or loaded in final QA |
| `qwen3.5-4b-q4` | 3,128,358,901 B (~2.9 GiB) | ONNX q4, text | `[UNVERIFIED]` metadata/hashes pinned; not downloaded or loaded; manifest expects a 16 GB desktop |

1. `[VERIFIED]` Open **Models** from the sidebar/model panel entry or the setup
   strip shown when no model is installed.
2. `[VERIFIED]` Each card shows name, publisher, architecture/parameters,
   licence (Apache-2.0), download size (`133 MB` formatted), memory estimate,
   context window and file/hash details before any download starts.
3. `[VERIFIED]` A compatibility check runs before install using browser
   storage estimate, reported device memory (when available), runtime API
   availability and optional Wi-Fi-only preference. Blockers stop the install;
   warnings are shown but do not block.
4. `[VERIFIED]` The user must acknowledge the explicit download consent
   statement before **Download** is enabled; no model downloads automatically.
5. `[VERIFIED]` Download progress shows bytes/percentage. Pause, resume and
   cancel are real controls; cancel removes incomplete partial files. Completed
   files are skipped on retry/resume. `[UNVERIFIED]` resuming a partial download
   after a full page reload was not exercised end-to-end in QA.
6. `[VERIFIED]` Every file is SHA-256 verified against the manifest before it
   is written into the verified file store. Byte hashes are re-checked when an
   installed model is loaded/started; a same-size tampered file is detected.
7. `[VERIFIED]` After verification the model is test-loaded in the worker
   before it is reported **Ready**. The model is not sent to any server.
8. `[VERIFIED]` The `smollm2-135m-q8` 6-file (139 MB) installed state used by
   final QA2B/QA3/QA4 was present in the persistent QA profile. Earlier QA1
   observed the Hugging Face CDN transfer was slow and stalled after 5 files;
   a full fresh 139 MB reinstall was not repeated in the final pass
   (`[UNVERIFIED]`). Treat transfers as resumable/retryable and allow long QA
   timeouts (the browser QA harness uses at least 780 s).

## 5. Where Keenlea data lives and how to remove it

- `[VERIFIED]` All Keenlea data is stored in browser-origin IndexedDB
  `keenlea-local`: `conversations`, `messages`, `attachments`, `memories`,
  `settings`, `modelFiles`, `modelPartials`, `installs`. It is not synced to
  the De'System account and is not sent to Supabase by Keenlea.
- `[VERIFIED]` Storage is **not encrypted at rest** by Keenlea. The Privacy
  panel states that anyone with access to this browser profile or developer
  tools may read it. Do not claim encryption.
- `[VERIFIED]` **Privacy → Export local data** downloads a plain-text JSON file
  (`keenlea-export-YYYY-MM-DD.json`) containing conversations, messages,
  memories and safe settings only (`memoryEnabled`, `sidebarCollapsed`,
  `wifiOnly`). Model weights and attachment binaries are excluded. Treat the
  export as private.
- `[VERIFIED]` **Privacy → Import** validates a Keenlea version 1 export,
  requires an explicit replacement acknowledgement, replaces local
  conversations/messages/memories/safe settings, drops unknown setting keys and
  keeps installed model files.
- `[VERIFIED]` **Privacy → Delete local Keenlea data** requires confirmation and
  clears every Keenlea store, unloads/removes installed models and resets the UI
  to the no-model setup state. It does not delete the De'System account or
  social data.
- `[VERIFIED]` Clearing browser site data, using another browser profile or
  reinstalling the browser can remove local data; it does not survive storage
  eviction. `[UNVERIFIED]` behavior under real quota eviction pressure.

## 6. Recovery paths

| State shown | Meaning | Action |
| --- | --- | --- |
| `No model installed` | No verified model files exist in this browser | Open Models and install after consent |
| `Installed · not loaded` | Verified files exist; worker loads on first send/retry | Send a message or open Models |
| `Loading model` / `Processing locally` | Worker is loading or generating | Wait or Stop during generation |
| `Error` — manifest read failure | `/keenlea/models.json` could not be fetched/parsed | Open Models → **Retry manifest** |
| `Error` — integrity failure | Installed file bytes fail size/hash verification | Open Models → **Remove**, then reinstall; conversations/memory are preserved |
| `Error` — worker/model load failure | Worker could not start or load verified files | Open Models → retry/reinstall; check available memory |
| `Insufficient resources` | Memory, storage or Wi-Fi-only check blocked the action | Free memory/storage or connect to Wi-Fi; nothing is downloaded or sent |
| `Installed · not loaded` after Stop | Cooperative cancel may keep the model loaded as `Ready`; fallback unload terminates the worker | Truthful status reflects the actual worker state |

- `[VERIFIED]` When the model is in an integrity/runtime error state, the
  composer send control is disabled with a visible reason and tooltip, and a
  healthy runtime snapshot clears the stale runtime error notice.
- `[VERIFIED]` Disabled audio transcription, video analysis and read-aloud
  controls have visible reasons; no upload or external fallback occurs.

## 7. Optional Strata / native / media providers

- `[BLOCKED]` Strata is not installed or verifiable on the host; no desktop
  bridge is bundled. The `StrataBridgeProvider` contract expects a separate
  user-managed loopback bridge with a per-session bearer token, strict Host and
  Origin validation and no wildcard CORS. The browser never calls a Strata
  endpoint directly and no auto-installer is run. The UI shows
  `Strata · Local inference` only as an explicitly blocked optional provider.
- `[BLOCKED]` WhisperFlow/local ASR, verified local TTS and FFmpeg/video
  pipelines are not installed; UI controls remain disabled with reasons.
- `[NOT IMPLEMENTED]` Native desktop and native mobile inference adapters are
  not implemented. The existing Capacitor Android shell is a WebView wrapper
  loading the live site and was not tested on an attached device.
