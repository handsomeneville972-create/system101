/**
 * Keenlea local-AI contracts.
 *
 * [VERIFIED] These types are provider-independent and contain no remote
 * inference endpoint. [NOT IMPLEMENTED] Native desktop/mobile/Strata/ASR/TTS/
 * video adapters are represented by optional interfaces and unavailable states.
 */

export type KeenleaStatus =
  | "READY"
  | "INSTALLED"
  | "MODEL_LOADING"
  | "MODEL_DOWNLOADING"
  | "NOT_INSTALLED"
  | "DISCONNECTED"
  | "INSUFFICIENT_RESOURCES"
  | "PROCESSING"
  | "ERROR"
  | "PAUSED";

export type KeenleaModality =
  | "text"
  | "vision"
  | "asr"
  | "tts"
  | "video"
  | "embeddings";

export type KeenleaCapabilityStatus =
  | "available"
  | "unavailable"
  | "blocked"
  | "unverified";

export type KeenleaCapability = {
  available: boolean;
  status: KeenleaCapabilityStatus;
  reason?: string;
  setupPath?: string;
  modelId?: string;
};

export type KeenleaCapabilities = {
  tier: 0 | 1 | 2 | 3 | 4;
  tierLabel: string;
  tierReason: string;
  runtime: string;
  streaming: boolean;
  installable: boolean;
  modalities: Record<KeenleaModality, KeenleaCapability>;
};

export type KeenleaError = {
  code: string;
  /** Plain-language explanation for the four required error questions. */
  message: string;
  whatHappened: string;
  dataPreserved: boolean;
  processingActive: boolean;
  nextStep: string;
  technical?: string;
};

export type KeenleaStatusSnapshot = {
  status: KeenleaStatus;
  modelId: string | null;
  modelName: string | null;
  detail: string;
  progress?: number;
  loadedBytes?: number;
  totalBytes?: number;
  error?: KeenleaError | null;
  runtime: string;
  updatedAt: number;
};

export type KeenleaModelFile = {
  path: string;
  url: string;
  bytes: number;
  sha256: string;
  contentType?: string;
};

export type KeenleaModelRuntime = {
  provider: "browser-transformers";
  task: "text-generation";
  modelId: string;
  revision: string;
  dtype: string;
  device: "wasm" | "webgpu";
};

export type KeenleaModel = {
  id: string;
  name: string;
  publisher: string;
  architecture: string;
  parameters: string;
  quantisation: string;
  format: string;
  modalities: KeenleaModality[];
  languages: string[];
  contextWindow: number;
  recommendedContextWindow: number;
  memoryEstimateBytes: number;
  memoryEstimateNote: string;
  downloadBytes: number;
  licence: string;
  licenceUrl: string;
  source: string;
  revision: string;
  description: string;
  runtime: KeenleaModelRuntime;
  files: KeenleaModelFile[];
};

export type KeenleaModelManifest = {
  version: number;
  generatedAt: string;
  models: KeenleaModel[];
};

export type KeenleaInstalledModel = {
  modelId: string;
  installedAt: string;
  verifiedAt: string;
  totalBytes: number;
  files: { path: string; bytes: number; sha256: string }[];
};

export type KeenleaChatRole = "system" | "user" | "assistant";

export type KeenleaChatMessage = {
  role: KeenleaChatRole;
  content: string;
};

export type KeenleaChatRequest = {
  requestId: string;
  messages: KeenleaChatMessage[];
  maxNewTokens?: number;
  temperature?: number;
  topP?: number;
  signal?: AbortSignal;
  onToken?: (text: string) => void;
};

export type KeenleaChatResult = {
  text: string;
  cancelled: boolean;
  finishReason: "stop" | "length" | "cancelled";
  /** Only present when the runtime supplies real usage. */
  promptTokens?: number;
  completionTokens?: number;
};

export type KeenleaHealthCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
};

export type KeenleaResourceCompatibility = {
  ok: boolean;
  warnings: string[];
  blockers: string[];
  deviceMemoryGb: number | null;
  storageAvailableBytes: number | null;
  storageQuotaBytes: number | null;
  connectionType: string | null;
};

export type KeenleaStorageUsage = {
  modelFiles: { modelId: string; bytes: number; files: number }[];
  totalModelBytes: number;
};

export type KeenleaDownloadProgress = {
  modelId: string;
  filePath: string;
  fileIndex: number;
  fileCount: number;
  loadedFileBytes: number;
  fileBytes: number;
  totalLoadedBytes: number;
  totalBytes: number;
  percent: number;
};

export interface KeenleaProvider {
  readonly id: "browser" | "strata";
  readonly name: string;
  getCapabilities(): Promise<KeenleaCapabilities>;
  getStatus(): KeenleaStatusSnapshot;
  listModels(): Promise<KeenleaModel[]>;
  loadModel(modelId: string): Promise<void>;
  unloadModel(): Promise<void>;
  chatStream(
    request: KeenleaChatRequest,
  ): Promise<KeenleaChatResult>;
  cancel(requestId: string): void;
  healthCheck(): Promise<KeenleaHealthCheck[]>;
}

export interface KeenleaModelManagement {
  listInstalledModels(): Promise<KeenleaInstalledModel[]>;
  checkCompatibility(
    model: KeenleaModel,
    options?: { wifiOnly?: boolean; ignoreWifi?: boolean },
  ): Promise<KeenleaResourceCompatibility>;
  installModel(modelId: string): Promise<void>;
  pauseDownload(): void;
  resumeDownload(): Promise<void>;
  cancelDownload(): Promise<void>;
  removeModel(modelId: string): Promise<void>;
  getStorageUsage(): Promise<KeenleaStorageUsage>;
}

export interface KeenleaVisionProvider {
  readonly available: boolean;
  readonly reason?: string;
  analyzeImage?(input: {
    image: Blob;
    prompt: string;
    signal?: AbortSignal;
  }): Promise<string>;
}

export interface KeenleaAsrProvider {
  readonly available: boolean;
  readonly reason?: string;
  transcribe?(input: {
    audio: Blob;
    language?: string;
    signal?: AbortSignal;
  }): Promise<string>;
}

export interface KeenleaTtsProvider {
  readonly available: boolean;
  readonly reason?: string;
  listVoices?(): Promise<{ id: string; name: string; language: string }[]>;
  speak?(input: {
    text: string;
    voiceId: string;
    rate?: number;
    signal?: AbortSignal;
  }): Promise<Blob>;
}

export interface KeenleaMediaProvider {
  readonly available: boolean;
  readonly reason?: string;
  analyzeVideo?(input: {
    video: Blob;
    mode: "transcript-only" | "visual" | "both";
    signal?: AbortSignal;
  }): Promise<{ transcript?: string; visual?: string; note: string }>;
}

export type KeenleaUploadProvider = KeenleaProvider &
  KeenleaModelManagement & {
    subscribe(listener: (status: KeenleaStatusSnapshot) => void): () => void;
    countTokens?(messages: KeenleaChatMessage[]): Promise<number | null>;
  };
