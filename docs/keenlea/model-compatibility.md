# Keenlea — Model Compatibility Report (Phase 7)

Audit date: 2026-12-29; final pass 2026-12-31. This report records what was
verified for the models pinned in `public/keenlea/models.json` and the limits
of the compatibility logic. It makes no model-quality claim and no benchmark
claim.

## 1. Models pinned in the manifest

`[VERIFIED]` The manifest contains three text-generation entries. Their file
lists, byte sizes, pinned Hugging Face revisions and SHA-256 values were checked
against the pinned revisions on 2026-12-31: all 12 non-LFS files were fetched
from their pinned URLs and their SHA-256/size matched; all 10 LFS files matched
Hugging Face tree sizes and `lfs.oid` values (the multi-hundred-MB/GiB weight
files were not downloaded). Only `smollm2-135m-q8` was installed, verified,
loaded and exercised end to end in the browser QA.

### 1a. `smollm2-135m-q8` — runtime-verified `[VERIFIED]`

| Field | Value | Label |
| --- | --- | --- |
| Model id | `smollm2-135m-q8` (SmolLM2-135M-Instruct) | `[VERIFIED]` manifest |
| Publisher | HuggingFaceTB | `[VERIFIED]` |
| Revision | `12fd25f77366fa6b3b4b768ec3050bf629380bac` | `[VERIFIED]` pinned |
| Licence | Apache-2.0 (`licenceUrl` recorded in manifest) | `[VERIFIED]` |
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

### 1b. `qwen3.5-0.8b-text-q4f16` — catalogued, not runtime-verified

| Field | Value | Label |
| --- | --- | --- |
| Model id | `qwen3.5-0.8b-text-q4f16` (Qwen 3.5 0.8B Instruct, text) | `[VERIFIED]` manifest |
| Source / publisher | `onnx-community/Qwen3.5-0.8B-Text-ONNX` / Qwen | `[VERIFIED]` manifest |
| Revision | `25cdf33f386b487a25f3d743e86442517bdb77ff` | `[VERIFIED]` pinned |
| Licence | Apache-2.0 | `[VERIFIED]` manifest |
| Architecture / parameters | Qwen 3.5 text-only, 0.8B | `[VERIFIED]` manifest metadata |
| Format / quantisation | ONNX Q4 with fp16 activations (`dtype: q4f16`) | `[VERIFIED]` manifest |
| Runtime | `browser-transformers` / `text-generation` / `device: wasm` | `[VERIFIED]` manifest |
| Download size | 489,175,412 bytes total across 7 files (formatted ~466 MB) | `[VERIFIED]` manifest sum + HF tree sizes |
| Context window | Max 32,768 tokens; app recommended window 2,048 tokens | `[VERIFIED]` manifest |
| Memory estimate | 1,040,187,392 bytes (~992 MiB) — estimate only | `[UNVERIFIED]` estimate only |
| Modalities | `text` only | `[VERIFIED]` manifest |
| Download / install / load / generation in Keenlea | Not exercised in final browser QA | `[UNVERIFIED]` |
| Languages | Advertised multilingual; not verified on this device | `[UNVERIFIED]` |

### 1c. `qwen3.5-4b-q4` — catalogued, not runtime-verified

| Field | Value | Label |
| --- | --- | --- |
| Model id | `qwen3.5-4b-q4` (Qwen 3.5 4B Instruct) | `[VERIFIED]` manifest |
| Source / publisher | `onnx-community/Qwen3.5-4B-ONNX` / Qwen | `[VERIFIED]` manifest |
| Revision | `23ac3352f288351eddcdf141b32f4f66587f7e2d` | `[VERIFIED]` pinned |
| Licence | Apache-2.0 | `[VERIFIED]` manifest |
| Architecture / parameters | Qwen 3.5 multimodal build used here for text, 4B | `[VERIFIED]` manifest metadata |
| Format / quantisation | ONNX Q4 decoder + embeddings with external data (`dtype: q4`) | `[VERIFIED]` manifest |
| Runtime | `browser-transformers` / `text-generation` / `device: wasm` | `[VERIFIED]` manifest |
| Download size | 3,128,358,901 bytes total across 9 files (~2.9 GiB) | `[VERIFIED]` manifest sum + HF tree sizes |
| Context window | Max 32,768 tokens; app recommended window 2,048 tokens | `[VERIFIED]` manifest |
| Memory estimate | 3,997,319,837 bytes (~3.72 GiB) — estimate only; the manifest notes it needs a 16 GB desktop | `[UNVERIFIED]` estimate only |
| Modalities | `text` only in Keenlea (`runtime.task: text-generation`) | `[VERIFIED]` manifest |
| Download / install / load / generation in Keenlea | Not attempted (multi-GB download); requires a device that passes the resource check | `[UNVERIFIED]` |
| Languages | Advertised multilingual; not verified on this device | `[UNVERIFIED]` |

## 2. Compatibility logic (`browser-provider.ts`)

The provider evaluates `checkCompatibility()` before an install starts and maps
blockers to `INSUFFICIENT_RESOURCES` without downloading anything. `[VERIFIED]`
source review:

- `[VERIFIED]` Required browser APIs: Web Worker, WebAssembly, IndexedDB and
  Web Crypto. Missing APIs block installation/inference and the provider reports
  `DISCONNECTED`.
- `[VERIFIED]` Reported device memory: if `navigator.deviceMemory` is a positive
  number, the model's memory estimate must fit within 50% of reported memory,
  otherwise the install is **blocked**; if memory is not reported, a warning is
  shown that the memory budget cannot be verified automatically.
- `[VERIFIED]` Origin storage: `navigator.storage.estimate()` usage/quota is
  checked; free space must cover the manifest download size plus a 64 MiB
  safety margin, otherwise the install is **blocked**. Failure to read storage
  adds a warning.
- `[VERIFIED]` Wi-Fi-only preference: when enabled and the browser reports a
  connection type other than `wifi`/`ethernet`, the install is **blocked** with
  a reason; when the browser reports no connection type, a warning says the
  preference cannot be enforced.
- `[VERIFIED]` Runtime check before load: installed file records, exact byte
  sizes and SHA-256 of the stored blob bytes are re-verified; mismatch puts the
  provider in `ERROR` (`MODEL_FILES_INVALID`) and disables sending with a
  visible repair reason.

## 3. Model management behavior

- `[VERIFIED]` Manifest fetched same-origin from `/keenlea/models.json` and
  validated; failures show `Error` with **Retry manifest**; no model cards are
  invented while the manifest is unavailable.
- `[VERIFIED]` Explicit consent checkbox is required before download for the
  chosen model.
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
| Qwen entries in the catalogue | Metadata/hashes `[VERIFIED]`; runtime `[UNVERIFIED]` | Pinned in the manifest and schema-checked; not downloaded/loaded/generated in final browser QA |
| Additional text models beyond the three manifest entries | `[NOT IMPLEMENTED]` | Adding another requires reviewed metadata/hashes and runtime testing |
| Vision / multimodal models | `[BLOCKED]` | No verified local vision model/runtime; image attachments stay local and are gated with a text-only explanation (the Qwen 4B build is used only for text and was not runtime-tested) |
| ASR models (e.g. Whisper) | `[BLOCKED]` | No verified local ASR engine/runtime installed (WhisperFlow not detected) |
| TTS voices | `[BLOCKED]` | No verified local TTS voice engine |
| Video/FFmpeg analysis | `[BLOCKED]` | No verified FFmpeg/media pipeline or vision model |
| Embeddings | `[BLOCKED]` | No verified local embeddings model installed |
| WebGPU-accelerated variants | `[UNVERIFIED]` | Manifest entries use `device: "wasm"`; health check only probes WebGPU availability |
| Strata-hosted models | `[BLOCKED]` | Strata not installed; no authenticated desktop bridge exists in this repo |
| Native mobile/desktop models | `[BLOCKED]` / `[NOT IMPLEMENTED]` | No verified native runtime/device |

## 5. Quality and performance disclaimer

- `[UNVERIFIED]` Response quality, accuracy, hallucination rate, latency and
  tokens/second have not been benchmarked for any model. The runtime-verified
  model is a 135M-parameter instruction model intended for short local
  conversations; the UI copy says it is not a substitute for larger desktop
  models.
- `[UNVERIFIED]` Behaviour on low-memory devices, mobile WebViews, long
  multi-turn contexts or non-English input has not been measured.
