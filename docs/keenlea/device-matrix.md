# Keenlea — Device and Browser Matrix (Phase 7)

Audit date: 2026-12-29 (final QA pass 2026-12-30/31). No claim below is a certification or a performance
benchmark. Rows marked `[UNVERIFIED]` were not tested on that environment;
`[BLOCKED]` means the hardware/runtime/device was unavailable.

| Environment | UI shell | Local inference | Evidence / label |
| --- | --- | --- | --- |
| Windows desktop, Chrome `140.0.7339.128`, 1440×1000, 4 logical cores, 7.9 GB RAM (implementation host) | Full workspace, sidebar, panels, model manager, mobile drawer (emulated) | `[VERIFIED]` real browser text inference using `SmolLM2-135M-Instruct` q8 ONNX on CPU WebAssembly in a Web Worker; installed model persisted with 6 verified files; load, streaming, cancel, persistence, local DB and copy/share fallbacks exercised | Browser QA runs on this host; see `docs/keenlea/testing.md` |
| Headless Chrome 140 (same host, CDP QA profiles) | `[VERIFIED]` | `[VERIFIED]` WASM text generation, tamper detection, failure/recovery and UX checks | QA2B/QA3/QA4 scripts and logs (QA harness kept outside the repo) |
| Chrome 390×844 mobile emulation (DevTools metrics, DPR 2) | `[VERIFIED]` responsive workspace, off-canvas history drawer with backdrop, full thread view, panel fits viewport, no horizontal overflow | `[UNVERIFIED]` generation on emulated mobile profile (UI and persistence shared with desktop path) | QA4 mobile checks; physical device not used |
| Physical Android device / Capacitor WebView | `[UNVERIFIED]` | `[UNVERIFIED]` | `[BLOCKED]` `adb devices` reported no attached device; Capacitor shell loads the live site; no native inference plugin exists |
| iOS / iPadOS | `[NOT IMPLEMENTED]` native app; browser `[UNVERIFIED]` | `[UNVERIFIED]` | No iOS project/toolchain in repo |
| Microsoft Edge (desktop/mobile) | `[UNVERIFIED]` | `[UNVERIFIED]` | Chromium-based; not separately run |
| Firefox (desktop/Android) | `[UNVERIFIED]` | `[UNVERIFIED]` | Not run; `WebAssembly`, Workers, IndexedDB and Web Crypto are runtime-checked before Keenlea enables inference |
| Safari (macOS/iOS) | `[UNVERIFIED]` | `[UNVERIFIED]` | Not run; runtime capability check degrades to `DISCONNECTED` if APIs are missing |
| Low-memory device (≤4 GB) | `[UNVERIFIED]` | `[UNVERIFIED]` | Compatibility check warns/blocks using reported `deviceMemory` and storage estimate; allocation failures map to `INSUFFICIENT_RESOURCES` (`[VERIFIED]` code path, not device-tested) |
| Low-bandwidth / flaky network | Download pause/resume/cancel/partial cleanup / blocked-download error + Retry `[VERIFIED]` in earlier QA1 lifecycle run; multi-minute stall/retry observed on host | `[VERIFIED]` QA1 partial lifecycle (consent, blocked HF request/error + Retry, progress, pause/resume, cancel cleanup); full fresh reinstall not repeated in final audit; `[UNVERIFIED]` resume after browser reload | `[VERIFIED]` no cloud inference fallback; model downloads only from pinned HTTPS manifest URLs |
| Device/browser without Web Worker / WASM / IndexedDB / Web Crypto | `[UNVERIFIED]` source-reviewed: provider reports `DISCONNECTED` with explanation rather than faking readiness; not exercised in an old browser | `[UNVERIFIED]` fail-closed provider code path reviewed, not runtime-tested without those APIs | `src/lib/keenlea/browser-provider.ts` `runtimeAvailable()`; not physically tested in an old browser |
| WebGPU-capable hardware | n/a | `[UNVERIFIED]` runtime acceleration not enabled; diagnostics health check probes `navigator.gpu` and reports adapter availability honestly | Worker always requests `device: "wasm"` in the manifest runtime entry |
| Strata desktop provider | `[BLOCKED]` blocked card/copy only | `[BLOCKED]` no Strata installation or desktop bridge | `StrataBridgeProvider` returns `DISCONNECTED`; unit test verifies contract |
| WhisperFlow / local ASR | `[BLOCKED]` disabled voice control with reason | `[BLOCKED]` | Not installed; capability reports unavailable |
| Local TTS voices | `[BLOCKED]` read-aloud disabled with reason | `[BLOCKED]` | No verified local voice engine |
| FFmpeg / video / vision models | `[BLOCKED]` image attachment gated for text-only model; video/vision tools disabled with reasons | `[BLOCKED]` | No verified vision model or media pipeline |
| High-tier / large native models (Tier 2–4) | `[NOT IMPLEMENTED]` | `[BLOCKED]` | Outside verified host budget; no verified native runtime |

## Capability tiers

- `[VERIFIED]` Tier 0 = no compatible runtime (or Strata unavailable); Tier 1 =
  browser local runtime (Web Worker + WebAssembly + IndexedDB + Web Crypto),
  small text models only.
- `[UNVERIFIED]` Tier 2–4 behavior: hardware-tiered capability is derived from
  real runtime values only; no plan-based gating exists.

## Plan parity

- `[VERIFIED]` Keenlea never reads subscription plan entitlements for access
  decisions and shows no upgrade prompt. Diagnostics states "no plan-based AI
  lock is used"; QA4 checks the rendered UI for upgrade wording.
