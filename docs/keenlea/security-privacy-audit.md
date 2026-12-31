# Keenlea — Security and Privacy Audit (Phase 7)

Audit date: 2026-12-29 (final QA pass 2026-12-30/31). This is a source review of
the implemented tree plus the runtime evidence listed in `testing.md`. It is
not a third-party certification. Labels: `[VERIFIED]` observed in
code/runtime, `[UNVERIFIED]` not tested, `[BLOCKED]` environment not available,
`[NOT IMPLEMENTED]` out of scope.

## 1. Data boundary

- `[VERIFIED]` Keenlea conversations, messages, attachments, memories, settings
  and verified model files live in browser-origin IndexedDB `keenlea-local`
  (stores: `conversations`, `messages`, `attachments`, `memories`, `settings`,
  `modelFiles`, `modelPartials`, `installs`). Keenlea does not write them to
  Supabase, cookies, localStorage or a server database.
- `[VERIFIED]` Prompts, replies, transcripts, images and memory are never sent
  to a De'System server route, server action or third party for inference.
  Inference runs only in the browser Web Worker. `src/lib/keenlea` has three
  network calls:
  1. `manifest.ts` → same-origin `/keenlea/models.json`;
  2. `model-store.ts` → the pinned HTTPS Hugging Face file URL from the
     reviewed manifest, only after explicit user consent;
  3. `browser-provider.ts` → same-origin `HEAD` of the bundled ORT WASM asset.
- `[VERIFIED]` `env.allowRemoteModels = false` in the worker, so the
  Transformers.js pipeline cannot fetch a model from a remote hub at inference
  time.
- `[VERIFIED]` No AI API key, provider SDK or server inference route exists in
  the repository or in `.env.example`.
- `[VERIFIED]` Exactly two server actions exist for Keenlea's explicit context
  tools, both in `src/lib/actions/keenlea-context.ts`. Neither performs AI
  processing, neither stores content on the server, both require a signed-in
  user and apply `actionRateLimit`:
  - `getKeenleaSocialContext` (60 reads / 10 min): accepts only a
    `/posts/<uuid>` or `/suggy/<uuid>` path/id, normalises URLs to those paths,
    and returns content through the existing permission-checked data loaders
    (`getPostConversation` / `getSuggySignalById`). The returned text is sent
    only from the browser to the local model.
  - `fetchKeenleaWebPage` (20 reads / 10 min): explicitly fetches one public
    `https://` page that the signed-in member pasted, after clicking **Read**
    in the Local tools popover. The UI discloses "One public https:// page is
    fetched by this app, reduced to text and given only to the local model. No
    AI service sees it." The action rejects non-HTTPS URLs, loopback/private/
    link-local/raw-IP/single-label hosts, resolves DNS and rejects private
    addresses, follows redirects only manually (max 3) with the same checks on
    each hop, caps the response at 400 KB, strips HTML to 8,000 characters and
    returns text. This is a deliberate server-side public page fetch, not an
    AI provider call; it is the only feature that contacts an arbitrary external
    origin on explicit user request. `[UNVERIFIED]` DNS rebinding between the
    DNS lookup and the fetch call remains a theoretical residual risk; no
    untrusted test against this path was executed beyond the unit tests.
- `[VERIFIED]` The completed generation/cancel network trace in QA2B contained
  only same-origin `localhost:3000` requests and existing `supabase.co` auth
  requests, and no request body contained the test prompt. Model file requests
  to `huggingface.co` occurred only during the earlier install flow, not during
  chat and not during QA3/QA4.

## 2. Local storage honesty

- `[VERIFIED]` Storage is **not** encrypted at rest by Keenlea. The Privacy
  panel and `setup.md` state that anyone with access to this browser profile or
  developer tools may read it. No encryption is claimed in UI copy or docs.
- `[UNVERIFIED]` Behaviour under real browser quota eviction.
- `[VERIFIED]` **Delete local Keenlea data** requires confirmation, clears every
  Keenlea store and unloads/removes installed models; QA3 verified all eight
  stores return to zero. It does not delete the De'System account or social
  data.
- `[VERIFIED]` **Export local data** downloads a plain-text JSON file
  (`keenlea-export-YYYY-MM-DD.json`) containing conversations, messages,
  memories and only three safe settings (`memoryEnabled`, `sidebarCollapsed`,
  `wifiOnly`). Model weights and attachment binaries are excluded. QA4 opened
  the downloaded file and verified schema and counts; export made no network
  request.
- `[VERIFIED]` **Import** validates the JSON schema (`validateKeenleaExport`),
  requires an explicit checkbox acknowledgement before enabling
  **Import and replace local data**, replaces conversations/messages/memories/
  safe settings, drops unknown setting keys, and preserves installed model
  files. QA4 verified invalid JSON, wrong schema, unknown setting-key drop and
  post-import Wi-Fi preference sync.
- `[VERIFIED]` Attachment binaries are not stored in IndexedDB until a message
  is actually sent; with the verified text-only model, images stay in memory as
  a local preview and sending is blocked, so no attachment row is written.

## 3. Model supply chain

- `[VERIFIED]` The reviewed manifest pins three text models
  (`smollm2-135m-q8`, `qwen3.5-0.8b-text-q4f16`, `qwen3.5-4b-q4`). Model files
  are accepted only from HTTPS URLs under `https://huggingface.co/` in the
  reviewed manifest; `parseManifest` rejects non-HTTPS URLs, `..` paths,
  invalid hashes and inconsistent totals. On 2026-12-31 all 12 non-LFS manifest
  files were fetched from their pinned URLs and matched the pinned sizes and
  SHA-256 values, and all 10 LFS files matched Hugging Face tree sizes and
  `lfs.oid` values. Only `smollm2-135m-q8` was installed and runtime-tested in
  the browser; the Qwen entries were not downloaded or executed
  (`[UNVERIFIED]` runtime).
- `[VERIFIED]` Every file's bytes are SHA-256 hashed and size-checked before it
  is stored, and re-checked on load, so a same-size tampered blob is detected.
  QA3 tampered one byte of the same-size `config.json` (861 bytes) and observed
  `Error` with the exact integrity guidance; a fresh profile recovered after
  **Retry manifest**.
- `[VERIFIED]` No installer script is downloaded or executed. No
  `curl | sh`, `irm | iex` or package-manager command is run by the app.
- `[VERIFIED]` ORT WASM assets are self-hosted under `public/keenlea/ort/`; no
  CDN is required at inference time. `[UNVERIFIED]` independent review of the
  upstream ONNX Runtime WASM binary contents.

## 4. Local server and bridge boundary

- `[VERIFIED]` The browser never calls a Strata endpoint.
  `StrataBridgeProvider` requires an injected bridge transport and returns
  `DISCONNECTED` when none exists. Unit test covers this; diagnostics renders
  the blocked state and never claims Strata is connected.
- `[BLOCKED]` No desktop bridge is implemented, so per-session bearer tokens,
  strict `Host`/`Origin` checks, loopback-only binding, request-size limits and
  DNS-rebinding defence are documented requirements but not running code. This
  is stated as blocked in `setup.md` and the UI.
- `[NOT IMPLEMENTED]` Free-form external AI provider addresses are rejected by
  design; there is no input for them.

## 5. Web application risks

| Risk | Status | Note |
| --- | --- | --- |
| XSS through model output | `[VERIFIED]` mitigated | Markdown is parsed by `src/lib/keenlea/markdown.ts` into typed nodes and rendered as React elements; raw HTML is not rendered; `isSafeMarkdownUrl` blocks unsafe link schemes (unit test). |
| Secrets in client bundle or logs | `[VERIFIED]` none present | No AI credentials exist; the service role key is never imported by Keenlea; diagnostics show runtime facts, not keys. |
| Prompt injection causing actions | `[VERIFIED]` mitigated | `src/lib/keenlea/tools.ts` has a fixed registry (`local_time`, `calculator`, `social_context`, `web_page`) with schema validation, permission metadata, timeouts and cancellation. No terminal, filesystem, code execution, publishing, liking or replying tool exists. |
| Unauthorised social data read | `[VERIFIED]` mitigated | Context action authenticates, rate-limits, accepts only post/signal paths and uses existing permission-checked loaders. |
| SSRF through explicit web page reader | `[VERIFIED]` mitigated best-effort | HTTPS only; blocked host list; DNS resolution rejects loopback/private/link-local/multicast/reserved addresses; manual redirect validation each hop (max 3); 9 s timeout; 400 KB streamed cap. `[UNVERIFIED]` residual DNS-rebinding window and redirect edge cases under adversarial hosting. |
| Attachment upload escape | `[VERIFIED]` | Image attachments stay local; nothing is uploaded to Supabase Storage by Keenlea. |
| Path traversal via model files | `[VERIFIED]` | Manifest parser rejects `..` and absolute path escapes; stored file keys come from the validated manifest. |
| Model output rendered as HTML | `[VERIFIED]` | Typed Markdown AST only; links use safe schemes; raw HTML shown as text. |

## 6. Privacy policy / claim audit

- `[VERIFIED]` The UI shows real runtime status and does not claim encryption,
  certification, benchmarking, device support or model quality that was not
  observed. Blocked capabilities have visible reasons.
- `[VERIFIED]` No subscription plan entitlement check exists in Keenlea code
  (`rg` over `src/lib/keenlea` and `src/components/keenlea` finds no plan
  reads), and QA4 found no upgrade wording in the rendered workspace or
  diagnostics.
- `[UNVERIFIED]` Formal WCAG 2.2 AA conformance was not audited with assistive
  technology or a third-party tool. Automated DOM checks in QA4 passed for
  accessible names, landmarks, long-title truncation with ellipsis, RTL logical
  layout and reduced motion on Chrome 140; screen-reader testing on physical
  devices remains outstanding.
- `[VERIFIED]` Existing auth, messaging and navigation remain separate from
  Keenlea; Keenlea UI additions do not change the social sidebar contract.

## 7. Open items

1. `[BLOCKED]` Desktop bridge security cannot be tested without a Strata
   installation and bridge.
2. `[UNVERIFIED]` Screen-reader pass on physical devices and full WCAG 2.2 AA
   audit with assistive technology.
3. `[UNVERIFIED]` Real low-memory / quota-eviction behaviour.
4. `[UNVERIFIED]` Independent review of the ONNX WASM assets beyond source
   origin and self-hosting.
5. `[UNVERIFIED]` Adversarial DNS-rebinding test of the explicit web page
   reader against a hostile DNS server.
