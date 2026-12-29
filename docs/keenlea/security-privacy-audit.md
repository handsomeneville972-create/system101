# Keenlea — Security and Privacy Audit (Phase 7)

Audit date: 2026-12-29. This is a code review of the implemented tree plus the
runtime evidence listed in `testing.md`. It is not a third-party
certification. Labels: `[VERIFIED]` observed in code/runtime,
`[UNVERIFIED]` not tested, `[BLOCKED]` environment not available,
`[NOT IMPLEMENTED]` out of scope.

## 1. Data boundary

- `[VERIFIED]` All Keenlea data lives in browser-origin IndexedDB
  `keenlea-local` (stores: conversations, messages, attachments, memories,
  settings, model files, partials, installs). It is not written to Supabase.
- `[VERIFIED]` Prompts, replies, transcripts, images and memory are never sent
  to a De'System server route, server action or third party for inference.
  `src/lib/keenlea` contains exactly three `fetch` calls:
  1. `manifest.ts` → same-origin `/keenlea/models.json`;
  2. `model-store.ts` → the pinned HTTPS Hugging Face file URL from the
     manifest, after explicit user consent;
  3. `browser-provider.ts` → same-origin `HEAD` of the bundled ORT WASM.
- `[VERIFIED]` `env.allowRemoteModels = false` in the worker, so the
  Transformers.js pipeline cannot fetch a model from a remote hub at inference
  time.
- `[VERIFIED]` No AI API key, provider SDK or server inference route exists in
  the repository or in `.env.example`.
- `[VERIFIED]` The only server action is `src/lib/actions/keenlea-context.ts`.
  It authenticates, rate-limits (60 per 10 min), accepts only `/posts/<uuid>`
  and `/suggy/<uuid>`, and reads through the existing permission-checked data
  helpers. It performs no AI processing and stores nothing.

## 2. Local storage honesty

- `[VERIFIED]` Storage is **not** encrypted at rest by Keenlea. The Privacy panel
  and `setup.md` say so. No encryption is claimed anywhere in the UI.
- `[UNVERIFIED]` Behaviour under browser quota eviction.
- `[VERIFIED]` **Delete local Keenlea data** clears every Keenlea store and
  unloads models. It does not touch the De'System account or social data.
- `[VERIFIED]` Export writes a JSON file with conversations, messages, memories
  and three safe settings only. Model weights and attachment binaries are not
  included. Import validates the file, requires an explicit replacement
  acknowledgement and drops unknown setting keys.

## 3. Model supply chain

- `[VERIFIED]` Model files are accepted only from HTTPS URLs in the reviewed
  manifest; `parseManifest` rejects non-HTTPS URLs, `..` paths, invalid hashes
  and inconsistent totals.
- `[VERIFIED]` Every file's bytes are SHA-256 hashed and size-checked before it
  is stored, and re-checked on load, so a same-size tampered blob is detected.
- `[VERIFIED]` No installer script is downloaded or executed. No `curl | sh`,
  `irm | iex` or package-manager command is run by the app.
- `[VERIFIED]` ORT WASM assets are self-hosted under `public/keenlea/ort/`; no
  CDN is required at inference time.

## 4. Local server and bridge boundary

- `[VERIFIED]` The browser never calls a Strata endpoint. `StrataBridgeProvider`
  requires an injected bridge transport and returns `DISCONNECTED` when none
  exists. Unit test covers this.
- `[BLOCKED]` No desktop bridge is implemented, so per-session bearer tokens,
  strict `Host`/`Origin` checks, loopback-only binding, request-size limits and
  DNS-rebinding defence are documented requirements but not running code. This
  is stated as blocked in `setup.md` and the UI.
- `[NOT IMPLEMENTED]` Free-form external provider addresses are rejected by
  design; there is no input for them.

## 5. Web application risks

| Risk | Status | Note |
| --- | --- | --- |
| XSS through model output | `[VERIFIED]` mitigated | Markdown is parsed by `src/lib/keenlea/markdown.ts` into typed nodes and rendered as React elements; raw HTML is not rendered; `isSafeMarkdownUrl` blocks unsafe link schemes. |
| Secrets in client bundle or logs | `[VERIFIED]` none present | No AI credentials exist. Diagnostics show runtime facts, not keys. |
| Prompt injection causing actions | `[VERIFIED]` mitigated | `src/lib/keenlea/tools.ts` has a fixed registry (`local_time`, `calculator`, `social_context`) with schema validation, permission metadata, timeouts and cancellation. No terminal, filesystem or code execution tool exists. |
| Unauthorised social data read | `[VERIFIED]` mitigated | The context action accepts one item id, authenticates, rate-limits and uses existing RLS-scoped loaders. |
| Attachment upload escape | `[VERIFIED]` | Image attachments stay in IndexedDB; nothing is uploaded to Supabase Storage by Keenlea. |
| Path traversal via model files | `[VERIFIED]` | Manifest parser rejects `..` and absolute path escapes; stored file keys come from the validated manifest. |

## 6. Privacy policy claims

- `[VERIFIED]` The UI states "Local only" and shows real runtime status; it does
  not claim encryption, certification, benchmarking or device support that was
  not observed.
- `[VERIFIED]` No subscription plan check exists in Keenlea code, so the feature
  cannot be silently gated by plan.
- `[UNVERIFIED]` Formal WCAG 2.2 AA conformance was not audited with assistive
  technology. Keyboard paths, focus states, reduced motion and high-contrast
  classes are implemented; screen-reader testing on a device is outstanding.

## 7. Open items

1. `[BLOCKED]` Desktop bridge security cannot be tested without a bridge.
2. `[UNVERIFIED]` Screen-reader and RTL pass on real devices.
3. `[UNVERIFIED]` Quota-eviction and low-memory behaviour.
4. `[UNVERIFIED]` Independent review of the ONNX WASM assets beyond source
   origin and self-hosting.
