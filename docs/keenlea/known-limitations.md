# Keenlea — Known Limitations (Phase 7)

Audit date: 2026-12-29 (final QA pass 2026-12-30/31). Every item that is not
fully verified is listed here. Labels: `[VERIFIED]`, `[UNVERIFIED]`,
`[BLOCKED]`, `[NOT IMPLEMENTED]`.

## 1. Verified working

- `[VERIFIED]` Three text models are pinned in `public/keenlea/models.json`:
  `smollm2-135m-q8`, `qwen3.5-0.8b-text-q4f16` and `qwen3.5-4b-q4`. Their
  pinned file sizes and SHA-256 values were checked against the pinned Hugging
  Face revisions (all 12 non-LFS files fetched and hashed; all 10 LFS files
  matched tree sizes and `lfs.oid`). Only `smollm2-135m-q8` was installed,
  loaded and exercised end to end in browser QA.
- `[VERIFIED]` `smollm2-135m-q8` (ONNX int8) runs in a Web Worker on CPU
  WebAssembly in Chrome 140 on the implementation host, with SHA-256
  verification, streaming, stop, reload persistence and local IndexedDB
  storage (QA2B/QA3/QA4 evidence in `testing.md`).
- `[VERIFIED]` Conversation create, reopen, rename, delete, clear context,
  memory opt-in/out, export, import and full local delete (QA2B/QA3/QA4).
- `[VERIFIED]` Tool registry: `local_time`, `calculator`, `social_context`,
  `web_page` — schema validation, timeouts, cancellation, no code execution,
  no write/publish/like actions (QA2B tool messages + unit tests).
- `[VERIFIED]` Plan parity: no subscription check and no upgrade prompt.
- `[VERIFIED]` Export/import: export downloads a plain-text JSON file with
  conversations/messages/memories/safe settings only; import validates,
  requires acknowledgement, replaces data and drops unknown keys (QA4).
- `[VERIFIED]` Mobile 390×844 emulation: off-canvas history drawer, no
  horizontal overflow, panel fits viewport; RTL direction, long title
  truncation and reduced-motion rules checked in Chrome 140 (QA4).
- `[VERIFIED]` Manifest failure + retry and same-size model tamper detection +
  recovery; model removal preserves conversations/memory; delete-all clears all
  stores (QA3 30/30, QA4 23/23, QA2B 32/32, unit tests 14/14).
- `[VERIFIED]` Final production build (Next.js 16.4.6, 79/79 static pages) and
  signed-in production smoke (14/14): `/keenlea`, Signals, Home, Messages,
  Notifications, Group Chat and Settings load with the persistent app sidebar
  and no model/AI inference requests.

## 2. Blocked capabilities

| Capability | Status | Why |
| --- | --- | --- |
| Strata local provider | `[BLOCKED]` | Strata is not installed on the host and no desktop bridge exists in the repo. The adapter returns `DISCONNECTED`; UI shows a blocked card. |
| Local speech recognition | `[BLOCKED]` | No verified local ASR engine (WhisperFlow not detected). Voice control is disabled with a reason; no audio is uploaded. |
| Local text-to-speech | `[BLOCKED]` | No verified local voice engine. Read aloud is disabled with a reason. |
| Local vision | `[BLOCKED]` | No verified local vision model. Images stay local and are gated with a text-only explanation. |
| Video analysis | `[BLOCKED]` | No FFmpeg pipeline and no vision model, so neither transcript-only nor visual analysis can run. |
| Local embeddings | `[BLOCKED]` | No verified embeddings model. |

## 3. Unverified behaviour

- `[UNVERIFIED]` Download, install, load and generation with
  `qwen3.5-0.8b-text-q4f16` (~466 MB) and `qwen3.5-4b-q4` (~2.9 GiB): metadata
  and SHA-256 values are pinned and verified, but neither model was downloaded
  or exercised in browser QA. The 4B entry's manifest note expects a 16 GB
  desktop, and the resource check can block it on smaller devices.
- `[UNVERIFIED]` A fresh full `smollm2-135m-q8` reinstall (139 MB) in the final
  QA pass: the earlier QA1 partial-lifecycle run verified consent through
  cancel/cleanup and a blocked-download error + Retry, but its full install
  stalled after 5 files; the 6-file installed state used by QA2B/QA3/QA4 was
  observed in the persistent QA profile. Full fresh reinstall was not repeated.
- `[UNVERIFIED]` Resume of a partial model download after a full page reload
  (same-session pause/resume/cancel/retry was exercised in QA1).
- `[UNVERIFIED]` Inference on a physical Android device (`adb devices` reported
  none). The Capacitor Android shell loads the live site; the 390×844 emulated
  mobile layout was checked, but generation itself was not repeated at that
  width.
- `[UNVERIFIED]` Firefox, Safari, Edge and any iOS browser; low-memory (≤4 GB)
  devices; storage-quota eviction; WebGPU execution (manifest entries request
  `device: "wasm"`; diagnostics probes adapter availability only).
- `[UNVERIFIED]` Response quality, latency and tokens/second for any model; no
  benchmark was run and none is claimed.
- `[UNVERIFIED]` Non-English model quality even where a model advertises
  multilingual support.
- `[UNVERIFIED]` Formal WCAG 2.2 AA conformance with real assistive technology,
  screen-reader pass on physical devices, and long translated UI strings (only
  CSS logical properties and an RTL document-direction check were exercised).
- `[UNVERIFIED]` Encryption at rest: not implemented, and UI/docs say so.
- `[UNVERIFIED]` `fetchKeenleaWebPage` against a live third-party page through
  the browser UI (unit tests cover its safety helpers only); adversarial DNS
  rebinding between DNS lookup and fetch.

## 4. Not implemented / deliberate gaps

- `[NOT IMPLEMENTED]` Native desktop app (no Electron/Tauri project).
- `[NOT IMPLEMENTED]` Native mobile inference adapter or Capacitor plugin. The
  Android app is a WebView shell that loads the live site.
- `[NOT IMPLEMENTED]` Runtime-verified support for the two Qwen manifest entries,
  or any model beyond the three entries in the manifest.
- `[NOT IMPLEMENTED]` Full UI translation/localisation beyond browser-locale
  date/number/byte formatting; Keenlea uses `dir="auto"` on content and logical
  CSS properties for RTL.
- `[NOT IMPLEMENTED]` Any external AI provider, by policy.
- `[NOT IMPLEMENTED]` Tools that publish, like, reply, edit or send messages.
  Only read-only local/social/web tools exist, so write-confirmation flows are
  not implemented. `web_page` performs one explicit user-initiated server-side
  fetch of a pasted public HTTPS page and returns text only.
- `[NOT IMPLEMENTED]` Multi-step agent loops with tool-call planning from the
  model; tool actions are started from the explicit Local tools UI, not
  automatic model-generated writes.

## 5. Deliberate constraints

- `[VERIFIED]` No silent fallback: when no model is installed, the manifest is
  unavailable, files fail integrity checks, or the worker errors, the composer
  refuses to send and shows a visible reason and recovery path.
- `[VERIFIED]` The runtime-verified model is a 135M-parameter model, suitable
  only for short local conversations and not comparable to large desktop
  models; the UI says so.
- `[VERIFIED]` Token counts appear only when the local tokenizer reports them;
  no context percentage is invented.
- `[UNVERIFIED]` The explicit web page reader's DNS/redirect guards are
  best-effort; DNS rebinding between lookup and fetch was not adversarially
  tested.
