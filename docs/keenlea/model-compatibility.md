# Keenlea — Model Compatibility Report (Phase 7)

Audit date: 2026-12-29. This report records what was verified for the single
approved local model and the limits of the compatibility logic. It makes no
model-quality claim and no benchmark claim.

## 1. Approved model

| Field | Value | Label |
| --- | --- | --- |
| Model id | `smollm2-135m-q8` (SmolLM2-135M-Instruct) | `[VERIFIED]` manifest |
| Publisher | HuggingFaceTB | `[VERIFIED]` |
| Revision | `12fd25f77366fa6b3b4b768ec3050bf629380bac` | `[VERIFIED]` pinned |
| Licence | Apache-2.0 (`licenceUrl` recorded in manifest) | `[VERIFIED]` Hub metadata |
| Architecture / parameters | Llama (SmolLM2), 135M | `[VERIFIED]` |
| Format / quantisation | ONNX, dynamic int8 `q8` (`onnx/model_quantized.onnx`) | `[VERIFIED]` |
| Runtime | `browser-transformers` / `text-generation` / `device: wasm` / `dtype: q8` | `[VERIFIED]` |
| Download size | 139,257,949 bytes total (formatted as `133 MB` by `formatKeenleaBytes`) | `[VERIFIED]` manifest sum |
| Largest file | `onnx/model_quantized.onnx` 137,147,981 bytes, SHA-256 `ecc1a19eece6494e2963cf74f78ace35916e8d0b803168ddd41db00979f18e39` | `[VERIFIED]` |
| Other files | `tokenizer.json` 2,104,556 B; `tokenizer_config.json` 3,764 B; `config.json` 861 B; `special_tokens_map.json` 655 B; `generation_config.json` 132 B — all SHA-256 pinned | `[VERIFIED]` |
| Context window | Max 8,192 tokens; app recommended/default window 2,048 tokens, minus 256-token reserve in `effectiveContextWindow` | `[VERIFIED]` manifest + code |
| Memory estimate | 634,173,005 bytes (~605 MiB) = weights + estimated KV cache for 2,048 tokens + 256 MiB runtime overhead + 128 MiB safety margin | `[UNVERIFIED]` estimate only; the UI labels it as an estimate and does not claim a measurement |
| Modalities | `text` only | `[VERIFIED]` |
| Languages | English-focused/limited small model; not verified multilingual | `[UNVERIFIED]` accuracy/localization |
| Installed size on disk | 6 files in IndexedDB `modelFiles` store after install | `[VERIFIED]` QA |
| Runtime result on host | Real local text generation completed via WASM worker; response streamed and persisted | `[VERIFIED]` QA2B (see testing.md) |

## 2. Compatibility logic (`browser-provider.ts`)

The provider evaluates `checkCompatibility()` before an install starts and maps
blockers to `INSUFFICIENT_RESOURCES` without downloading anything. Checks:

- `[VERIFIED]` Required browser APIs: Web Worker, WebAssembly, IndexedDB and
  Web Crypto. Missing APIs block installation/inference and the provider reports
  `DISCONNECTED`.
- `[VERIFIED]` Reported device memory: if `navigator.deviceMemory` is a positive
  number, the model estimate must fit within 50% of reported memory; otherwise
  the check adds a warning that memory cannot be verified.
- `[VERIFIED]` Origin storage: `navigator.storage.estimate()` usage/quota is
  checked; free space must cover the manifest download size plus a 64 MiB
  safety margin. Failure to read storage adds a warning.
- `[VERIFIED]` Wi-Fi-only preference: enforced only when the browser reports a
  connection type (allows `wifi`/`ethernet`, blocks others). When no connection
  type is reported, a warning is shown instead of pretending enforcement.
- `[VERIFIED]` Runtime check before load: installed file records, exact byte
  sizes and SHA-256 of the stored blob bytes are re-verified; mismatch puts the
  provider in `ERROR` (`MODEL_FILES_INVALID`) and disables sending with a
  visible repair reason.

## 3. Model management behavior

- `[VERIFIED]` Manifest fetched same-origin from `/keenlea/models.json` and
  validated; failures show `Error` with **Retry manifest**; no model cards are
  invented while the manifest is unavailable.
- `[VERIFIED]` Explicit consent checkbox is required before download.
- `[VERIFIED]` Download supports pause, resume, cancel (partials removed) and
  retry; complete verified files are skipped on retry. File chunks are hashed
  with SHA-256 and compared to the manifest before being stored as verified.
- `[VERIFIED]` Test-load in the worker occurs before the model is reported
  `Ready`; load failures map to `ERROR` or `INSUFFICIENT_RESOURCES` with a next
  step and preserved data.
- `[VERIFIED]` Removal requires confirmation naming file size and how many
  local conversations reference the model; removing deletes only install
  record/files/partials and keeps conversations and memory.
- `[VERIFIED]` Same-size tampering of an installed blob is detected on reload
  via blob byte hashing (not just metadata); UI shows recovery guidance and the
  composer refuses to send.

## 4. Unavailable / unverified model classes

| Class | Status | Reason |
| --- | --- | --- |
| Additional text models | `[NOT IMPLEMENTED]` in catalogue; manifest supports only entries passing schema and pinned-hash rules | Only the one model above was verified end-to-end; adding another requires metadata/hashing and runtime testing |
| Vision / multimodal models | `[BLOCKED]` | No verified local vision model/runtime; image attachments stay local and are gated with a text-only explanation |
| ASR models (e.g. Whisper) | `[BLOCKED]` | No verified local ASR engine/runtime installed (WhisperFlow not detected) |
| TTS voices | `[BLOCKED]` | No verified local TTS voice engine |
| Video/FFmpeg analysis | `[BLOCKED]` | No verified FFmpeg/media pipeline or vision model |
| Embeddings | `[BLOCKED]` | No verified local embeddings model installed |
| WebGPU-accelerated variants | `[UNVERIFIED]` | Worker uses WASM; health check only probes WebGPU availability |
| Strata-hosted models | `[BLOCKED]` | Strata not installed; no authenticated desktop bridge exists in this repo |
| Native mobile/desktop models | `[BLOCKED]` / `[NOT IMPLEMENTED]` | No verified native runtime/device |

## 5. Quality and performance disclaimer

- `[UNVERIFIED]` Response quality, accuracy, hallucination rate, latency and
  tokens/second have not been benchmarked. The model is a 135M-parameter
  instruction model intended for short local conversations; the UI copy says
  it is not a substitute for larger desktop models.
- `[UNVERIFIED]` Behaviour on low-memory devices, mobile WebViews, long
  multi-turn contexts or non-English input has not been measured.
