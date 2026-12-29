# Keenlea — Known Limitations (Phase 7)

Audit date: 2026-12-29. Every item that is not fully verified is listed here,
as the brief requires. Labels: `[VERIFIED]`, `[UNVERIFIED]`, `[BLOCKED]`,
`[NOT IMPLEMENTED]`.

## 1. Verified working

- `[VERIFIED]` One local text model (`smollm2-135m-q8`, ONNX int8) runs in a Web
  Worker on CPU WebAssembly in Chrome 140 on the implementation host, with
  SHA-256 verification, streaming, stop and local persistence.
- `[VERIFIED]` Conversation create, reopen, rename, delete, clear context,
  memory opt-in/out, export, import and full local delete.
- `[VERIFIED]` Tool registry: `local_time`, `calculator`, `social_context`, each
  validated with timeout and cancellation; no code execution.
- `[VERIFIED]` Plan parity: no subscription check and no upgrade prompt.

## 2. Blocked capabilities

| Capability | Status | Why |
| --- | --- | --- |
| Strata local provider | `[BLOCKED]` | Strata is not installed on the host and no desktop bridge exists in the repo. The adapter returns `DISCONNECTED` and the UI shows a blocked card. |
| Local speech recognition | `[BLOCKED]` | No verified local ASR engine. The voice control is disabled with a reason; no audio is uploaded. |
| Local text-to-speech | `[BLOCKED]` | No verified local voice engine. Read aloud is disabled with a reason. |
| Local vision | `[BLOCKED]` | No verified local vision model. Images stay local and are gated with a text-only explanation. |
| Video analysis | `[BLOCKED]` | No FFmpeg pipeline and no vision model, so neither transcript-only nor visual analysis can run. |
| Local embeddings | `[BLOCKED]` | No verified embeddings model. |

## 3. Unverified behaviour

- `[UNVERIFIED]` Resume of a partial model download after a full page reload.
- `[UNVERIFIED]` Inference on a physical Android device (`adb devices` reported
  none). The 390×844 emulated mobile layout was checked in the 2026-12-29 run;
  generation itself was not repeated on that width.
- `[UNVERIFIED]` Firefox, Safari, Edge and any iOS browser.
- `[UNVERIFIED]` Low-memory (≤4 GB) and storage-quota eviction behaviour.
- `[UNVERIFIED]` WebGPU acceleration; the worker requests `device: "wasm"`.
- `[UNVERIFIED]` Response quality, latency and tokens/second; no benchmark was
  run and none is claimed.
- `[UNVERIFIED]` Non-English quality. The installed model is English-focused.
- `[UNVERIFIED]` Export file contents: the export action ran, but the test
  browser panel saved no file, so the JSON was not opened.
- `[UNVERIFIED]` Import and resume-after-reload were not exercised in the
  2026-12-29 run.
- `[UNVERIFIED]` WCAG 2.2 AA conformance with real assistive technology; RTL and
  long-translation layout beyond the CSS rules.
- `[UNVERIFIED]` Encryption at rest: not implemented, and the UI says so.

## 4. Not implemented

- `[NOT IMPLEMENTED]` Native desktop app (no Electron/Tauri project).
- `[NOT IMPLEMENTED]` Native mobile inference adapter or Capacitor plugin. The
  Android app is a WebView shell that loads the live site.
- `[NOT IMPLEMENTED]` Additional models in the catalogue. Only one model has been
  verified end to end; adding another needs metadata, hashes and runtime tests.
- `[NOT IMPLEMENTED]` Multi-language UI; Keenlea follows the app locale where
  available but has no full translation set.
- `[NOT IMPLEMENTED]` Any external AI provider, by policy.

## 5. Deliberate constraints

- `[VERIFIED]` No silent fallback: when the runtime is unavailable the composer
  refuses to send and explains why.
- `[VERIFIED]` The model is a 135M-parameter model. It is suitable for short
  local conversations and is not comparable to large desktop models. The UI copy
  says this.
- `[VERIFIED]` Token counts appear only when the local tokenizer reports them;
  no context percentage is invented.
