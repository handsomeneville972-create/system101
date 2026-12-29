import {
  DownloadCancelledError,
  DownloadPausedError,
  KeenleaModelStore,
  ModelIntegrityError,
} from "./model-store";
import { fetchModelManifest } from "./manifest";
import {
  deleteModelFilesForModel,
  deleteInstalledModel,
} from "./db";
import type {
  KeenleaCapabilities,
  KeenleaChatMessage,
  KeenleaChatRequest,
  KeenleaChatResult,
  KeenleaDownloadProgress,
  KeenleaError,
  KeenleaHealthCheck,
  KeenleaModel,
  KeenleaModelManifest,
  KeenleaProvider,
  KeenleaResourceCompatibility,
  KeenleaStatusSnapshot,
  KeenleaStorageUsage,
  KeenleaUploadProvider,
} from "./types";
import type {
  KeenleaWorkerOutgoing,
  KeenleaWorkerRequest,
} from "./worker-protocol";

/**
 * [VERIFIED] Browser adapter backed by @huggingface/transformers 4.4.0 /
 * ONNX Runtime Web 1.31.1 (WASM) in a dedicated Web Worker. [VERIFIED]
 * Remote model fetching is disabled during inference; verified files are
 * served only through the custom IndexedDB cache. [UNVERIFIED] inference speed
 * and memory ceiling on low-memory/mobile devices until measured there.
 */

const RUNTIME_LABEL =
  "Browser WASM · Transformers.js 4.4.0 · ONNX Runtime Web 1.31.1";
const ORT_WASM_PATH = "/keenlea/ort/ort-wasm-simd-threaded.asyncify.wasm";

type ActiveChat = {
  requestId: string;
  accumulated: string;
  cancelled: boolean;
  onToken?: (text: string) => void;
  resolve: (result: KeenleaChatResult) => void;
  reject: (error: Error) => void;
  cancelTimer: ReturnType<typeof setTimeout> | null;
  removeAbort: () => void;
  finished: boolean;
};

function makeError(
  code: string,
  whatHappened: string,
  nextStep: string,
  options: {
    dataPreserved?: boolean;
    processingActive?: boolean;
    technical?: string;
  } = {},
): KeenleaError {
  return {
    code,
    message: whatHappened,
    whatHappened,
    dataPreserved: options.dataPreserved ?? true,
    processingActive: options.processingActive ?? false,
    nextStep,
    technical: options.technical,
  };
}

function getConnectionType(): string | null {
  if (typeof navigator === "undefined") return null;
  const connection = (navigator as Navigator & { connection?: { type?: string } })
    .connection;
  return connection?.type ? connection.type : null;
}

function getDeviceMemoryGb(): number | null {
  if (typeof navigator === "undefined") return null;
  const value = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}

export class BrowserLocalProvider implements KeenleaUploadProvider, KeenleaProvider {
  readonly id = "browser" as const;
  readonly name = "Browser · Local inference";

  private store = new KeenleaModelStore();
  private listeners = new Set<(status: KeenleaStatusSnapshot) => void>();
  private status: KeenleaStatusSnapshot;
  private manifest: KeenleaModelManifest | null = null;
  private manifestPromise: Promise<KeenleaModelManifest> | null = null;
  private worker: Worker | null = null;
  private workerReady: Promise<Worker> | null = null;
  private workerRequestId = 0;
  private pendingWorker = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >();
  private loadedModelId: string | null = null;
  private preferredModelId: string | null = null;
  private pendingModelId: string | null = null;
  private activeChat: ActiveChat | null = null;
  private wifiOnly = false;

  constructor() {
    // [VERIFIED] Deterministic SSR/first-render state; initialize() checks the
    // real browser runtime in an effect and updates the status.
    this.status = {
      status: "NOT_INSTALLED",
      modelId: null,
      modelName: null,
      detail: "Checking local runtime and installed models...",
      error: null,
      runtime: RUNTIME_LABEL,
      updatedAt: 0,
    };
  }

  setPreferences(preferences: { wifiOnly?: boolean }): void {
    if (typeof preferences.wifiOnly === "boolean") {
      this.wifiOnly = preferences.wifiOnly;
    }
  }

  subscribe(listener: (status: KeenleaStatusSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getStatus(): KeenleaStatusSnapshot {
    return { ...this.status };
  }

  private emit(next: Partial<KeenleaStatusSnapshot>): void {
    this.status = {
      ...this.status,
      ...next,
      runtime: RUNTIME_LABEL,
      updatedAt: Date.now(),
    };
    for (const listener of this.listeners) listener({ ...this.status });
  }

  private runtimeAvailable(): boolean {
    return (
      typeof window !== "undefined" &&
      typeof Worker !== "undefined" &&
      typeof WebAssembly !== "undefined" &&
      typeof indexedDB !== "undefined" &&
      typeof crypto !== "undefined" &&
      typeof crypto.subtle !== "undefined"
    );
  }

  async initialize(preferredModelId?: string | null): Promise<void> {
    if (!this.runtimeAvailable()) {
      this.emit({
        status: "DISCONNECTED",
        detail:
          "This browser does not expose the local runtime APIs Keenlea needs, so inference cannot run here.",
        error: makeError(
          "RUNTIME_UNAVAILABLE",
          "The browser is missing Web Worker, WebAssembly, IndexedDB or Web Crypto support.",
          "Open Keenlea in a current browser with storage enabled. Keenlea will never silently use another inference location.",
        ),
      });
      return;
    }
    if (preferredModelId !== undefined) this.preferredModelId = preferredModelId;
    try {
      const [models, installed] = await Promise.all([
        this.listModels(),
        this.store.listInstalled(),
      ]);
      const preferred =
        (this.preferredModelId &&
          models.find(
            (model) =>
              model.id === this.preferredModelId &&
              installed.some((entry) => entry.modelId === model.id),
          )) ||
        models.find((model) =>
          installed.some((entry) => entry.modelId === model.id),
        ) ||
        null;
      if (!preferred) {
        this.emit({
          status: "NOT_INSTALLED",
          modelId: null,
          modelName: null,
          detail: "No verified local model is installed. Download one to start.",
          error: null,
          progress: undefined,
          loadedBytes: undefined,
          totalBytes: undefined,
        });
        return;
      }
      this.preferredModelId = preferred.id;
      const verified = await this.store.verifyInstalledFiles(preferred);
      if (!verified) {
        this.emit({
          status: "ERROR",
          modelId: preferred.id,
          modelName: preferred.name,
          detail: "Installed model files are incomplete or do not match the approved manifest.",
          error: makeError(
            "MODEL_FILES_INVALID",
            "The installed model files are missing or do not match their verified sizes/hashes.",
            "Open Models and remove then reinstall this model. Existing conversations and memory are preserved.",
          ),
        });
        return;
      }
      this.emit({
        status: "INSTALLED",
        modelId: preferred.id,
        modelName: preferred.name,
        detail: "Model installed and verified. It loads into memory when you start a conversation.",
        error: null,
        progress: undefined,
        loadedBytes: undefined,
        totalBytes: preferred.downloadBytes,
      });
    } catch (error) {
      this.emit({
        status: "ERROR",
        detail: "Could not read the approved local model manifest or installed model state.",
        error: makeError(
          "MANIFEST_READ_FAILED",
          "Keenlea could not load its approved model manifest.",
          "Check your connection to this site and retry. No prompts or conversations were sent anywhere.",
          { technical: error instanceof Error ? error.message : String(error) },
        ),
      });
    }
  }

  setPreferredModel(modelId: string | null): void {
    this.preferredModelId = modelId;
    if (modelId && this.loadedModelId === modelId) return;
    if (modelId && this.loadedModelId && this.loadedModelId !== modelId) {
      void this.unloadModel();
    }
    if (!modelId) {
      this.emit({ modelId: null, modelName: null });
      return;
    }
    void this.store.getInstalled(modelId).then((installed) => {
      if (!installed) return;
      const model = this.manifest?.models.find((entry) => entry.id === modelId);
      if (this.status.status === "INSTALLED" || this.status.status === "NOT_INSTALLED") {
        this.emit({
          status: "INSTALLED",
          modelId,
          modelName: model?.name ?? modelId,
          detail: "Model installed and verified. It loads into memory when you start a conversation.",
          error: null,
        });
      }
    });
  }

  async listModels(): Promise<KeenleaModel[]> {
    if (this.manifest) return this.manifest.models;
    if (!this.manifestPromise) {
      this.manifestPromise = fetchModelManifest().then((manifest) => {
        this.manifest = manifest;
        return manifest;
      });
    }
    try {
      const manifest = await this.manifestPromise;
      return manifest.models;
    } catch (error) {
      this.manifestPromise = null;
      throw error;
    }
  }

  async refreshModels(): Promise<KeenleaModel[]> {
    this.manifest = null;
    this.manifestPromise = null;
    return this.listModels();
  }

  async getCapabilities(): Promise<KeenleaCapabilities> {
    const runtimeOk = this.runtimeAvailable();
    const text: KeenleaCapabilities["modalities"]["text"] = runtimeOk
      ? {
          available: true,
          status: "available",
          reason:
            "Small local text models can run in a dedicated browser worker through WebAssembly after a verified download.",
          modelId: this.preferredModelId ?? undefined,
        }
      : {
          available: false,
          status: "blocked",
          reason:
            "This browser lacks Web Worker, WebAssembly, IndexedDB or Web Crypto needed for local inference.",
          setupPath:
            "Use a current browser with storage enabled or a verified local desktop runtime.",
        };
    return {
      tier: runtimeOk ? 1 : 0,
      tierLabel: runtimeOk ? "Browser local runtime (Tier 1)" : "No compatible runtime (Tier 0)",
      tierReason: runtimeOk
        ? "Browser WebAssembly inference is available for small text models only. Higher tiers require verified native hardware/runtimes."
        : "The browser does not expose the required local runtime APIs.",
      runtime: RUNTIME_LABEL,
      streaming: runtimeOk,
      installable: runtimeOk,
      modalities: {
        text,
        vision: {
          available: false,
          status: "blocked",
          reason:
            "The verified browser model is text-only. No verified local vision model/runtime is installed on this device.",
          setupPath:
            "Verify and install a compatible local vision model in Models. Keenlea will not send images to an external service.",
        },
        asr: {
          available: false,
          status: "blocked",
          reason:
            "No verified local speech-recognition engine is installed on this device (WhisperFlow was not detected).",
          setupPath:
            "Install and verify a local ASR runtime on a supported desktop or mobile platform. Raw audio stays on the device.",
        },
        tts: {
          available: false,
          status: "blocked",
          reason:
            "No verified local text-to-speech voice engine is installed on this device.",
          setupPath:
            "Install a verified local TTS engine such as Piper or Kokoro with a compatible voice before read-aloud is enabled.",
        },
        video: {
          available: false,
          status: "blocked",
          reason:
            "No verified local video/FFmpeg pipeline or vision-capable model is installed on this device.",
          setupPath:
            "Use a verified local FFmpeg/media runtime and a vision-capable model; transcript-only analysis requires a local ASR engine.",
        },
        embeddings: {
          available: false,
          status: "unavailable",
          reason: "No verified local embeddings model is installed on this device.",
          setupPath: "Add a verified local embeddings model to the approved manifest and install it.",
        },
      },
    };
  }

  /* Worker lifecycle ------------------------------------------------------ */

  private terminateWorker(): void {
    const worker = this.worker;
    this.worker = null;
    this.workerReady = null;
    if (worker) {
      try {
        worker.terminate();
      } catch {
        /* already terminated */
      }
    }
    for (const pending of this.pendingWorker.values()) {
      pending.reject(new Error("The local inference worker was stopped."));
    }
    this.pendingWorker.clear();
    this.loadedModelId = null;
  }

  private handleWorkerMessage(message: KeenleaWorkerOutgoing): void {
    if (!message || typeof message !== "object") return;
    if (message.type === "response") {
      const pending = this.pendingWorker.get(message.id);
      if (!pending) return;
      this.pendingWorker.delete(message.id);
      if (message.ok) pending.resolve(message.result);
      else pending.reject(new Error(message.error ?? "Local worker request failed."));
      return;
    }
    if (message.type === "token") {
      const active = this.activeChat;
      if (!active || active.requestId !== message.requestId || active.finished) return;
      if (active.cancelled) return;
      active.accumulated += message.text;
      active.onToken?.(message.text);
      return;
    }
    if (message.type === "done") {
      const active = this.activeChat;
      if (!active || active.requestId !== message.requestId || active.finished) return;
      this.finishChat(active, {
        text: message.text || active.accumulated,
        cancelled: message.cancelled || active.cancelled,
        finishReason: message.cancelled || active.cancelled ? "cancelled" : message.finishReason,
      });
      if (this.loadedModelId) {
        this.emit({
          status: "READY",
          detail: "Ready · local inference on this device",
        });
      }
      return;
    }
    if (message.type === "error") {
      const active = this.activeChat;
      if (!active || active.requestId !== message.requestId || active.finished) return;
      const error = new Error(message.error);
      const partial = active.accumulated;
      this.cleanupChat(active);
      this.activeChat = null;
      active.reject(
        Object.assign(error, {
          partialText: partial,
        }),
      );
      if (this.loadedModelId) {
        this.emit({
          status: "READY",
          detail: "Ready · the previous local generation failed.",
          error: makeError(
            "GENERATION_FAILED",
            "The local model stopped while generating a response.",
            "Try again, shorten the message or compact the context. Completed text was preserved if any was produced.",
            { technical: message.error },
          ),
        });
      }
    }
  }

  private ensureWorker(): Promise<Worker> {
    if (this.worker && this.workerReady) return this.workerReady;
    if (typeof Worker === "undefined") {
      return Promise.reject(new Error("This browser does not support Web Workers."));
    }
    this.workerReady = new Promise<Worker>((resolve, reject) => {
      let worker: Worker;
      try {
        worker = new Worker(new URL("./keenlea.worker.ts", import.meta.url), {
          type: "module",
          name: "keenlea-local-inference",
        });
      } catch (error) {
        this.workerReady = null;
        reject(error instanceof Error ? error : new Error("Could not start the local inference worker."));
        return;
      }
      this.worker = worker;
      worker.onmessage = (event: MessageEvent<KeenleaWorkerOutgoing>) => {
        this.handleWorkerMessage(event.data);
      };
      worker.onerror = () => {
        const active = this.activeChat;
        if (active) {
          this.cleanupChat(active);
          this.activeChat = null;
          active.reject(new Error("The local inference worker crashed."));
        }
        this.terminateWorker();
        this.emit({
          status: "ERROR",
          detail: "The local inference worker stopped unexpectedly.",
          error: makeError(
            "WORKER_CRASHED",
            "The browser terminated the local inference worker.",
            "Check available memory and try again. The loaded model will be reloaded from verified local files; conversations are preserved.",
          ),
        });
      };
      const pingId = ++this.workerRequestId;
      const timer = setTimeout(() => {
        if (this.pendingWorker.has(pingId)) {
          this.pendingWorker.delete(pingId);
          this.terminateWorker();
          reject(new Error("Local inference worker did not respond."));
        }
      }, 10000);
      this.pendingWorker.set(pingId, {
        resolve: () => {
          clearTimeout(timer);
          resolve(worker);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      const ping: KeenleaWorkerRequest = { type: "ping", id: pingId };
      worker.postMessage(ping);
    });
    return this.workerReady;
  }

  private callWorker<T>(
    build: (id: number) => KeenleaWorkerRequest,
  ): Promise<T> {
    return this.ensureWorker().then(
      (worker) =>
        new Promise<T>((resolve, reject) => {
          const id = ++this.workerRequestId;
          this.pendingWorker.set(id, {
            resolve: (value) => resolve(value as T),
            reject,
          });
          worker.postMessage(build(id));
        }),
    );
  }

  private cleanupChat(active: ActiveChat): void {
    if (active.cancelTimer) {
      clearTimeout(active.cancelTimer);
      active.cancelTimer = null;
    }
    active.removeAbort();
  }

  private finishChat(
    active: ActiveChat,
    result: KeenleaChatResult,
  ): void {
    if (active.finished) return;
    active.finished = true;
    this.cleanupChat(active);
    if (this.activeChat === active) this.activeChat = null;
    active.resolve(result);
  }

  /* Model loading / inference -------------------------------------------- */

  private async loadModelInternal(model: KeenleaModel): Promise<void> {
    this.emit({
      status: "MODEL_LOADING",
      modelId: model.id,
      modelName: model.name,
      detail: "Loading verified model files into local memory in the background worker...",
      error: null,
      progress: undefined,
      loadedBytes: undefined,
      totalBytes: model.downloadBytes,
    });
    try {
      await this.callWorker<void>((id) => ({ type: "load", id, model }));
      this.loadedModelId = model.id;
      this.emit({
        status: "READY",
        modelId: model.id,
        modelName: model.name,
        detail: "Ready · local inference on this device",
        error: null,
        progress: undefined,
        loadedBytes: undefined,
        totalBytes: model.downloadBytes,
      });
    } catch (error) {
      this.terminateWorker();
      const message = error instanceof Error ? error.message : String(error);
      const lowMemory = /memory|allocation|out of bounds|rangeerror|heap/i.test(message);
      this.emit({
        status: lowMemory ? "INSUFFICIENT_RESOURCES" : "ERROR",
        detail: lowMemory
          ? "The browser could not allocate enough local memory to load this model."
          : "The model could not be loaded from verified local files.",
        error: makeError(
          lowMemory ? "INSUFFICIENT_RESOURCES" : "MODEL_LOAD_FAILED",
          lowMemory
            ? "Loading the model ran out of browser memory or the runtime rejected the allocation."
            : "Keenlea could not start the local model runtime.",
          lowMemory
            ? "Close other tabs or apps, then retry. You can also remove the model to free disk space. No data left this device."
            : "Open Models and retry loading the model, or reinstall it. Verified local files and conversations are preserved.",
          { technical: message },
        ),
      });
    }
  }

  async loadModel(modelId: string): Promise<void> {
    if (this.status.status === "MODEL_DOWNLOADING" || this.store.isDownloading()) return;
    if (this.activeChat) return;
    if (this.loadedModelId === modelId && this.worker) {
      this.emit({
        status: "READY",
        modelId,
        detail: "Ready · local inference on this device",
        error: null,
      });
      return;
    }
    if (!this.runtimeAvailable()) {
      this.emit({
        status: "DISCONNECTED",
        detail: "Local browser runtime is unavailable.",
        error: makeError(
          "RUNTIME_UNAVAILABLE",
          "The required local browser APIs are unavailable.",
          "Use a supported browser or a verified local desktop runtime.",
        ),
      });
      return;
    }
    let models: KeenleaModel[];
    try {
      models = await this.listModels();
    } catch {
      this.emit({
        status: "ERROR",
        detail: "Could not load the approved model manifest.",
        error: makeError(
          "MANIFEST_READ_FAILED",
          "Keenlea could not read its approved model manifest.",
          "Reload the page and try again. No prompts left the device.",
        ),
      });
      return;
    }
    const model = models.find((entry) => entry.id === modelId);
    if (!model) {
      this.emit({
        status: "ERROR",
        detail: "The selected model is not in the approved manifest.",
        error: makeError(
          "MODEL_NOT_IN_MANIFEST",
          "The selected model is not an approved local model.",
          "Choose a model from Models. Free-form external endpoints are out of scope.",
        ),
      });
      return;
    }
    const installed = await this.store.getInstalled(modelId);
    if (!installed) {
      this.emit({
        status: "NOT_INSTALLED",
        modelId: model.id,
        modelName: model.name,
        detail: "This model is not installed on this device.",
        error: makeError(
          "MODEL_NOT_INSTALLED",
          "The selected model has not been downloaded and verified on this device.",
          "Open Models and install the approved model after reviewing its size, licence and memory estimate.",
        ),
      });
      return;
    }
    const verified = await this.store.verifyInstalledFiles(model);
    if (!verified) {
      // [VERIFIED] Installed files whose bytes no longer match the pinned
      // manifest stay in ERROR instead of being reported as merely uninstalled.
      this.emit({
        status: "ERROR",
        modelId: model.id,
        modelName: model.name,
        detail: "Installed model files are incomplete or do not match the approved manifest.",
        error: makeError(
          "MODEL_FILES_INVALID",
          "The installed model files are missing or do not match their verified sizes/hashes.",
          "Open Models and remove then reinstall this model. Existing conversations and memory are preserved.",
        ),
      });
      return;
    }
    this.preferredModelId = model.id;
    if (this.loadedModelId && this.loadedModelId !== model.id) {
      await this.unloadModel();
    }
    await this.loadModelInternal(model);
  }

  async unloadModel(): Promise<void> {
    const active = this.activeChat;
    if (active) {
      this.cancel(active.requestId);
      this.terminateWorker();
      this.finishChat(active, {
        text: active.accumulated,
        cancelled: true,
        finishReason: "cancelled",
      });
    }
    if (this.worker) {
      try {
        await this.callWorker<void>((id) => ({ type: "unload", id }));
      } catch {
        this.terminateWorker();
      }
    }
    this.loadedModelId = null;
    const installed = this.preferredModelId
      ? await this.store.getInstalled(this.preferredModelId)
      : null;
    if (installed) {
      const model = this.manifest?.models.find((entry) => entry.id === installed.modelId);
      this.emit({
        status: "INSTALLED",
        modelId: installed.modelId,
        modelName: model?.name ?? installed.modelId,
        detail: "Model installed and verified. It loads again when needed.",
        error: null,
        progress: undefined,
      });
    } else {
      this.emit({
        status: "NOT_INSTALLED",
        modelId: null,
        modelName: null,
        detail: "No verified local model is installed.",
        error: null,
        progress: undefined,
      });
    }
    this.terminateWorker();
  }

  chatStream(request: KeenleaChatRequest): Promise<KeenleaChatResult> {
    if (!this.loadedModelId || !this.worker) {
      return Promise.reject(new Error("The local model is not loaded."));
    }
    if (this.activeChat) {
      return Promise.reject(new Error("A local generation is already running."));
    }
    this.emit({
      status: "PROCESSING",
      detail: "Generating locally on this device...",
      error: null,
      progress: undefined,
    });
    return new Promise<KeenleaChatResult>((resolve, reject) => {
      const onAbort = () => this.cancel(request.requestId);
      request.signal?.addEventListener("abort", onAbort, { once: true });
      const active: ActiveChat = {
        requestId: request.requestId,
        accumulated: "",
        cancelled: false,
        onToken: request.onToken,
        resolve,
        reject,
        cancelTimer: null,
        removeAbort: () => request.signal?.removeEventListener("abort", onAbort),
        finished: false,
      };
      this.activeChat = active;
      const message: KeenleaWorkerRequest = {
        type: "chat",
        requestId: request.requestId,
        messages: request.messages,
        maxNewTokens: request.maxNewTokens ?? 256,
        temperature: request.temperature,
        topP: request.topP,
      };
      this.worker?.postMessage(message);
    });
  }

  cancel(requestId: string): void {
    const active = this.activeChat;
    if (!active || active.requestId !== requestId || active.finished) return;
    active.cancelled = true;
    try {
      this.worker?.postMessage({ type: "cancel", requestId } satisfies KeenleaWorkerRequest);
    } catch {
      /* handled by the fallback timer */
    }
    if (active.cancelTimer) return;
    // [VERIFIED] If the busy local runtime cannot process the cooperative
    // cancel quickly, stop the worker so CPU work actually ends and preserve
    // whatever tokens already streamed to the UI.
    active.cancelTimer = setTimeout(() => {
      if (this.activeChat !== active || active.finished) return;
      const partial = active.accumulated;
      this.terminateWorker();
      active.finished = true;
      this.cleanupChat(active);
      this.activeChat = null;
      active.resolve({
        text: partial,
        cancelled: true,
        finishReason: "cancelled",
      });
      const installed = this.preferredModelId ?? this.status.modelId;
      this.emit({
        status: installed ? "INSTALLED" : "NOT_INSTALLED",
        modelId: installed,
        detail: installed
          ? "Generation stopped. The model was unloaded to halt processing and reloads when you send again."
          : "Generation stopped.",
        error: null,
      });
    }, 120);
  }

  async countTokens(messages: KeenleaChatMessage[]): Promise<number | null> {
    if (!this.loadedModelId || !this.worker) return null;
    try {
      const result = await this.callWorker<number | null>((id) => ({
        type: "countTokens",
        id,
        messages,
      }));
      return typeof result === "number" && Number.isFinite(result) ? result : null;
    } catch {
      return null;
    }
  }

  async listInstalledModels() {
    return this.store.listInstalled();
  }

  async checkCompatibility(
    model: KeenleaModel,
    options: { wifiOnly?: boolean; ignoreWifi?: boolean } = {},
  ): Promise<KeenleaResourceCompatibility> {
    const blockers: string[] = [];
    const warnings: string[] = [];
    if (!this.runtimeAvailable()) {
      blockers.push(
        "This browser lacks Web Worker, WebAssembly, IndexedDB or Web Crypto, so local inference cannot run here.",
      );
    }
    const deviceMemoryGb = getDeviceMemoryGb();
    if (deviceMemoryGb !== null) {
      const safeBudget = deviceMemoryGb * 1024 * 1024 * 1024 * 0.5;
      if (model.memoryEstimateBytes > safeBudget) {
        blockers.push(
          `Estimated memory (${Math.round(model.memoryEstimateBytes / 1024 / 1024)} MiB) exceeds the conservative share of reported device memory (${deviceMemoryGb} GB).`,
        );
      }
    } else {
      warnings.push(
        "Device memory is not reported by this browser; Keenlea cannot verify the memory budget automatically.",
      );
    }
    let storageAvailableBytes: number | null = null;
    let storageQuotaBytes: number | null = null;
    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        storageQuotaBytes = estimate.quota ?? null;
        storageAvailableBytes =
          typeof estimate.quota === "number" && typeof estimate.usage === "number"
            ? Math.max(0, estimate.quota - estimate.usage)
            : null;
        if (
          storageAvailableBytes !== null &&
          storageAvailableBytes < model.downloadBytes + 64 * 1024 * 1024
        ) {
          blockers.push(
            "Available origin storage is too small for this download plus a safety margin.",
          );
        }
      } catch {
        warnings.push("Browser storage capacity could not be measured.");
      }
    } else {
      warnings.push("Browser storage capacity could not be measured.");
    }
    const connectionType = getConnectionType();
    const wifiOnly = options.wifiOnly ?? this.wifiOnly;
    if (
      wifiOnly &&
      !options.ignoreWifi &&
      connectionType &&
      connectionType !== "wifi" &&
      connectionType !== "ethernet"
    ) {
      blockers.push(
        `Wi-Fi-only downloads are enabled, but this browser reports "${connectionType}". Connect to Wi-Fi or turn off Wi-Fi-only.`,
      );
    } else if (wifiOnly && !connectionType) {
      warnings.push(
        "Wi-Fi-only is enabled, but this browser does not report the connection type, so it cannot be enforced.",
      );
    }
    return {
      ok: blockers.length === 0,
      blockers,
      warnings,
      deviceMemoryGb,
      storageAvailableBytes,
      storageQuotaBytes,
      connectionType,
    };
  }

  async installModel(modelId: string): Promise<void> {
    if (this.store.isDownloading()) return;
    if (!this.runtimeAvailable()) {
      this.emit({
        status: "DISCONNECTED",
        detail: "This browser does not expose the local runtime APIs Keenlea needs.",
        error: makeError(
          "RUNTIME_UNAVAILABLE",
          "The required local browser APIs are unavailable.",
          "Use a supported browser with storage enabled or a verified local desktop runtime. Nothing was downloaded.",
        ),
      });
      return;
    }
    const models = await this.listModels();
    const model = models.find((entry) => entry.id === modelId);
    if (!model) {
      this.emit({
        status: "ERROR",
        detail: "The selected model is not in the approved manifest.",
        error: makeError(
          "MODEL_NOT_IN_MANIFEST",
          "This model is not in the approved local manifest.",
          "Choose an approved local model from Models.",
        ),
      });
      return;
    }
    const compatibility = await this.checkCompatibility(model);
    if (!compatibility.ok) {
      this.emit({
        status: "INSUFFICIENT_RESOURCES",
        modelId: model.id,
        modelName: model.name,
        detail: compatibility.blockers[0] ?? "This device cannot install the model.",
        error: makeError(
          "INSUFFICIENT_RESOURCES",
          compatibility.blockers.join(" "),
          "Free storage or memory, connect to Wi-Fi if Wi-Fi-only is enabled, or choose a smaller approved model. Nothing was downloaded.",
        ),
      });
      return;
    }
    this.pendingModelId = model.id;
    this.emit({
      status: "MODEL_DOWNLOADING",
      modelId: model.id,
      modelName: model.name,
      detail: `Downloading verified files (${(model.downloadBytes / 1024 / 1024).toFixed(1)} MiB)...`,
      progress: 0,
      loadedBytes: 0,
      totalBytes: model.downloadBytes,
      error: null,
    });
    try {
      await this.store.install(model, {
        onProgress: (progress: KeenleaDownloadProgress) => {
          this.emit({
            status: "MODEL_DOWNLOADING",
            modelId: model.id,
            modelName: model.name,
            detail: `Downloading ${progress.filePath.split("/").pop() ?? "model file"} — ${progress.percent.toFixed(1)}%`,
            progress: progress.percent,
            loadedBytes: progress.totalLoadedBytes,
            totalBytes: progress.totalBytes,
            error: null,
          });
        },
      });
      this.pendingModelId = null;
      this.preferredModelId = model.id;
      await this.loadModelInternal(model);
    } catch (error) {
      if (error instanceof DownloadPausedError) {
        const progress = this.status.progress ?? 0;
        this.emit({
          status: "PAUSED",
          detail: `Download paused at ${progress.toFixed(1)}%. Resume when ready; verified partial files stay on this device.`,
          error: null,
        });
        return;
      }
      if (error instanceof DownloadCancelledError) {
        this.pendingModelId = null;
        if (this.preferredModelId === model.id) this.preferredModelId = null;
        const installed = await this.store.listInstalled();
        const other = installed[0];
        if (other) {
          const otherModel = models.find((entry) => entry.id === other.modelId);
          this.emit({
            status: "INSTALLED",
            modelId: other.modelId,
            modelName: otherModel?.name ?? other.modelId,
            detail: "Download cancelled. The previously installed model is still available.",
            error: null,
            progress: undefined,
            loadedBytes: undefined,
            totalBytes: otherModel?.downloadBytes,
          });
        } else {
          this.emit({
            status: "NOT_INSTALLED",
            modelId: null,
            modelName: null,
            detail: "Download cancelled. Incomplete files were removed.",
            error: null,
            progress: undefined,
            loadedBytes: undefined,
            totalBytes: undefined,
          });
        }
        return;
      }
      if (error instanceof ModelIntegrityError) {
        this.emit({
          status: "ERROR",
          detail: "The downloaded file failed checksum verification and was not installed.",
          error: makeError(
            "MODEL_INTEGRITY_FAILED",
            "A downloaded model file did not match its approved SHA-256 checksum.",
            "Retry the download from the approved source. Corrupt or modified files are rejected and never loaded.",
            { technical: error.message },
          ),
        });
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      const quota = /quota|storage|space/i.test(message);
      this.emit({
        status: quota ? "INSUFFICIENT_RESOURCES" : "ERROR",
        detail: quota
          ? "The browser ran out of storage space while downloading the model."
          : "The download stopped before the model could be installed.",
        error: makeError(
          quota ? "STORAGE_EXHAUSTED" : "DOWNLOAD_FAILED",
          quota
            ? "The browser reported insufficient storage while writing the model."
            : "The model download did not complete.",
          "Use Retry or Resume in Models. Partial bytes remain local for resume. No prompts left this device.",
          { technical: message },
        ),
      });
    }
  }

  pauseDownload(): void {
    if (this.status.status !== "MODEL_DOWNLOADING") return;
    this.store.pauseDownload();
  }

  async resumeDownload(): Promise<void> {
    if (this.status.status !== "PAUSED") return;
    const modelId = this.pendingModelId ?? this.status.modelId;
    if (!modelId) return;
    await this.installModel(modelId);
  }

  async cancelDownload(): Promise<void> {
    if (this.store.isDownloading()) {
      this.store.cancelDownload();
      return;
    }
    const modelId = this.pendingModelId ?? this.status.modelId;
    if (!modelId) return;
    await deleteModelFilesForModel(modelId);
    await deleteInstalledModel(modelId);
    this.pendingModelId = null;
    if (this.preferredModelId === modelId) this.preferredModelId = null;
    this.emit({
      status: "NOT_INSTALLED",
      modelId: null,
      modelName: null,
      detail: "Download cancelled. Incomplete files were removed.",
      error: null,
      progress: undefined,
      loadedBytes: undefined,
      totalBytes: undefined,
    });
  }

  async removeModel(modelId: string): Promise<void> {
    if (this.activeChat) {
      this.cancel(this.activeChat.requestId);
      const active = this.activeChat;
      this.terminateWorker();
      if (active) {
        this.finishChat(active, {
          text: active.accumulated,
          cancelled: true,
          finishReason: "cancelled",
        });
      }
    }
    if (this.store.isDownloading() && this.store.activeModelId() === modelId) {
      this.store.cancelDownload();
    }
    if (this.loadedModelId === modelId) {
      try {
        await this.callWorker<void>((id) => ({ type: "unload", id }));
      } catch {
        /* worker will be terminated below */
      }
      this.terminateWorker();
    }
    await this.store.removeModel(modelId);
    if (this.preferredModelId === modelId) this.preferredModelId = null;
    if (this.pendingModelId === modelId) this.pendingModelId = null;
    const installed = await this.store.listInstalled();
    const next = installed[0];
    if (next) {
      const model = this.manifest?.models.find((entry) => entry.id === next.modelId);
      this.preferredModelId = next.modelId;
      this.emit({
        status: "INSTALLED",
        modelId: next.modelId,
        modelName: model?.name ?? next.modelId,
        detail: "Model removed. Another verified local model is installed.",
        error: null,
        progress: undefined,
        loadedBytes: undefined,
        totalBytes: model?.downloadBytes,
      });
    } else {
      this.emit({
        status: "NOT_INSTALLED",
        modelId: null,
        modelName: null,
        detail: "Model removed. No verified local model is installed.",
        error: null,
        progress: undefined,
        loadedBytes: undefined,
        totalBytes: undefined,
      });
    }
  }

  async getStorageUsage(): Promise<KeenleaStorageUsage> {
    return this.store.getStorageUsage();
  }

  async healthCheck(): Promise<KeenleaHealthCheck[]> {
    const checks: KeenleaHealthCheck[] = [];
    checks.push({
      id: "browser-apis",
      label: "Browser runtime APIs",
      ok: this.runtimeAvailable(),
      detail: this.runtimeAvailable()
        ? "Web Worker, WebAssembly, IndexedDB and Web Crypto are present."
        : "One or more required browser APIs are missing.",
    });
    let storageDetail = "Storage estimate API is unavailable in this browser.";
    let storageOk = false;
    if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        storageOk = true;
        storageDetail = `Usage ${Math.round((estimate.usage ?? 0) / 1024 / 1024)} MiB of quota ${Math.round((estimate.quota ?? 0) / 1024 / 1024)} MiB (reported by browser).`;
      } catch (error) {
        storageDetail = `Storage estimate failed: ${error instanceof Error ? error.message : String(error)}`;
      }
    }
    checks.push({
      id: "storage",
      label: "Origin storage",
      ok: storageOk,
      detail: storageDetail,
    });
    let assetOk = false;
    let assetDetail = "Local ONNX WASM asset could not be checked.";
    if (typeof fetch === "function") {
      try {
        const response = await fetch(ORT_WASM_PATH, { method: "HEAD", cache: "no-store" });
        assetOk = response.ok;
        assetDetail = assetOk
          ? "Self-hosted ONNX WASM asset is reachable from this origin."
          : `Local ONNX WASM asset returned HTTP ${response.status}.`;
      } catch (error) {
        assetDetail = `Local ONNX WASM asset request failed: ${error instanceof Error ? error.message : String(error)}`;
      }
    }
    checks.push({
      id: "ort-wasm",
      label: "Local inference runtime asset",
      ok: assetOk,
      detail: assetDetail,
    });
    let webgpuDetail = "navigator.gpu is not exposed in this browser.";
    let webgpuOk = false;
    if (typeof navigator !== "undefined" && "gpu" in navigator) {
      try {
        const gpu = (navigator as Navigator & {
          gpu?: { requestAdapter: () => Promise<unknown> };
        }).gpu;
        const adapter = gpu ? await gpu.requestAdapter() : null;
        if (adapter) {
          webgpuOk = true;
          const info = (adapter as { info?: { vendor?: string; architecture?: string; description?: string } }).info;
          webgpuDetail = `WebGPU adapter reported: ${[info?.vendor, info?.architecture, info?.description].filter(Boolean).join(" ") || "unnamed"}. Keenlea currently verifies the WASM path only.`;
        } else {
          webgpuDetail = "The browser exposed navigator.gpu but returned no adapter.";
        }
      } catch (error) {
        webgpuDetail = `WebGPU probe failed: ${error instanceof Error ? error.message : String(error)}`;
      }
    }
    checks.push({
      id: "webgpu",
      label: "WebGPU probe",
      ok: webgpuOk,
      detail: webgpuDetail,
    });
    const installed = await this.store.listInstalled();
    checks.push({
      id: "installed-model",
      label: "Verified local model",
      ok: Boolean(this.loadedModelId) || installed.length > 0,
      detail: this.loadedModelId
        ? `Loaded model: ${this.loadedModelId} (${RUNTIME_LABEL}).`
        : installed.length > 0
          ? `Installed (not loaded): ${installed.map((entry) => entry.modelId).join(", ")}.`
          : "No verified local model is installed yet.",
    });
    checks.push({
      id: "remote-inference",
      label: "Remote inference",
      ok: true,
      detail:
        "No remote inference endpoint is configured. Inference runs only through the local worker after verified model installation.",
    });
    return checks;
  }
}

