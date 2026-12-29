/// <reference lib="webworker" />

import {
  InterruptableStoppingCriteria,
  LogLevel,
  TextStreamer,
  env,
  pipeline,
} from "@huggingface/transformers";
import { fetchModelManifest } from "./manifest";
import { createVerifiedTransformersCache } from "./model-store";
import type {
  KeenleaModel,
  KeenleaModelManifest,
} from "./types";
import type {
  KeenleaWorkerOutgoing,
  KeenleaWorkerRequest,
} from "./worker-protocol";

/**
 * [VERIFIED] Dedicated worker for local model loading and generation so the UI
 * can paint streamed tokens, remain responsive during loading, and terminate
 * work on cancellation. [VERIFIED] Remote model fetching is disabled; every
 * file comes from the SHA-256-verified IndexedDB cache.
 */

type WorkerScope = {
  postMessage(message: KeenleaWorkerOutgoing): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<KeenleaWorkerRequest>) => void,
  ): void;
};

const scope = self as unknown as WorkerScope;
const ORT_WASM_PATH = "/keenlea/ort/ort-wasm-simd-threaded.asyncify.wasm";
const ORT_MJS_PATH = "/keenlea/ort/ort-wasm-simd-threaded.asyncify.mjs";

type TokenizerLike = {
  apply_chat_template?: (
    messages: unknown[],
    options: Record<string, unknown>,
  ) => unknown;
};

type PipelineLike = {
  tokenizer: TokenizerLike;
  dispose?: () => Promise<void> | void;
  (input: unknown, options?: Record<string, unknown>): Promise<unknown>;
};

let manifest: KeenleaModelManifest | null = null;
let activePipeline: PipelineLike | null = null;
let activeModelId: string | null = null;
const stoppers = new Map<string, { interrupt: () => void; interrupted: boolean }>();

env.logLevel = LogLevel.ERROR;
env.allowRemoteModels = false;
// [VERIFIED] Transformers.js requires one source enabled; verified cache
// responses are returned first, and remote fetching stays disabled.
env.allowLocalModels = true;
env.useBrowserCache = false;
env.useFSCache = false;
env.useFS = false;
env.useCustomCache = true;
env.customCache = createVerifiedTransformersCache(async () => {
  if (!manifest) manifest = await fetchModelManifest();
  return manifest.models;
});
env.useWasmCache = false;
if (env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.wasmPaths = {
    wasm: ORT_WASM_PATH,
    mjs: ORT_MJS_PATH,
  };
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.proxy = false;
}

function countTokensFromResult(value: unknown): number | null {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === "object") {
    if ("input_ids" in value) {
      return countTokensFromResult((value as { input_ids?: unknown }).input_ids);
    }
    if ("data" in value) {
      const data = (value as { data?: unknown }).data;
      if (Array.isArray(data)) return data.length;
      if (data instanceof BigInt64Array || data instanceof Int32Array) return data.length;
      if (typeof data === "object" && data && "length" in data) {
        const length = (data as { length?: unknown }).length;
        if (typeof length === "number") return length;
      }
    }
    if ("dims" in value) {
      const dims = (value as { dims?: unknown }).dims;
      if (Array.isArray(dims)) {
        if (dims.length === 1) return dims[0] ?? null;
        if (dims.length === 2) return (dims[0] ?? 1) * (dims[1] ?? 0);
      }
    }
  }
  return null;
}

function extractGeneratedText(result: unknown): string {
  const first = Array.isArray(result) ? result[0] : null;
  const generated =
    first && typeof first === "object"
      ? (first as { generated_text?: unknown }).generated_text
      : null;
  if (typeof generated === "string") return generated;
  if (Array.isArray(generated)) {
    const last = generated[generated.length - 1];
    if (
      last &&
      typeof last === "object" &&
      typeof (last as { content?: unknown }).content === "string"
    ) {
      return (last as { content: string }).content;
    }
  }
  return "";
}

async function loadModel(model: KeenleaModel): Promise<void> {
  if (activePipeline && activeModelId === model.id) return;
  if (activePipeline) {
    try {
      await activePipeline.dispose?.();
    } catch {
      /* best-effort */
    }
    activePipeline = null;
    activeModelId = null;
  }
  const loaded = (await pipeline(
    model.runtime.task,
    model.runtime.modelId,
    {
      dtype: model.runtime.dtype as "q8" | "fp32" | "fp16" | "int8" | "uint8" | "q4" | "bnb4" | "q4f16",
      device: model.runtime.device,
      revision: model.runtime.revision,
    },
  )) as unknown as PipelineLike;
  if (!loaded || typeof loaded.tokenizer?.apply_chat_template !== "function") {
    throw new Error("The local tokenizer does not expose a chat template.");
  }
  activePipeline = loaded;
  activeModelId = model.id;
}

async function handleChat(request: Extract<KeenleaWorkerRequest, { type: "chat" }>): Promise<void> {
  const generator = activePipeline;
  if (!generator) {
    scope.postMessage({
      type: "error",
      requestId: request.requestId,
      error: "The local model is not loaded.",
    });
    return;
  }
  const stopper = new InterruptableStoppingCriteria();
  stoppers.set(request.requestId, stopper);
  let accumulated = "";
  const streamer = new TextStreamer(generator.tokenizer as never, {
    skip_prompt: true,
    skip_special_tokens: true,
    callback_function: (text: string) => {
      if (!text) return;
      accumulated += text;
      scope.postMessage({ type: "token", requestId: request.requestId, text });
    },
  });
  try {
    const result = await generator(request.messages, {
      max_new_tokens: request.maxNewTokens,
      do_sample:
        typeof request.temperature === "number" && request.temperature > 0,
      temperature: request.temperature,
      top_p: request.topP,
      streamer,
      stopping_criteria: [stopper],
      return_full_text: false,
    });
    const cancelled = stopper.interrupted;
    let text = accumulated;
    if (!text) text = extractGeneratedText(result);
    scope.postMessage({
      type: "done",
      requestId: request.requestId,
      text,
      cancelled,
      finishReason: cancelled ? "cancelled" : "stop",
    });
  } catch (error) {
    scope.postMessage({
      type: "error",
      requestId: request.requestId,
      error: error instanceof Error ? error.message : String(error),
    });
  } finally {
    stoppers.delete(request.requestId);
  }
}

scope.addEventListener("message", (event) => {
  const message = event.data;
  if (!message || typeof message !== "object") return;
  if (message.type === "ping") {
    scope.postMessage({ type: "response", id: message.id, ok: true, result: "pong" });
    return;
  }
  if (message.type === "load") {
    void loadModel(message.model)
      .then(() =>
        scope.postMessage({ type: "response", id: message.id, ok: true }),
      )
      .catch((error) =>
        scope.postMessage({
          type: "response",
          id: message.id,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    return;
  }
  if (message.type === "unload") {
    void (async () => {
      if (activePipeline) {
        try {
          await activePipeline.dispose?.();
        } catch {
          /* best-effort */
        }
      }
      activePipeline = null;
      activeModelId = null;
      stoppers.clear();
      scope.postMessage({ type: "response", id: message.id, ok: true });
    })();
    return;
  }
  if (message.type === "countTokens") {
    try {
      const tokenizer = activePipeline?.tokenizer;
      if (!tokenizer || typeof tokenizer.apply_chat_template !== "function") {
        scope.postMessage({ type: "response", id: message.id, ok: true, result: null });
        return;
      }
      const result = tokenizer.apply_chat_template(message.messages, {
        tokenize: true,
        return_tensor: false,
        return_dict: false,
        add_generation_prompt: true,
      });
      scope.postMessage({
        type: "response",
        id: message.id,
        ok: true,
        result: countTokensFromResult(result),
      });
    } catch (error) {
      scope.postMessage({
        type: "response",
        id: message.id,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }
  if (message.type === "cancel") {
    const stopper = stoppers.get(message.requestId);
    stopper?.interrupt();
    return;
  }
  if (message.type === "chat") {
    void handleChat(message);
  }
});
