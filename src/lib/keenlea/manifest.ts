import type {
  KeenleaModel,
  KeenleaModelFile,
  KeenleaModelManifest,
} from "./types";

/**
 * [VERIFIED] The model catalogue is fetched at runtime from a same-origin
 * manifest; adapter code does not hardcode a live provider catalogue.
 * [VERIFIED] The bundled manifest contains only metadata verified against the
 * pinned Hugging Face commit and SHA-256 values recorded at implementation time.
 */
export const KEENLEA_MANIFEST_URL = "/keenlea/models.json";

function isString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function parseFile(raw: unknown): KeenleaModelFile | null {
  if (!raw || typeof raw !== "object") return null;
  const file = raw as Record<string, unknown>;
  if (
    !isString(file.path) ||
    !isString(file.url) ||
    !file.url.startsWith("https://huggingface.co/") ||
    !isPositiveInt(file.bytes) ||
    !isString(file.sha256) ||
    !/^[0-9a-f]{64}$/i.test(file.sha256)
  ) {
    return null;
  }
  if (file.path.includes("..") || file.path.startsWith("/")) return null;
  return {
    path: file.path,
    url: file.url,
    bytes: file.bytes,
    sha256: file.sha256.toLowerCase(),
    contentType:
      typeof file.contentType === "string" ? file.contentType : undefined,
  };
}

function parseModel(raw: unknown): KeenleaModel | null {
  if (!raw || typeof raw !== "object") return null;
  const model = raw as Record<string, unknown>;
  if (
    !isString(model.id) ||
    !isString(model.name) ||
    !isString(model.publisher) ||
    !isString(model.architecture) ||
    !isString(model.parameters) ||
    !isString(model.quantisation) ||
    !isString(model.format) ||
    !isPositiveInt(model.contextWindow) ||
    !isPositiveInt(model.recommendedContextWindow) ||
    !isPositiveInt(model.memoryEstimateBytes) ||
    !isPositiveInt(model.downloadBytes) ||
    !isString(model.licence) ||
    !isString(model.licenceUrl) ||
    !isString(model.source) ||
    !isString(model.revision) ||
    !Array.isArray(model.modalities) ||
    !Array.isArray(model.languages) ||
    !Array.isArray(model.files)
  ) {
    return null;
  }
  const runtime = model.runtime as Record<string, unknown> | null;
  if (
    !runtime ||
    runtime.provider !== "browser-transformers" ||
    runtime.task !== "text-generation" ||
    !isString(runtime.modelId) ||
    !isString(runtime.revision) ||
    !isString(runtime.dtype) ||
    (runtime.device !== "wasm" && runtime.device !== "webgpu")
  ) {
    return null;
  }
  const files = model.files.map(parseFile);
  if (files.some((file) => !file)) return null;
  const cleanFiles = files as KeenleaModelFile[];
  const sum = cleanFiles.reduce((total, file) => total + file.bytes, 0);
  if (sum !== model.downloadBytes) return null;
  if (
    model.recommendedContextWindow > model.contextWindow ||
    model.memoryEstimateBytes < model.downloadBytes
  ) {
    return null;
  }
  const validModalities = model.modalities.filter(
    (item): item is KeenleaModel["modalities"][number] =>
      typeof item === "string" &&
      ["text", "vision", "asr", "tts", "video", "embeddings"].includes(item),
  );
  if (validModalities.length !== model.modalities.length) return null;
  return {
    id: model.id,
    name: model.name,
    publisher: model.publisher,
    architecture: model.architecture,
    parameters: model.parameters,
    quantisation: model.quantisation,
    format: model.format,
    modalities: validModalities,
    languages: model.languages.filter(isString),
    contextWindow: model.contextWindow,
    recommendedContextWindow: model.recommendedContextWindow,
    memoryEstimateBytes: model.memoryEstimateBytes,
    memoryEstimateNote:
      typeof model.memoryEstimateNote === "string"
        ? model.memoryEstimateNote
        : "",
    downloadBytes: model.downloadBytes,
    licence: model.licence,
    licenceUrl: model.licenceUrl,
    source: model.source,
    revision: model.revision,
    description:
      typeof model.description === "string" ? model.description : "",
    runtime: {
      provider: "browser-transformers",
      task: "text-generation",
      modelId: runtime.modelId,
      revision: runtime.revision,
      dtype: runtime.dtype,
      device: runtime.device,
    },
    files: cleanFiles,
  };
}

export function parseManifest(raw: unknown): KeenleaModelManifest {
  if (!raw || typeof raw !== "object") {
    throw new Error("Model manifest is not valid.");
  }
  const payload = raw as Record<string, unknown>;
  if (!isPositiveInt(payload.version) || !Array.isArray(payload.models)) {
    throw new Error("Model manifest is missing a models array.");
  }
  const models = payload.models.map(parseModel);
  if (models.some((model) => !model)) {
    throw new Error("Model manifest contains an invalid model entry.");
  }
  return {
    version: payload.version,
    generatedAt: isString(payload.generatedAt) ? payload.generatedAt : "",
    models: models as KeenleaModel[],
  };
}

export async function fetchModelManifest(
  signal?: AbortSignal,
): Promise<KeenleaModelManifest> {
  const response = await fetch(KEENLEA_MANIFEST_URL, {
    cache: "no-store",
    signal,
  });
  if (!response.ok) {
    throw new Error(`Model manifest request failed (${response.status}).`);
  }
  return parseManifest(await response.json());
}

export function formatModelBytes(bytes: number, locale?: string): string {
  const value = Math.max(0, bytes);
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  try {
    return `${new Intl.NumberFormat(locale, {
      maximumFractionDigits: size >= 100 ? 0 : size >= 10 ? 1 : 2,
    }).format(size)} ${units[unit]}`;
  } catch {
    return `${size.toFixed(1)} ${units[unit]}`;
  }
}
