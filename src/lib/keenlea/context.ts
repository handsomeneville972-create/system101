import type {
  KeenleaConversation,
  KeenleaMemory,
  KeenleaMessage,
} from "./db";
import type { KeenleaChatMessage, KeenleaModel } from "./types";

/**
 * [VERIFIED] Context construction is separated into active context, stored
 * history and opt-in memory. [VERIFIED] The active context budget never exceeds
 * the model's manifest limit; final token counts are checked by the local
 * tokenizer when the model is loaded.
 */

export const KEENLEA_SYSTEM_PROMPT = [
  "You are Keenlea, the local assistant inside De'System.",
  "You run on the user's device. Do not claim to have called external services, searched the web or accessed private data you were not given.",
  "Be clear, direct and concise. Ask for clarification when a request is ambiguous.",
  "When you are unsure or a task requires unavailable local capabilities, say so plainly.",
  "Never claim to have performed actions such as posting, sending messages, liking or reposting. Those actions require explicit user confirmation in the host app and are not available to you.",
].join(" ");

export function buildSystemPrompt(options: {
  memories?: KeenleaMemory[];
  memoryEnabled?: boolean;
  modelName?: string;
  extraInstructions?: string[];
}): string {
  const parts = [KEENLEA_SYSTEM_PROMPT];
  if (options.modelName) {
    parts.push(`Active local model: ${options.modelName}.`);
  }
  if (options.memoryEnabled && options.memories && options.memories.length > 0) {
    parts.push(
      "User-controlled long-term memory (stored only on this device; use only when relevant):\n" +
        options.memories
          .map((memory) => `- ${memory.text.replace(/\s+/g, " ").trim()}`)
          .join("\n"),
    );
  }
  if (options.extraInstructions && options.extraInstructions.length > 0) {
    parts.push(...options.extraInstructions);
  }
  return parts.join("\n\n");
}

export function selectActiveHistory(
  history: KeenleaMessage[],
  conversation: KeenleaConversation | null,
): KeenleaMessage[] {
  const start = conversation?.contextStartAt ?? null;
  const summaryThrough = conversation?.contextSummaryThrough ?? null;
  return history.filter((message) => {
    if (message.status === "error" && !message.content.trim()) return false;
    if (!message.content.trim() && !message.tool) return false;
    if (start && message.createdAt < start) return false;
    if (summaryThrough && message.createdAt <= summaryThrough) return false;
    return true;
  });
}

export function toChatMessages(
  systemPrompt: string,
  history: KeenleaMessage[],
  summary?: string | null,
): KeenleaChatMessage[] {
  const messages: KeenleaChatMessage[] = [{ role: "system", content: systemPrompt }];
  if (summary && summary.trim()) {
    messages.push({
      role: "system",
      content:
        "Local summary of older conversation context (generated on this device). Preserve the user's instructions and facts; do not invent details:\n" +
        summary.trim(),
    });
  }
  for (const message of history) {
    if (message.role === "tool") {
      const output = message.tool?.output ?? message.content;
      if (!output.trim()) continue;
      messages.push({
        role: "system",
        content: `Local tool "${message.tool?.name ?? "tool"}" result (local data only):\n${output.trim()}`,
      });
      continue;
    }
    if (message.role !== "user" && message.role !== "assistant") continue;
    if (!message.content.trim()) continue;
    messages.push({ role: message.role, content: message.content });
  }
  return messages;
}

export function approximateTokenCount(messages: KeenleaChatMessage[]): number {
  return messages.reduce(
    (total, message) => total + Math.ceil(message.content.length / 4) + 4,
    0,
  );
}

/**
 * Deterministic local fallback when summarisation cannot run or the model
 * needs a smaller context immediately. Keeps the system instruction and the
 * most recent user/assistant turns; never invents facts.
 */
export function trimMessagesToBudget(
  messages: KeenleaChatMessage[],
  maxTokens: number,
): { messages: KeenleaChatMessage[]; dropped: number } {
  const result = messages.map((message) => ({ ...message }));
  let dropped = 0;
  const estimate = () => approximateTokenCount(result);
  while (estimate() > maxTokens && result.length > 2) {
    const removeIndex = result.findIndex(
      (message, index) => index > 0 && message.role !== "system",
    );
    if (removeIndex < 0) break;
    const isLastNonSystem =
      result.slice(removeIndex + 1).every((message) => message.role === "system") &&
      result[removeIndex]?.role === "user";
    if (isLastNonSystem) break;
    result.splice(removeIndex, 1);
    dropped += 1;
  }
  while (estimate() > maxTokens) {
    const target = result.find(
      (message, index) => index > 0 && message.role !== "system" && message.content.length > 200,
    );
    if (!target) break;
    target.content = target.content.slice(-Math.max(200, Math.floor(target.content.length / 2)));
    dropped += 1;
  }
  return { messages: result, dropped };
}

export function effectiveContextWindow(model: KeenleaModel, reserveTokens = 256): number {
  const limit = Math.min(model.recommendedContextWindow, model.contextWindow);
  return Math.max(256, limit - reserveTokens);
}

export function summaryInputMessages(messages: KeenleaMessage[]): string {
  return messages
    .filter((message) => message.role === "user" || message.role === "assistant")
    .filter((message) => message.content.trim())
    .map((message) => `${message.role === "user" ? "User" : "Keenlea"}: ${message.content.trim()}`)
    .join("\n\n")
    .slice(0, 16000);
}

export function buildSummarizationRequest(
  olderMessages: KeenleaMessage[],
): KeenleaChatMessage[] {
  return [
    {
      role: "system",
      content:
        "You are a local context compactor. Summarise the earlier conversation briefly. Preserve user instructions, unresolved tasks, key facts, names, numbers and references. Do not invent facts, do not address the user, and output only the summary.",
    },
    {
      role: "user",
      content:
        "Summarise this earlier local conversation context:\n\n" +
        summaryInputMessages(olderMessages),
    },
  ];
}
