# Keenlea — Feasibility Matrix (Phase 1)

Audit date: 2026-12-29. All runtime findings below were observed on the
implementation host (Windows) unless marked otherwise. No hardware inference
benchmark, model-quality claim or security certification is made here.

## 1. Host and runtime facts

| Item | Observation | Label |
| --- | --- | --- |
| Node | `v26.15.0`; npm available via `cmd /c npm` (PowerShell `.ps1` blocked) | `[VERIFIED]` |
| Host OS | Windows; C: 6.3 GB free, D: 7.7 GB free at audit time | `[VERIFIED]` |
| RAM | 7.9 GB total, ~2.5 GB free at audit time | `[VERIFIED]` |
| CPU / GPU | 4 logical cores reported by Chrome; NVIDIA GeForce GPU + Intel HD Graphics 520 listed by Windows | `[VERIFIED]` |
| Chrome | `140.0.7339.128` installed | `[VERIFIED]` |
| Browser WebGPU probe | Headless Chrome 140 on Windows with `--enable-unsafe-webgpu --enable-features=Vulkan` returned an Intel `gen-9` WebGPU adapter; `shader-f16` was **not** in the reported feature list. Normal user Chrome/WebView availability is not yet verified. | `[VERIFIED]` probe; `[UNVERIFIED]` production user availability |
| WebAssembly | `WebAssembly` available in Chrome | `[VERIFIED]` |
| Local tools | `ffmpeg`, `ffprobe`, `llama-cli`, `llama-server`, `ollama`, `whisper` not on PATH; `python` resolves to Windows Store stub (no version output) | `[VERIFIED]` |
| Android | Android SDK/JDK/Gradle exist at `D:\Users\SCORPTEC\android-toolchain`; `adb devices` showed no attached devices | `[VERIFIED]` |
| Existing HF cache | `~/.cache/huggingface/hub` contains Python-side caches: `openai/whisper-base` (~561 MB), Qwen3-TTS caches (~2.4–2.9 GB, some partial). These are not wired into the web app and not used by Keenlea. | `[VERIFIED]` directory/size inspection |
| Network | Hugging Face API and npm registry reachable from host (`200` responses) | `[VERIFIED]` |

## 2. Supported platforms and local runtime feasibility

| Platform | Local runtime path | Status / limits |
| --- | --- | --- |
| Desktop browser (Chromium/Edge/Firefox/Safari current) | Browser WebAssembly + optional WebGPU via `@huggingface/transformers` / `onnxruntime-web` | `[VERIFIED]` package availability (`@huggingface/transformers@4.4.0`, `onnxruntime-web@1.31.1` on npm); `[UNVERIFIED]` Next 16/Turbopack browser bundle and actual inference until the Phase 3 spike/test. Browser RAM quota is real: 8 GB host fits only small models; high-end Strata-class scope is not claimed. |
| Desktop native (`llama.cpp`/GGUF, Strata, FFmpeg) | Not present | `[BLOCKED]` no installed binary/app/bridge on host; no desktop packaging layer in repo. Provider interface can expose unavailable state and setup guidance only. |
| Android / Capacitor WebView | Browser WebView loading live site; no native inference plugin | `[BLOCKED]` no attached Android device, no native plugin, no verified model format/memory/thermal/background test. WebView browser runtime behavior is `[UNVERIFIED]`. Do not claim Strata or native mobile support. |
| iOS | No iOS project/toolchain | `[BLOCKED]` / `[NOT IMPLEMENTED]` |
| Browser Tier 2–4 labels | Tier 1 (browser WASM/WebGPU) is realistic for small text models; higher tiers require measured hardware/runtime budgets | `[UNVERIFIED]` for Tier 2–4; UI may derive labelled capability from real runtime values only and show warnings. |

## 3. Candidate verified model metadata (for browser text vertical slice)

Source: Hugging Face Hub API `?blobs=true` for
`HuggingFaceTB/SmolLM2-135M-Instruct`, revision
`12fd25f77366fa6b3b4b768ec3050bf629380bac` (queried 2026-12-29).

| Field | Value | Label |
| --- | --- | --- |
| Licence | Apache-2.0 (repo card metadata) | `[VERIFIED]` |
| Architecture / params | Llama / SmolLM2, 135M parameters, hidden 576, 30 layers, 9 attention heads, 3 KV heads | `[VERIFIED]` |
| Context window | `max_position_embeddings: 8192` in `config.json` | `[VERIFIED]` |
| Quantisation chosen | Transformers.js `dtype: q8` -> `onnx/model_quantized.onnx` (dynamic int8 ONNX) | `[VERIFIED]` file existence/size/hash; runtime inference `[UNVERIFIED]` until Phase 3 |
| Model file | 137,147,981 bytes; SHA-256 `ecc1a19eece6494e2963cf74f78ace35916e8d0b803168ddd41db00979f18e39` | `[VERIFIED]` Hub LFS metadata |
| Tokenizer / configs | `tokenizer.json` 2,104,556 bytes (SHA-256 computed locally `9ca9acdd...e47c`); `tokenizer_config.json` 3,764 bytes; `config.json` 861 bytes; `generation_config.json` 132 bytes; `special_tokens_map.json` 655 bytes (SHA-256 values pinned in Keenlea manifest) | `[VERIFIED]` bytes downloaded during audit for hashing |
| Download size | ~139.27 MB decimal (~132.82 MiB) including metadata files | `[VERIFIED]` sum from Hub files |
| Memory budget estimate | Weight ~137 MB + KV cache for 2048-token app context (~94 MB at fp32 estimate) + WASM/runtime overhead ~256 MiB + safety margin 128 MiB ≈ 600–650 MiB; recommend 1 GB available browser memory budget | `[UNVERIFIED]` estimate; must be validated by measured runtime and treated as a budgeting heuristic, not a guarantee |
| Languages | English-focused/limited small model; no verified multilingual claims | `[UNVERIFIED]` |
| Quantisation alternatives in repo | `model_q4f16.onnx` 117.7 MB (SHA-256 `9358...4ff7`), `model_q4.onnx` 182.1 MB, `model_int8.onnx` 137.1 MB | `[VERIFIED]` Hub metadata; not installed/tested |

The model manager must query this metadata at runtime from an approved
manifest (not hardcode a provider's live catalogue) and must show measured
download size, integrity hash, memory estimate and compatibility warning before
consent.

## 4. Local inference runtime library

- `[VERIFIED]` `@huggingface/transformers@4.4.0` is available on npm
  (unpacked ~11 MB), depends on `onnxruntime-web@1.31.1` (~150 MB unpacked) and
  supports browser `env.useCustomCache`, `env.allowRemoteModels`,
  `TextStreamer`, `InterruptableStoppingCriteria`, chat templates and
  `q8` (WASM default) ONNX inference.
- `[VERIFIED]` Default Transformers.js v4.4.0 WASM path is a jsDelivr CDN URL;
  Keenlea must self-host the ONNX WASM assets in `public/` to avoid runtime
  network dependency and to keep runtime truth consistent.
- `[VERIFIED]` Model cache keys are remote URLs (with
  `?__transformersjs_cache_version=1` added for `tokenizer_config.json`); a
  custom cache `match`/`put` adapter can serve verified local blobs keyed by
  model/revision/file while disabling remote model fetching.
- `[UNVERIFIED]` Next 16.4.6 + Turbopack bundling of `@huggingface/transformers`
  browser build and actual streaming speed/RAM on the 8 GB host. Phase 3 spike
  must verify or record the blocker.
- `[BLOCKED]` No `llama.cpp`/GGUF runtime for desktop native; no Strata bridge;
  no WhisperFlow; no native mobile ASR/TTS/media engine.

## 5. Strata verification (blocked)

- `[BLOCKED]` Strata is not installed on the audit host; no executable, bridge,
  health endpoint, docs or model catalogue were available to verify.
- `[UNVERIFIED]` OS support, API shape, loopback port, auth semantics, model
  catalogue, streaming and health-check behaviour cannot be assumed from
  generic OpenAI compatibility. Keenlea will ship a provider/bridge contract
  and explicit `DISCONNECTED`/`NOT IMPLEMENTED` UI states, not a direct browser
  endpoint or auto-installer.
- `[NOT IMPLEMENTED]` No `curl | sh`, `irm | iex` or downloaded installer will
  be run automatically.

## 6. WhisperFlow / ASR verification (blocked)

- `[BLOCKED]` WhisperFlow is not installed on the host; no licence file, API
  documentation, audio format/sample-rate support or local-only guarantee could
  be verified.
- `[VERIFIED]` Existing Python Hugging Face cache contains `openai/whisper-base`
  files (~561 MB), but no browser or app runtime is configured to use them and
  they are not part of the web app.
- `[UNVERIFIED]` Browser microphone capture via `MediaRecorder` is available in
  secure contexts; actual local ASR is unavailable until a verified local ASR
  engine is installed. UI will expose disabled voice controls with a reason
  and keep recordings local when implemented.

## 7. TTS and video/media verification

- `[BLOCKED]` Piper/Kokoro/other verified local TTS voices are not installed;
  browser `speechSynthesis` is not verified to be strictly on-device across
  platforms and won't be represented as Keenlea local TTS.
- `[BLOCKED]` FFmpeg/ffprobe not on PATH; no verified native media pipeline;
  `ffmpeg.wasm` not installed. Video UI will validate/preview locally only when
  a real implementation is available; transcript-only/vision-unavailable states
  must be explicit.

## 8. Hard limits and blockers

1. **Browser memory ceiling** — the host has 7.9 GB RAM; large MoE/long-context
   models are not realistic in this browser session and must not be
   recommended without a measured budget. `[VERIFIED]` host memory; `[BLOCKED]`
   high-tier inference.
2. **Disk budget** — 6.3 GB C: / 7.7 GB D: free; large quantised models and
   multiple modalities cannot be bundled or downloaded casually. Model manager
   must enforce available-storage checks. `[VERIFIED]`.
3. **No native bridge / hardware device** — Strata, native llama.cpp, mobile
   native runtimes and actual Android WebView tests are blocked. `[BLOCKED]`.
4. **No external inference** — no cloud fallback is permitted; if browser
   runtime fails, states must fail closed with setup path. `[VERIFIED]`
   product constraint.
5. **Existing shell regression risk** — adding Keenlea navigation/route must
   preserve auth, messaging and existing sidebar/mobile dock behaviour. Test
   with regression checks. `[VERIFIED]` existing route shell pattern.

## 9. Feasibility conclusion

A real local text vertical slice is feasible on this host **if** the browser
WASM/Transformers.js spike succeeds within the 8 GB memory and remaining disk
budget. Use `SmolLM2-135M-Instruct` q8 as the first approved browser model with
a ~133 MiB download after explicit consent and SHA-256 verification. Everything
outside browser text (native desktop, Strata, WhisperFlow, mobile native,
verified local ASR/TTS/video/vision) is `[BLOCKED]`/`[UNVERIFIED]` and must be
implemented behind interfaces with honest unavailable states, not simulated.
