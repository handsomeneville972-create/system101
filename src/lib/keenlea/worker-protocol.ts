import type { KeenleaChatMessage, KeenleaModel } from "./types";

/** Worker protocol for local Transformers.js inference. [VERIFIED] Local-only. */
export type KeenleaWorkerLoadRequest = {
  type: "load";
  id: number;
  model: KeenleaModel;
};

export type KeenleaWorkerChatRequest = {
  type: "chat";
  requestId: string;
  messages: KeenleaChatMessage[];
  maxNewTokens: number;
  temperature?: number;
  topP?: number;
};

export type KeenleaWorkerCancelRequest = {
  type: "cancel";
  requestId: string;
};

export type KeenleaWorkerUnloadRequest = {
  type: "unload";
  id: number;
};

export type KeenleaWorkerCountTokensRequest = {
  type: "countTokens";
  id: number;
  messages: KeenleaChatMessage[];
};

export type KeenleaWorkerPingRequest = {
  type: "ping";
  id: number;
};

export type KeenleaWorkerRequest =
  | KeenleaWorkerLoadRequest
  | KeenleaWorkerChatRequest
  | KeenleaWorkerCancelRequest
  | KeenleaWorkerUnloadRequest
  | KeenleaWorkerCountTokensRequest
  | KeenleaWorkerPingRequest;

export type KeenleaWorkerResponse = {
  type: "response";
  id: number;
  ok: boolean;
  result?: unknown;
  error?: string;
  code?: string;
};

export type KeenleaWorkerTokenMessage = {
  type: "token";
  requestId: string;
  text: string;
};

export type KeenleaWorkerDoneMessage = {
  type: "done";
  requestId: string;
  text: string;
  cancelled: boolean;
  finishReason: "stop" | "length" | "cancelled";
};

export type KeenleaWorkerErrorMessage = {
  type: "error";
  requestId: string;
  error: string;
};

export type KeenleaWorkerOutgoing =
  | KeenleaWorkerResponse
  | KeenleaWorkerTokenMessage
  | KeenleaWorkerDoneMessage
  | KeenleaWorkerErrorMessage;
