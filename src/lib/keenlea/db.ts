import type { KeenleaModality } from "./types";

/**
 * [VERIFIED] Browser-origin IndexedDB storage for Keenlea. Data is not synced to
 * the De'System account and is not encrypted at rest. [UNVERIFIED] persistence
 * across browser storage eviction or reinstall; the UI explains this boundary.
 */

export const KEENLEA_DB_NAME = "keenlea-local";
export const KEENLEA_DB_VERSION = 1;

export type KeenleaConversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  modelId: string | null;
  /** Messages before this timestamp are retained in history but excluded from active context. */
  contextStartAt: string | null;
  contextSummary: string | null;
  contextSummaryThrough: string | null;
  preview: string;
};

export type KeenleaMessageStatus = "complete" | "streaming" | "cancelled" | "error";

export type KeenleaCitation = {
  title: string;
  url: string;
};

export type KeenleaMessageAttachment = {
  id: string;
  name: string;
  mime: string;
  size: number;
  modality: KeenleaModality;
};

export type KeenleaToolActivity = {
  name: string;
  status: "running" | "completed" | "error" | "timeout" | "cancelled";
  input?: string;
  output?: string;
  error?: string;
  durationMs?: number;
};

export type KeenleaMessage = {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "tool";
  content: string;
  createdAt: string;
  modelId: string | null;
  status: KeenleaMessageStatus;
  error?: string | null;
  citations?: KeenleaCitation[] | null;
  attachments?: KeenleaMessageAttachment[];
  tool?: KeenleaToolActivity | null;
};

export type KeenleaAttachmentRecord = {
  id: string;
  conversationId: string;
  messageId: string | null;
  name: string;
  mime: string;
  size: number;
  modality: KeenleaModality;
  createdAt: string;
  blob: Blob;
};

export type KeenleaMemory = {
  id: string;
  text: string;
  createdAt: string;
  updatedAt: string;
};

export type KeenleaSetting = {
  key: string;
  value: unknown;
};

export type KeenleaModelFileRecord = {
  key: string;
  modelId: string;
  revision: string;
  path: string;
  bytes: number;
  sha256: string;
  contentType: string;
  verifiedAt: string;
  blob: Blob;
};

export type KeenleaModelPartialRecord = {
  key: string;
  modelId: string;
  path: string;
  blob: Blob;
  updatedAt: string;
};

export type KeenleaInstalledModelRecord = {
  modelId: string;
  installedAt: string;
  verifiedAt: string;
  totalBytes: number;
  files: { path: string; bytes: number; sha256: string }[];
};

export type KeenleaExportPayload = {
  format: "keenlea-export";
  version: 1;
  exportedAt: string;
  conversations: KeenleaConversation[];
  messages: KeenleaMessage[];
  memories: KeenleaMemory[];
  settings: KeenleaSetting[];
};

function isBrowserStorageAvailable(): boolean {
  return (
    typeof indexedDB !== "undefined" &&
    typeof crypto !== "undefined" &&
    typeof crypto.subtle !== "undefined" &&
    typeof crypto.randomUUID === "function"
  );
}

export function newKeenleaId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openKeenleaDb(): Promise<IDBDatabase> {
  if (!isBrowserStorageAvailable()) {
    return Promise.reject(new Error("Browser local storage is unavailable."));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(KEENLEA_DB_NAME, KEENLEA_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("conversations")) {
        const store = db.createObjectStore("conversations", { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt");
      }
      if (!db.objectStoreNames.contains("messages")) {
        const store = db.createObjectStore("messages", { keyPath: "id" });
        store.createIndex("conversationId", "conversationId");
      }
      if (!db.objectStoreNames.contains("attachments")) {
        const store = db.createObjectStore("attachments", { keyPath: "id" });
        store.createIndex("conversationId", "conversationId");
      }
      if (!db.objectStoreNames.contains("memories")) {
        db.createObjectStore("memories", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("modelFiles")) {
        db.createObjectStore("modelFiles", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("modelPartials")) {
        db.createObjectStore("modelPartials", { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains("installs")) {
        db.createObjectStore("installs", { keyPath: "modelId" });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(new Error("Could not open local Keenlea storage."));
    };
  });
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Local storage request failed."));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Local storage transaction failed."));
    tx.onabort = () => reject(tx.error ?? new Error("Local storage transaction aborted."));
  });
}

async function withStore<T>(
  names: string[],
  mode: IDBTransactionMode,
  fn: (tx: IDBTransaction) => Promise<T>,
): Promise<T> {
  const db = await openKeenleaDb();
  const tx = db.transaction(names, mode);
  const done = transactionDone(tx);
  let value: T;
  try {
    value = await fn(tx);
  } catch (error) {
    try {
      tx.abort();
    } catch {
      /* transaction may already be finished */
    }
    throw error;
  }
  await done;
  return value;
}

/* Conversations ----------------------------------------------------------- */

export async function listConversations(): Promise<KeenleaConversation[]> {
  return withStore(["conversations"], "readonly", async (tx) => {
    const result = await requestToPromise(
      tx.objectStore("conversations").getAll() as IDBRequest<KeenleaConversation[]>,
    );
    return result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  });
}

export async function getConversation(id: string): Promise<KeenleaConversation | null> {
  return withStore(["conversations"], "readonly", async (tx) => {
    const result = await requestToPromise(
      tx.objectStore("conversations").get(id) as IDBRequest<KeenleaConversation | undefined>,
    );
    return result ?? null;
  });
}

export async function putConversation(conversation: KeenleaConversation): Promise<void> {
  await withStore(["conversations"], "readwrite", async (tx) => {
    tx.objectStore("conversations").put(conversation);
  });
}

export async function deleteConversationCascade(id: string): Promise<void> {
  await withStore(["conversations", "messages", "attachments"], "readwrite", async (tx) => {
    const messageIndex = tx.objectStore("messages").index("conversationId");
    const messages = await requestToPromise(
      messageIndex.getAll(id) as IDBRequest<KeenleaMessage[]>,
    );
    for (const message of messages) tx.objectStore("messages").delete(message.id);
    const attachmentIndex = tx.objectStore("attachments").index("conversationId");
    const attachments = await requestToPromise(
      attachmentIndex.getAll(id) as IDBRequest<KeenleaAttachmentRecord[]>,
    );
    for (const attachment of attachments) tx.objectStore("attachments").delete(attachment.id);
    tx.objectStore("conversations").delete(id);
  });
}

/* Messages ---------------------------------------------------------------- */

export async function listMessages(conversationId: string): Promise<KeenleaMessage[]> {
  return withStore(["messages"], "readonly", async (tx) => {
    const index = tx.objectStore("messages").index("conversationId");
    const result = await requestToPromise(
      index.getAll(conversationId) as IDBRequest<KeenleaMessage[]>,
    );
    return result.sort((a, b) => {
      const byTime = a.createdAt.localeCompare(b.createdAt);
      return byTime !== 0 ? byTime : a.id.localeCompare(b.id);
    });
  });
}

export async function putMessage(message: KeenleaMessage): Promise<void> {
  await withStore(["messages"], "readwrite", async (tx) => {
    tx.objectStore("messages").put(message);
  });
}

export async function deleteMessageCascade(id: string): Promise<void> {
  await withStore(["messages", "attachments"], "readwrite", async (tx) => {
    tx.objectStore("messages").delete(id);
    const allAttachments = await requestToPromise(
      tx.objectStore("attachments").getAll() as IDBRequest<KeenleaAttachmentRecord[]>,
    );
    for (const attachment of allAttachments) {
      if (attachment.messageId === id) tx.objectStore("attachments").delete(attachment.id);
    }
  });
}

export async function searchMessageConversationIds(query: string): Promise<string[]> {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return withStore(["messages"], "readonly", async (tx) => {
    const all = await requestToPromise(
      tx.objectStore("messages").getAll() as IDBRequest<KeenleaMessage[]>,
    );
    const ids = new Set<string>();
    for (const message of all) {
      if (message.content.toLowerCase().includes(needle)) ids.add(message.conversationId);
    }
    return [...ids];
  });
}

/* Attachments ------------------------------------------------------------- */

export async function putAttachment(record: KeenleaAttachmentRecord): Promise<void> {
  await withStore(["attachments"], "readwrite", async (tx) => {
    tx.objectStore("attachments").put(record);
  });
}

export async function listAttachmentsForConversation(
  conversationId: string,
): Promise<KeenleaAttachmentRecord[]> {
  return withStore(["attachments"], "readonly", async (tx) => {
    return requestToPromise(
      tx.objectStore("attachments").index("conversationId").getAll(conversationId) as IDBRequest<
        KeenleaAttachmentRecord[]
      >,
    );
  });
}

/* Memory ------------------------------------------------------------------ */

export async function listMemories(): Promise<KeenleaMemory[]> {
  return withStore(["memories"], "readonly", async (tx) => {
    const all = await requestToPromise(
      tx.objectStore("memories").getAll() as IDBRequest<KeenleaMemory[]>,
    );
    return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  });
}

export async function putMemory(memory: KeenleaMemory): Promise<void> {
  await withStore(["memories"], "readwrite", async (tx) => {
    tx.objectStore("memories").put(memory);
  });
}

export async function deleteMemory(id: string): Promise<void> {
  await withStore(["memories"], "readwrite", async (tx) => {
    tx.objectStore("memories").delete(id);
  });
}

/* Settings ---------------------------------------------------------------- */

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  return withStore(["settings"], "readonly", async (tx) => {
    const result = await requestToPromise(
      tx.objectStore("settings").get(key) as IDBRequest<KeenleaSetting | undefined>,
    );
    return result ? (result.value as T) : fallback;
  });
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await withStore(["settings"], "readwrite", async (tx) => {
    tx.objectStore("settings").put({ key, value } satisfies KeenleaSetting);
  });
}

export async function listSettings(): Promise<KeenleaSetting[]> {
  return withStore(["settings"], "readonly", async (tx) => {
    return requestToPromise(
      tx.objectStore("settings").getAll() as IDBRequest<KeenleaSetting[]>,
    );
  });
}

/* Model files ------------------------------------------------------------- */

export function modelFileKey(modelId: string, revision: string, path: string): string {
  return `${modelId}/${revision}/${path}`;
}

export async function getModelFile(key: string): Promise<KeenleaModelFileRecord | null> {
  return withStore(["modelFiles"], "readonly", async (tx) => {
    const result = await requestToPromise(
      tx.objectStore("modelFiles").get(key) as IDBRequest<KeenleaModelFileRecord | undefined>,
    );
    return result ?? null;
  });
}

export async function putModelFile(record: KeenleaModelFileRecord): Promise<void> {
  await withStore(["modelFiles"], "readwrite", async (tx) => {
    tx.objectStore("modelFiles").put(record);
  });
}

export async function listModelFilesForModel(
  modelId: string,
): Promise<KeenleaModelFileRecord[]> {
  return withStore(["modelFiles"], "readonly", async (tx) => {
    const all = await requestToPromise(
      tx.objectStore("modelFiles").getAll() as IDBRequest<KeenleaModelFileRecord[]>,
    );
    return all.filter((record) => record.modelId === modelId);
  });
}

export async function deleteModelFilesForModel(modelId: string): Promise<void> {
  await withStore(["modelFiles", "modelPartials"], "readwrite", async (tx) => {
    const files = await requestToPromise(
      tx.objectStore("modelFiles").getAll() as IDBRequest<KeenleaModelFileRecord[]>,
    );
    for (const file of files) {
      if (file.modelId === modelId) tx.objectStore("modelFiles").delete(file.key);
    }
    const partials = await requestToPromise(
      tx.objectStore("modelPartials").getAll() as IDBRequest<KeenleaModelPartialRecord[]>,
    );
    for (const partial of partials) {
      if (partial.modelId === modelId) tx.objectStore("modelPartials").delete(partial.key);
    }
  });
}

export async function getModelPartial(key: string): Promise<KeenleaModelPartialRecord | null> {
  return withStore(["modelPartials"], "readonly", async (tx) => {
    const result = await requestToPromise(
      tx.objectStore("modelPartials").get(key) as IDBRequest<
        KeenleaModelPartialRecord | undefined
      >,
    );
    return result ?? null;
  });
}

export async function putModelPartial(record: KeenleaModelPartialRecord): Promise<void> {
  await withStore(["modelPartials"], "readwrite", async (tx) => {
    tx.objectStore("modelPartials").put(record);
  });
}

export async function deleteModelPartial(key: string): Promise<void> {
  await withStore(["modelPartials"], "readwrite", async (tx) => {
    tx.objectStore("modelPartials").delete(key);
  });
}

export async function deleteModelFile(key: string): Promise<void> {
  await withStore(["modelFiles"], "readwrite", async (tx) => {
    tx.objectStore("modelFiles").delete(key);
  });
}

export async function listInstalledModels(): Promise<KeenleaInstalledModelRecord[]> {
  return withStore(["installs"], "readonly", async (tx) => {
    return requestToPromise(
      tx.objectStore("installs").getAll() as IDBRequest<KeenleaInstalledModelRecord[]>,
    );
  });
}

export async function getInstalledModel(
  modelId: string,
): Promise<KeenleaInstalledModelRecord | null> {
  return withStore(["installs"], "readonly", async (tx) => {
    const result = await requestToPromise(
      tx.objectStore("installs").get(modelId) as IDBRequest<
        KeenleaInstalledModelRecord | undefined
      >,
    );
    return result ?? null;
  });
}

export async function putInstalledModel(
  record: KeenleaInstalledModelRecord,
): Promise<void> {
  await withStore(["installs"], "readwrite", async (tx) => {
    tx.objectStore("installs").put(record);
  });
}

export async function deleteInstalledModel(modelId: string): Promise<void> {
  await withStore(["installs"], "readwrite", async (tx) => {
    tx.objectStore("installs").delete(modelId);
  });
}

export async function getModelStorageByModel(): Promise<
  { modelId: string; bytes: number; files: number }[]
> {
  return withStore(["modelFiles"], "readonly", async (tx) => {
    const files = await requestToPromise(
      tx.objectStore("modelFiles").getAll() as IDBRequest<KeenleaModelFileRecord[]>,
    );
    const grouped = new Map<string, { bytes: number; files: number }>();
    for (const file of files) {
      const current = grouped.get(file.modelId) ?? { bytes: 0, files: 0 };
      current.bytes += file.bytes;
      current.files += 1;
      grouped.set(file.modelId, current);
    }
    return [...grouped.entries()].map(([modelId, value]) => ({ modelId, ...value }));
  });
}

/* Export / import / delete ----------------------------------------------- */

export async function exportKeenleaData(): Promise<KeenleaExportPayload> {
  const [conversations, messages, memories, settings] = await Promise.all([
    listConversations(),
    withStore(["messages"], "readonly", async (tx) =>
      requestToPromise(tx.objectStore("messages").getAll() as IDBRequest<KeenleaMessage[]>),
    ),
    listMemories(),
    listSettings(),
  ]);
  const safeSettings = settings.filter((setting) =>
    ["memoryEnabled", "sidebarCollapsed", "wifiOnly"].includes(setting.key),
  );
  return {
    format: "keenlea-export",
    version: 1,
    exportedAt: new Date().toISOString(),
    conversations,
    messages,
    memories,
    settings: safeSettings,
  };
}

const ROLE_SET = new Set(["user", "assistant", "tool"]);
const STATUS_SET = new Set(["complete", "streaming", "cancelled", "error"]);

function isBoundedString(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}

export function validateKeenleaExport(raw: unknown): KeenleaExportPayload {
  if (!raw || typeof raw !== "object") throw new Error("Import file is not valid JSON.");
  const payload = raw as Record<string, unknown>;
  if (payload.format !== "keenlea-export" || payload.version !== 1) {
    throw new Error("This is not a Keenlea version 1 export.");
  }
  if (
    !Array.isArray(payload.conversations) ||
    !Array.isArray(payload.messages) ||
    !Array.isArray(payload.memories)
  ) {
    throw new Error("Import file is missing conversation or memory data.");
  }
  if (payload.conversations.length > 2000 || payload.messages.length > 50000) {
    throw new Error("Import file is too large to validate safely.");
  }
  const conversationIds = new Set<string>();
  const conversations: KeenleaConversation[] = [];
  for (const item of payload.conversations) {
    if (!item || typeof item !== "object") throw new Error("Invalid conversation in import.");
    const row = item as Record<string, unknown>;
    if (
      !isBoundedString(row.id, 80) ||
      !isBoundedString(row.title, 200) ||
      !isBoundedString(row.createdAt, 40) ||
      !isBoundedString(row.updatedAt, 40)
    ) {
      throw new Error("Invalid conversation fields in import.");
    }
    if (conversationIds.has(row.id)) throw new Error("Duplicate conversation id in import.");
    conversationIds.add(row.id);
    conversations.push({
      id: row.id,
      title: row.title || "Untitled",
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      modelId: typeof row.modelId === "string" ? row.modelId.slice(0, 80) : null,
      contextStartAt: typeof row.contextStartAt === "string" ? row.contextStartAt : null,
      contextSummary: typeof row.contextSummary === "string" ? row.contextSummary.slice(0, 8000) : null,
      contextSummaryThrough:
        typeof row.contextSummaryThrough === "string" ? row.contextSummaryThrough : null,
      preview: typeof row.preview === "string" ? row.preview.slice(0, 300) : "",
    });
  }
  const messages: KeenleaMessage[] = [];
  for (const item of payload.messages) {
    if (!item || typeof item !== "object") throw new Error("Invalid message in import.");
    const row = item as Record<string, unknown>;
    if (
      !isBoundedString(row.id, 80) ||
      !isBoundedString(row.conversationId, 80) ||
      !conversationIds.has(row.conversationId) ||
      !ROLE_SET.has(String(row.role)) ||
      !isBoundedString(row.content, 200000) ||
      !isBoundedString(row.createdAt, 40) ||
      !STATUS_SET.has(String(row.status))
    ) {
      throw new Error("Invalid message fields in import.");
    }
    messages.push({
      id: row.id,
      conversationId: row.conversationId,
      role: row.role as KeenleaMessage["role"],
      content: row.content,
      createdAt: row.createdAt,
      modelId: typeof row.modelId === "string" ? row.modelId.slice(0, 80) : null,
      status: row.status as KeenleaMessage["status"],
      error: typeof row.error === "string" ? row.error.slice(0, 2000) : null,
      citations: Array.isArray(row.citations)
        ? (row.citations as unknown[])
            .filter(
              (c): c is { title: string; url: string } =>
                !!c &&
                typeof c === "object" &&
                typeof (c as { title?: unknown }).title === "string" &&
                typeof (c as { url?: unknown }).url === "string",
            )
            .slice(0, 20)
        : null,
      attachments: Array.isArray(row.attachments)
        ? (row.attachments as KeenleaMessageAttachment[])
            .filter(
              (a) =>
                a &&
                typeof a.id === "string" &&
                typeof a.name === "string" &&
                typeof a.mime === "string" &&
                typeof a.size === "number" &&
                typeof a.modality === "string",
            )
            .slice(0, 8)
        : undefined,
      tool:
        row.tool && typeof row.tool === "object"
          ? (row.tool as KeenleaToolActivity)
          : null,
    });
  }
  const memories: KeenleaMemory[] = [];
  for (const item of payload.memories) {
    if (!item || typeof item !== "object") throw new Error("Invalid memory in import.");
    const row = item as Record<string, unknown>;
    if (
      !isBoundedString(row.id, 80) ||
      !isBoundedString(row.text, 4000) ||
      !isBoundedString(row.createdAt, 40) ||
      !isBoundedString(row.updatedAt, 40)
    ) {
      throw new Error("Invalid memory fields in import.");
    }
    memories.push({
      id: row.id,
      text: row.text,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
  const settings = Array.isArray(payload.settings)
    ? (payload.settings as unknown[])
        .filter(
          (setting): setting is KeenleaSetting =>
            !!setting &&
            typeof setting === "object" &&
            typeof (setting as { key?: unknown }).key === "string" &&
            ["memoryEnabled", "sidebarCollapsed", "wifiOnly"].includes(
              (setting as { key: string }).key,
            ),
        )
        .slice(0, 20)
    : [];
  return {
    format: "keenlea-export",
    version: 1,
    exportedAt: typeof payload.exportedAt === "string" ? payload.exportedAt : new Date().toISOString(),
    conversations,
    messages,
    memories,
    settings,
  };
}

export async function importKeenleaData(payload: KeenleaExportPayload): Promise<void> {
  const clean = validateKeenleaExport(payload);
  await withStore(
    ["conversations", "messages", "attachments", "memories", "settings"],
    "readwrite",
    async (tx) => {
      tx.objectStore("conversations").clear();
      tx.objectStore("messages").clear();
      tx.objectStore("attachments").clear();
      tx.objectStore("memories").clear();
      tx.objectStore("settings").clear();
      for (const conversation of clean.conversations) {
        tx.objectStore("conversations").put(conversation);
      }
      for (const message of clean.messages) tx.objectStore("messages").put(message);
      for (const memory of clean.memories) tx.objectStore("memories").put(memory);
      for (const setting of clean.settings) tx.objectStore("settings").put(setting);
    },
  );
}

export async function clearKeenleaConversationData(): Promise<void> {
  await withStore(["conversations", "messages", "attachments", "memories"], "readwrite", async (tx) => {
    tx.objectStore("conversations").clear();
    tx.objectStore("messages").clear();
    tx.objectStore("attachments").clear();
    tx.objectStore("memories").clear();
  });
}

export async function clearAllKeenleaData(): Promise<void> {
  await withStore(
    [
      "conversations",
      "messages",
      "attachments",
      "memories",
      "settings",
      "modelFiles",
      "modelPartials",
      "installs",
    ],
    "readwrite",
    async (tx) => {
      tx.objectStore("conversations").clear();
      tx.objectStore("messages").clear();
      tx.objectStore("attachments").clear();
      tx.objectStore("memories").clear();
      tx.objectStore("settings").clear();
      tx.objectStore("modelFiles").clear();
      tx.objectStore("modelPartials").clear();
      tx.objectStore("installs").clear();
    },
  );
}
