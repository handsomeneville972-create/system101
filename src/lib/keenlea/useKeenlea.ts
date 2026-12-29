"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BrowserLocalProvider } from "./browser-provider";
import {
  clearAllKeenleaData,
  deleteConversationCascade,
  deleteMemory,
  exportKeenleaData,
  getConversation,
  importKeenleaData,
  listConversations,
  listMemories,
  listMessages,
  listSettings,
  newKeenleaId,
  putConversation,
  putMemory,
  putMessage,
  deleteMessageCascade,
  searchMessageConversationIds,
  setSetting,
  validateKeenleaExport,
  type KeenleaConversation,
  type KeenleaMemory,
  type KeenleaMessage,
  type KeenleaToolActivity,
} from "./db";
import {
  buildSummarizationRequest,
  buildSystemPrompt,
  effectiveContextWindow,
  selectActiveHistory,
  toChatMessages,
  trimMessagesToBudget,
} from "./context";
import {
  fetchKeenleaWebPage,
  getKeenleaSocialContext,
} from "@/lib/actions/keenlea-context";
import { runKeenleaTool } from "./tools";
import type {
  KeenleaCapabilities,
  KeenleaChatMessage,
  KeenleaHealthCheck,
  KeenleaInstalledModel,
  KeenleaModel,
  KeenleaResourceCompatibility,
  KeenleaStatusSnapshot,
  KeenleaStorageUsage,
} from "./types";

const DEFAULT_SETTINGS = {
  activeModelId: null as string | null,
  memoryEnabled: false,
  sidebarCollapsed: false,
  wifiOnly: false,
};

export type KeenleaDraftAttachment = {
  id: string;
  name: string;
  mime: string;
  size: number;
  previewUrl: string;
  blob: Blob;
};

export type KeenleaStreamState = {
  messageId: string;
  requestId: string;
  compacting: boolean;
};

export type KeenleaErrorNotice = {
  title: string;
  detail: string;
  nextStep?: string;
  technical?: string;
};

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

function titleFromText(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "New conversation";
  return clean.length > 52 ? `${clean.slice(0, 52).trim()}…` : clean;
}

function previewFromText(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, 140);
}

async function preprocessLocalImage(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
    throw new Error("Use a JPEG, PNG, WebP or GIF image.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Images must be 10 MB or smaller.");
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxEdge = 1024;
    const longest = Math.max(bitmap.width, bitmap.height);
    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.86),
    );
    return blob ?? file;
  } catch {
    throw new Error("That image could not be read locally.");
  }
}

function sortConversations(list: KeenleaConversation[]): KeenleaConversation[] {
  return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function useKeenlea(viewer: {
  id: string;
  name: string;
  avatarUrl: string | null;
}) {
  const [provider] = useState(() => new BrowserLocalProvider());

  const [status, setStatus] = useState<KeenleaStatusSnapshot>(() =>
    provider.getStatus(),
  );
  const [capabilities, setCapabilities] = useState<KeenleaCapabilities | null>(
    null,
  );
  const [mounted, setMounted] = useState(false);
  const [models, setModels] = useState<KeenleaModel[]>([]);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [installed, setInstalled] = useState<KeenleaInstalledModel[]>([]);
  const [storageUsage, setStorageUsage] = useState<KeenleaStorageUsage | null>(
    null,
  );
  const [conversations, setConversations] = useState<KeenleaConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<KeenleaMessage[]>([]);
  const [memories, setMemories] = useState<KeenleaMemory[]>([]);
  const [memoryEnabled, setMemoryEnabled] = useState(false);
  const [activeModelId, setActiveModelIdState] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(false);
  const [wifiOnly, setWifiOnlyState] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMatchIds, setSearchMatchIds] = useState<Set<string>>(new Set());
  const [stream, setStream] = useState<KeenleaStreamState | null>(null);
  const [compacting, setCompacting] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(
    null,
  );
  const [errorNotice, setErrorNotice] = useState<KeenleaErrorNotice | null>(
    null,
  );
  const [health, setHealth] = useState<KeenleaHealthCheck[] | null>(null);
  const [draftAttachment, setDraftAttachmentState] =
    useState<KeenleaDraftAttachment | null>(null);
  const [toolStatus, setToolStatus] = useState<{
    name: string;
    status: KeenleaToolActivity["status"];
  } | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRequestRef = useRef<string | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const messagesRef = useRef<KeenleaMessage[]>([]);
  const storageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attachmentRef = useRef<KeenleaDraftAttachment | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    attachmentRef.current = draftAttachment;
  }, [draftAttachment]);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshInstalledAndStorage = useCallback(async () => {
    const [installedModels, usage] = await Promise.all([
      provider.listInstalledModels(),
      provider.getStorageUsage(),
    ]);
    setInstalled(installedModels);
    setStorageUsage(usage);
    return installedModels;
  }, [provider]);

  useEffect(() => {
    const unsubscribe = provider.subscribe((snapshot) => {
      setStatus(snapshot);
      if (snapshot.error) {
        setErrorNotice({
          title: "Local runtime status",
          detail: snapshot.error.whatHappened,
          nextStep: snapshot.error.nextStep,
          technical: snapshot.error.technical,
        });
      } else {
        // [VERIFIED] A healthy runtime snapshot clears only a stale runtime
        // error notice, leaving message-specific notices untouched.
        setErrorNotice((current) =>
          current?.title === "Local runtime status" ? null : current,
        );
      }
    });
    let cancelled = false;
    (async () => {
      try {
        const [settingsList, convs, mems] = await Promise.all([
          listSettings(),
          listConversations(),
          listMemories(),
        ]);
        if (cancelled) return;
        const settings = new Map(
          settingsList.map((item) => [item.key, item.value]),
        );
        const preferred =
          typeof settings.get("activeModelId") === "string"
            ? (settings.get("activeModelId") as string)
            : DEFAULT_SETTINGS.activeModelId;
        const memEnabled = Boolean(
          settings.get("memoryEnabled") ?? DEFAULT_SETTINGS.memoryEnabled,
        );
        const collapsed = Boolean(
          settings.get("sidebarCollapsed") ??
            DEFAULT_SETTINGS.sidebarCollapsed,
        );
        const wifi = Boolean(
          settings.get("wifiOnly") ?? DEFAULT_SETTINGS.wifiOnly,
        );
        setMemoryEnabled(memEnabled);
        setSidebarCollapsedState(collapsed);
        setWifiOnlyState(wifi);
        setActiveModelIdState(preferred);
        provider.setPreferences({ wifiOnly: wifi });
        setConversations(sortConversations(convs));
        setMemories(mems);
        const first = convs.length ? sortConversations(convs)[0] : null;
        setActiveId(first?.id ?? null);
        if (first) {
          const loaded = await listMessages(first.id);
          if (!cancelled) setMessages(loaded);
        }
        let modelList: KeenleaModel[] = [];
        try {
          modelList = await provider.listModels();
          if (!cancelled) {
            setModels(modelList);
            setManifestError(null);
          }
        } catch (error) {
          if (!cancelled) {
            setManifestError(
              error instanceof Error
                ? error.message
                : "Could not load the approved model manifest.",
            );
          }
        }
        await provider.initialize(
          modelList.some((model) => model.id === preferred) ? preferred : null,
        );
        if (cancelled) return;
        setCapabilities(await provider.getCapabilities());
        await refreshInstalledAndStorage();
        if (cancelled) return;
        setMounted(true);
      } catch (error) {
        if (cancelled) return;
        setManifestError(
          error instanceof Error
            ? error.message
            : "Keenlea could not read local storage.",
        );
        setMounted(true);
      }
    })();
    return () => {
      cancelled = true;
      unsubscribe();
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (storageTimer.current) clearTimeout(storageTimer.current);
      const attachment = attachmentRef.current;
      if (attachment) URL.revokeObjectURL(attachment.previewUrl);
    };
  }, [provider, refreshInstalledAndStorage]);

  useEffect(() => {
    if (!searchQuery.trim()) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void searchMessageConversationIds(searchQuery).then((ids) => {
        if (!cancelled) setSearchMatchIds(new Set(ids));
      });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === activeId) ?? null,
    [conversations, activeId],
  );
  const activeModel = useMemo(() => {
    const preferred = models.find((model) => model.id === activeModelId);
    const installedPreferred =
      preferred &&
      installed.some((entry) => entry.modelId === preferred.id)
        ? preferred
        : null;
    return (
      installedPreferred ??
      models.find((model) =>
        installed.some((entry) => entry.modelId === model.id),
      ) ??
      preferred ??
      null
    );
  }, [models, activeModelId, installed]);
  const activeModelInstalled = Boolean(
    activeModel && installed.some((entry) => entry.modelId === activeModel.id),
  );
  const filteredConversations = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle) return conversations;
    return conversations.filter(
      (item) =>
        item.title.toLowerCase().includes(needle) ||
        item.preview.toLowerCase().includes(needle) ||
        searchMatchIds.has(item.id),
    );
  }, [conversations, searchQuery, searchMatchIds]);

  const updateConversationState = useCallback(
    async (conversation: KeenleaConversation) => {
      await putConversation(conversation);
      setConversations((prev) =>
        sortConversations(
          prev.some((item) => item.id === conversation.id)
            ? prev.map((item) =>
                item.id === conversation.id ? conversation : item,
              )
            : [conversation, ...prev],
        ),
      );
    },
    [],
  );

  const ensureConversation = useCallback(async (): Promise<KeenleaConversation> => {
    const existing = activeId
      ? await getConversation(activeId)
      : null;
    if (existing) return existing;
    const now = new Date().toISOString();
    const conversation: KeenleaConversation = {
      id: newKeenleaId(),
      title: "New conversation",
      createdAt: now,
      updatedAt: now,
      modelId: activeModel?.id ?? null,
      contextStartAt: null,
      contextSummary: null,
      contextSummaryThrough: null,
      preview: "",
    };
    await updateConversationState(conversation);
    setActiveId(conversation.id);
    setMessages([]);
    return conversation;
  }, [activeId, activeModel?.id, updateConversationState]);

  const newConversation = useCallback(async () => {
    if (stream) return;
    const now = new Date().toISOString();
    const conversation: KeenleaConversation = {
      id: newKeenleaId(),
      title: "New conversation",
      createdAt: now,
      updatedAt: now,
      modelId: activeModel?.id ?? null,
      contextStartAt: null,
      contextSummary: null,
      contextSummaryThrough: null,
      preview: "",
    };
    await updateConversationState(conversation);
    setActiveId(conversation.id);
    setMessages([]);
    setErrorNotice(null);
  }, [activeModel?.id, stream, updateConversationState]);

  const selectConversation = useCallback(
    async (id: string) => {
      if (stream) return;
      setActiveId(id);
      setMessages(await listMessages(id));
      setErrorNotice(null);
    },
    [stream],
  );

  const renameConversation = useCallback(
    async (id: string, title: string) => {
      const clean = title.trim().slice(0, 120);
      if (!clean) return;
      const existing =
        conversations.find((item) => item.id === id) ?? (await getConversation(id));
      if (!existing) return;
      await updateConversationState({
        ...existing,
        title: clean,
        updatedAt: new Date().toISOString(),
      });
    },
    [conversations, updateConversationState],
  );

  const deleteConversation = useCallback(
    async (id: string) => {
      if (stream) return;
      await deleteConversationCascade(id);
      const remaining = conversations.filter((item) => item.id !== id);
      setConversations(remaining);
      if (activeId === id) {
        const next = remaining[0] ?? null;
        setActiveId(next?.id ?? null);
        setMessages(next ? await listMessages(next.id) : []);
      }
    },
    [activeId, conversations, stream],
  );

  const clearActiveContext = useCallback(async () => {
    if (!activeConversation || stream) return;
    const now = new Date().toISOString();
    await updateConversationState({
      ...activeConversation,
      contextStartAt: now,
      contextSummary: null,
      contextSummaryThrough: null,
      updatedAt: now,
    });
    showToast("Active context cleared. History is kept.");
  }, [activeConversation, showToast, stream, updateConversationState]);

  const addToolMessage = useCallback(
    async (
      conversation: KeenleaConversation,
      name: string,
      input: Record<string, unknown>,
      result: Awaited<ReturnType<typeof runKeenleaTool>>,
    ): Promise<KeenleaMessage> => {
      const timestamp = new Date().toISOString();
      const tool: KeenleaToolActivity = {
        name,
        status: result.result.ok
          ? "completed"
          : result.result.code === "TIMEOUT"
            ? "timeout"
            : result.result.code === "CANCELLED"
              ? "cancelled"
              : "error",
        input: JSON.stringify(input),
        output: result.result.ok ? result.result.output : undefined,
        error: result.result.ok ? undefined : result.result.error,
        durationMs: result.durationMs,
      };
      const message: KeenleaMessage = {
        id: newKeenleaId(),
        conversationId: conversation.id,
        role: "tool",
        content: result.result.ok ? result.result.output : result.result.error,
        createdAt: timestamp,
        modelId: activeModel?.id ?? null,
        status: result.result.ok ? "complete" : "error",
        tool,
      };
      await putMessage(message);
      setMessages((prev) => [...prev, message]);
      const updated: KeenleaConversation = {
        ...conversation,
        updatedAt: timestamp,
        preview: result.result.ok
          ? `Tool: ${name}`
          : `Tool error: ${name}`,
      };
      await updateConversationState(updated);
      return message;
    },
    [activeModel?.id, updateConversationState],
  );

  const runTool = useCallback(
    async (name: string, input: Record<string, unknown>) => {
      if (stream) return;
      const conversation = await ensureConversation();
      setToolStatus({ name, status: "running" });
      const controller = new AbortController();
      activeAbortRef.current = controller;
      const execution = await runKeenleaTool(name, input, {
        signal: controller.signal,
        socialContextLoader: async (url) => {
          const result = await getKeenleaSocialContext({ url });
          if (!result.ok) throw new Error(result.error);
          return { title: result.title, text: result.text };
        },
        webPageLoader: async (url) => {
          const result = await fetchKeenleaWebPage({ url });
          if (!result.ok) throw new Error(result.error);
          return {
            url: result.url,
            title: result.title,
            text: result.text,
            fetchedAt: result.fetchedAt,
          };
        },
      });
      await addToolMessage(conversation, name, input, execution);
      setToolStatus({
        name,
        status: execution.result.ok
          ? "completed"
          : execution.result.code === "TIMEOUT"
            ? "timeout"
            : "error",
      });
      activeAbortRef.current = null;
      if (!execution.result.ok) {
        showToast(execution.result.error);
      } else {
        showToast(`${execution.tool?.title ?? name} added locally`);
      }
    },
    [addToolMessage, ensureConversation, showToast, stream],
  );

  const loadModel = useCallback(
    async (modelId: string) => {
      const target = models.find((model) => model.id === modelId);
      if (!target || !installed.some((entry) => entry.modelId === modelId)) {
        showToast("Install a verified local model first.");
        return;
      }
      provider.setPreferredModel(modelId);
      await provider.loadModel(modelId);
    },
    [installed, models, provider, showToast],
  );

  const setActiveModel = useCallback(
    async (modelId: string) => {
      setActiveModelIdState(modelId);
      await setSetting("activeModelId", modelId);
      provider.setPreferredModel(modelId);
    },
    [provider],
  );

  const installModel = useCallback(
    async (modelId: string) => {
      provider.setPreferences({ wifiOnly });
      await provider.installModel(modelId);
      const list = await refreshInstalledAndStorage();
      const snapshot = provider.getStatus();
      if (
        list.some((entry) => entry.modelId === modelId) &&
        snapshot.status === "READY"
      ) {
        setActiveModelIdState(modelId);
        await setSetting("activeModelId", modelId);
      }
    },
    [provider, refreshInstalledAndStorage, wifiOnly],
  );

  const pauseDownload = useCallback(() => provider.pauseDownload(), [provider]);
  const resumeDownload = useCallback(async () => {
    await provider.resumeDownload();
  }, [provider]);
  const cancelDownload = useCallback(async () => {
    await provider.cancelDownload();
    await refreshInstalledAndStorage();
  }, [provider, refreshInstalledAndStorage]);

  const removeModel = useCallback(
    async (modelId: string) => {
      await provider.removeModel(modelId);
      const list = await refreshInstalledAndStorage();
      if (activeModelId === modelId) {
        const next = list[0]?.modelId ?? null;
        setActiveModelIdState(next);
        await setSetting("activeModelId", next);
      }
    },
    [activeModelId, provider, refreshInstalledAndStorage],
  );

  const refreshManifest = useCallback(async () => {
    try {
      const list = await provider.refreshModels();
      setModels(list);
      setManifestError(null);
      setErrorNotice(null);
      await provider.initialize();
      setCapabilities(await provider.getCapabilities());
      await refreshInstalledAndStorage();
    } catch (error) {
      setManifestError(
        error instanceof Error
          ? error.message
          : "Could not load the approved model manifest.",
      );
    }
  }, [provider, refreshInstalledAndStorage]);

  const checkCompatibility = useCallback(
    (model: KeenleaModel): Promise<KeenleaResourceCompatibility> =>
      provider.checkCompatibility(model, { wifiOnly }),
    [provider, wifiOnly],
  );

  const runHealthCheck = useCallback(async () => {
    const checks = await provider.healthCheck();
    setHealth(checks);
    return checks;
  }, [provider]);

  const addMemory = useCallback(
    async (text: string) => {
      const clean = text.trim().slice(0, 1000);
      if (!clean) return;
      const now = new Date().toISOString();
      const memory: KeenleaMemory = {
        id: newKeenleaId(),
        text: clean,
        createdAt: now,
        updatedAt: now,
      };
      await putMemory(memory);
      setMemories((prev) => [...prev, memory]);
    },
    [],
  );

  const editMemory = useCallback(async (id: string, text: string) => {
    const clean = text.trim().slice(0, 1000);
    if (!clean) return;
    setMemories((prev) =>
      prev.map((memory) =>
        memory.id === id
          ? { ...memory, text: clean, updatedAt: new Date().toISOString() }
          : memory,
      ),
    );
    const existing = (await listMemories()).find((m) => m.id === id);
    if (existing) {
      await putMemory({
        ...existing,
        text: clean,
        updatedAt: new Date().toISOString(),
      });
    }
  }, []);

  const removeMemory = useCallback(async (id: string) => {
    await deleteMemory(id);
    setMemories((prev) => prev.filter((memory) => memory.id !== id));
  }, []);

  const toggleMemoryEnabled = useCallback(async () => {
    const next = !memoryEnabled;
    setMemoryEnabled(next);
    await setSetting("memoryEnabled", next);
  }, [memoryEnabled]);

  const setSidebarCollapsed = useCallback(async (next: boolean) => {
    setSidebarCollapsedState(next);
    await setSetting("sidebarCollapsed", next);
  }, []);

  const setWifiOnly = useCallback(async (next: boolean) => {
    setWifiOnlyState(next);
    provider.setPreferences({ wifiOnly: next });
    await setSetting("wifiOnly", next);
  }, [provider]);

  const attachImage = useCallback(
    async (file: File) => {
      setErrorNotice(null);
      try {
        const blob = await preprocessLocalImage(file);
        const previous = attachmentRef.current;
        if (previous) URL.revokeObjectURL(previous.previewUrl);
        const previewUrl = URL.createObjectURL(blob);
        const attachment: KeenleaDraftAttachment = {
          id: newKeenleaId(),
          name: file.name.slice(0, 120),
          mime: blob.type || file.type,
          size: blob.size,
          previewUrl,
          blob,
        };
        attachmentRef.current = attachment;
        setDraftAttachmentState(attachment);
        if (!capabilities?.modalities.vision.available) {
          setErrorNotice({
            title: "This model is text-only",
            detail:
              "The image stays local and your message is preserved, but Keenlea cannot analyse images with the active text model.",
            nextStep:
              "Remove the image to send text, or install a verified local vision model when one is available. No image was uploaded.",
          });
        }
      } catch (error) {
        setErrorNotice({
          title: "Image was not added",
          detail:
            error instanceof Error
              ? error.message
              : "Could not read that image locally.",
          nextStep: "Choose a JPEG, PNG, WebP or GIF under 10 MB.",
        });
      }
    },
    [capabilities],
  );

  const removeAttachment = useCallback(() => {
    const previous = attachmentRef.current;
    if (previous) URL.revokeObjectURL(previous.previewUrl);
    attachmentRef.current = null;
    setDraftAttachmentState(null);
    if (!capabilities?.modalities.vision.available) setErrorNotice(null);
  }, [capabilities]);

  const persistAssistant = useCallback(async (message: KeenleaMessage) => {
    await putMessage(message);
  }, []);

  const shrinkToBudget = useCallback(
    async (
      messages: KeenleaChatMessage[],
      budget: number,
    ): Promise<KeenleaChatMessage[]> => {
      const current = messages.map((message) => ({ ...message }));
      let tokens = await provider.countTokens(current);
      let guard = 0;
      while (tokens !== null && tokens > budget && current.length > 2 && guard < 40) {
        guard += 1;
        const lastUserIndex = [...current]
          .map((message, index) => ({ message, index }))
          .reverse()
          .find((entry) => entry.message.role === "user")?.index ?? -1;
        const removeIndex = current.findIndex(
          (message, index) =>
            index > 0 &&
            message.role !== "system" &&
            index !== lastUserIndex,
        );
        if (removeIndex < 0) break;
        current.splice(removeIndex, 1);
        tokens = await provider.countTokens(current);
      }
      if (tokens === null) {
        return trimMessagesToBudget(current, budget).messages;
      }
      if (tokens > budget) {
        const target = current.find(
          (message, index) => index > 0 && message.role !== "system",
        );
        if (target) {
          const ratio = Math.max(0.25, budget / tokens);
          target.content = target.content.slice(
            -Math.max(200, Math.floor(target.content.length * ratio)),
          );
        }
      }
      return current;
    },
    [provider],
  );

  const generateReply = useCallback(
    async (
      conversation: KeenleaConversation,
      history: KeenleaMessage[],
      model: KeenleaModel,
    ) => {
      if (provider.getStatus().status !== "READY" || provider.getStatus().modelId !== model.id) {
        await provider.loadModel(model.id);
        if (provider.getStatus().status !== "READY") {
          setErrorNotice({
            title: "Local model is not ready",
            detail: provider.getStatus().detail,
            nextStep:
              "Open Models to install, load or repair the verified local model. Your message was saved locally.",
            technical: provider.getStatus().error?.technical,
          });
          return;
        }
      }
      let currentConversation = await getConversation(conversation.id) ?? conversation;
      const systemPrompt = buildSystemPrompt({
        memories,
        memoryEnabled,
        modelName: model.name,
      });
      let activeHistory = selectActiveHistory(history, currentConversation);
      let chatMessages = toChatMessages(
        systemPrompt,
        activeHistory,
        currentConversation.contextSummary,
      );
      const budget = effectiveContextWindow(model, 256);
      const tokenCount = await provider.countTokens(chatMessages);
      if (tokenCount !== null && tokenCount > budget) {
        setCompacting(true);
        try {
          const chatHistory = activeHistory.filter(
            (message) =>
              (message.role === "user" || message.role === "assistant") &&
              message.content.trim(),
          );
          const keepRecent = Math.min(2, chatHistory.length);
          const older = chatHistory.slice(
            0,
            Math.max(0, chatHistory.length - keepRecent),
          );
          if (older.length > 0) {
            const requestId = `compact-${newKeenleaId()}`;
            let summaryMessages = buildSummarizationRequest(older);
            const summaryTokens = await provider.countTokens(summaryMessages);
            if (summaryTokens !== null && summaryTokens > budget) {
              summaryMessages = trimMessagesToBudget(summaryMessages, budget).messages;
            }
            const summaryResult = await provider.chatStream({
              requestId,
              messages: summaryMessages,
              maxNewTokens: Math.min(180, Math.max(64, Math.floor(budget / 4))),
              temperature: 0,
            });
            const summaryText = summaryResult.text.trim();
            if (summaryText) {
              currentConversation = {
                ...currentConversation,
                contextSummary: summaryText.slice(0, 8000),
                contextSummaryThrough: older[older.length - 1]?.createdAt ?? null,
                updatedAt: new Date().toISOString(),
              };
              await updateConversationState(currentConversation);
              activeHistory = selectActiveHistory(history, currentConversation);
              chatMessages = toChatMessages(
                systemPrompt,
                activeHistory,
                currentConversation.contextSummary,
              );
            }
          }
        } catch {
          showToast(
            "Could not summarise older context; older messages were left out of active context.",
          );
        } finally {
          setCompacting(false);
        }
        chatMessages = await shrinkToBudget(chatMessages, budget);
      } else if (tokenCount === null) {
        chatMessages = trimMessagesToBudget(chatMessages, budget).messages;
      }

      const assistantId = newKeenleaId();
      const assistantTimestamp = new Date().toISOString();
      const assistantMessage: KeenleaMessage = {
        id: assistantId,
        conversationId: currentConversation.id,
        role: "assistant",
        content: "",
        createdAt: assistantTimestamp,
        modelId: model.id,
        status: "streaming",
      };
      await putMessage(assistantMessage);
      setMessages((prev) => [
        ...prev.filter((item) => item.id !== assistantMessage.id),
        assistantMessage,
      ]);
      const requestId = crypto.randomUUID();
      activeRequestRef.current = requestId;
      const controller = new AbortController();
      activeAbortRef.current = controller;
      setStream({
        messageId: assistantId,
        requestId,
        compacting: false,
      });
      setErrorNotice(null);
      let latestContent = "";
      let persistCounter = 0;
      const persist = async () => {
        const snapshot: KeenleaMessage = {
          ...assistantMessage,
          content: latestContent,
        };
        await persistAssistant(snapshot);
      };
      try {
        const result = await provider.chatStream({
          requestId,
          messages: chatMessages,
          maxNewTokens: model.recommendedContextWindow >= 2048 ? 384 : 256,
          temperature: 0.4,
          topP: 0.9,
          signal: controller.signal,
          onToken: (token) => {
            latestContent += token;
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? { ...message, content: latestContent }
                  : message,
              ),
            );
            persistCounter += 1;
            if (persistCounter % 12 === 0) {
              if (storageTimer.current) clearTimeout(storageTimer.current);
              storageTimer.current = setTimeout(() => void persist(), 300);
            }
          },
        });
        const finalText = result.text || latestContent;
        const finalMessage: KeenleaMessage = {
          ...assistantMessage,
          content: finalText,
          status: result.cancelled ? "cancelled" : "complete",
          error: result.cancelled ? "Stopped by user." : null,
        };
        await putMessage(finalMessage);
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantId ? finalMessage : message,
          ),
        );
        const updatedConversation: KeenleaConversation = {
          ...currentConversation,
          updatedAt: new Date().toISOString(),
          preview: previewFromText(finalText),
          modelId: model.id,
        };
        await updateConversationState(updatedConversation);
      } catch (error) {
        const partial =
          latestContent ||
          (error as { partialText?: string }).partialText ||
          "";
        const errorMessage = error instanceof Error ? error.message : String(error);
        const failedMessage: KeenleaMessage = {
          ...assistantMessage,
          content: partial,
          status: "error",
          error: errorMessage,
        };
        await putMessage(failedMessage);
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantId ? failedMessage : message,
          ),
        );
        setErrorNotice({
          title: "Local generation failed",
          detail:
            "The local model stopped before finishing. Your conversation is saved on this device.",
          nextStep:
            "Retry with Regenerate, shorten the message, or compact the context. Completed text was preserved if any was produced.",
          technical: errorMessage,
        });
      } finally {
        if (storageTimer.current) clearTimeout(storageTimer.current);
        activeRequestRef.current = null;
        activeAbortRef.current = null;
        setStream(null);
      }
    },
    [
      memoryEnabled,
      memories,
      provider,
      persistAssistant,
      shrinkToBudget,
      showToast,
      updateConversationState,
    ],
  );

  const sendMessage = useCallback(
    async (rawText: string): Promise<boolean> => {
      const text = rawText.trim();
      if (!text || stream) return false;
      if (draftAttachment && !capabilities?.modalities.vision.available) {
        setErrorNotice({
          title: "This model is text-only",
          detail:
            "Your image and message are preserved locally, but the active text model cannot analyse images.",
          nextStep:
            "Remove the image to send the text, or use a verified local vision model when available.",
        });
        return false;
      }
      if (!activeModel || !activeModelInstalled) {
        setErrorNotice({
          title: "Install a local model to start",
          detail:
            "No verified local model is installed on this device, so Keenlea cannot generate a reply yet.",
          nextStep:
            "Open Models, review the size, licence and memory estimate, and install the approved local model. Your draft stays in the composer.",
        });
        return false;
      }
      const conversation = await ensureConversation();
      const timestamp = new Date().toISOString();
      const userMessage: KeenleaMessage = {
        id: newKeenleaId(),
        conversationId: conversation.id,
        role: "user",
        content: text,
        createdAt: timestamp,
        modelId: activeModel.id,
        status: "complete",
        attachments: draftAttachment
          ? [
              {
                id: draftAttachment.id,
                name: draftAttachment.name,
                mime: draftAttachment.mime,
                size: draftAttachment.size,
                modality: "vision",
              },
            ]
          : undefined,
      };
      await putMessage(userMessage);
      const nextMessages = [...messagesRef.current, userMessage];
      setMessages(nextMessages);
      const updatedConversation: KeenleaConversation = {
        ...conversation,
        title:
          conversation.title === "New conversation"
            ? titleFromText(text)
            : conversation.title,
        updatedAt: timestamp,
        preview: previewFromText(text),
        modelId: activeModel.id,
      };
      await updateConversationState(updatedConversation);
      removeAttachment();
      setErrorNotice(null);
      await generateReply(updatedConversation, nextMessages, activeModel);
      return true;
    },
    [
      activeModel,
      activeModelInstalled,
      capabilities,
      draftAttachment,
      ensureConversation,
      generateReply,
      removeAttachment,
      stream,
      updateConversationState,
    ],
  );

  const stopGeneration = useCallback(() => {
    const requestId = activeRequestRef.current;
    if (requestId) provider.cancel(requestId);
    activeAbortRef.current?.abort();
  }, [provider]);

  const regenerateLast = useCallback(async () => {
    if (stream || !activeModel || !activeModelInstalled) return;
    const current = messagesRef.current;
    let lastAssistantIndex = -1;
    for (let i = current.length - 1; i >= 0; i -= 1) {
      if (current[i].role === "assistant") {
        lastAssistantIndex = i;
        break;
      }
    }
    if (lastAssistantIndex < 0) return;
    const lastAssistant = current[lastAssistantIndex];
    if (lastAssistant.status === "streaming") return;
    await deleteMessageCascade(lastAssistant.id);
    const withoutAssistant = current.filter(
      (message) => message.id !== lastAssistant.id,
    );
    setMessages(withoutAssistant);
    const conversation = await getConversation(activeId ?? "");
    if (!conversation) return;
    await generateReply(conversation, withoutAssistant, activeModel);
  }, [activeId, activeModel, activeModelInstalled, generateReply, stream]);

  const countActiveContextTokens = useCallback(async (): Promise<number | null> => {
    if (!activeConversation || !activeModel || provider.getStatus().status !== "READY") {
      return null;
    }
    const history = selectActiveHistory(messagesRef.current, activeConversation);
    const prompt = buildSystemPrompt({
      memories,
      memoryEnabled,
      modelName: activeModel.name,
    });
    const chat = toChatMessages(prompt, history, activeConversation.contextSummary);
    return provider.countTokens(chat);
  }, [activeConversation, activeModel, memories, memoryEnabled, provider]);

  const copyMessage = useCallback(
    async (text: string) => {
      const copied = await copyText(text);
      showToast(copied ? "Copied locally" : "Could not copy");
    },
    [showToast],
  );

  const shareMessage = useCallback(
    async (text: string, title?: string) => {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share({ title: title ?? "Keenlea message", text });
          showToast("Shared");
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      const copied = await copyText(text);
      showToast(copied ? "Copied locally" : "Could not share");
    },
    [showToast],
  );

  const shareConversation = useCallback(async () => {
    if (!activeConversation) return;
    const transcript = messagesRef.current
      .filter((message) => message.role !== "tool")
      .map(
        (message) =>
          `${message.role === "user" ? viewer.name : "Keenlea"}: ${message.content}`,
      )
      .join("\n\n");
    if (!transcript.trim()) {
      showToast("Nothing to share yet");
      return;
    }
    await shareMessage(transcript, activeConversation.title);
  }, [activeConversation, shareMessage, showToast, viewer.name]);

  const exportData = useCallback(async () => {
    const payload = await exportKeenleaData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `keenlea-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Export downloaded (plain text JSON)");
  }, [showToast]);

  const importData = useCallback(
    async (rawJson: string) => {
      const parsed = validateKeenleaExport(JSON.parse(rawJson) as unknown);
      await importKeenleaData(parsed);
      const [convs, mems, settingsList] = await Promise.all([
        listConversations(),
        listMemories(),
        listSettings(),
      ]);
      const sorted = sortConversations(convs);
      setConversations(sorted);
      setMemories(mems);
      const settings = new Map(settingsList.map((item) => [item.key, item.value]));
      const importedWifi = Boolean(settings.get("wifiOnly") ?? false);
      setMemoryEnabled(Boolean(settings.get("memoryEnabled") ?? false));
      setSidebarCollapsedState(Boolean(settings.get("sidebarCollapsed") ?? false));
      setWifiOnlyState(importedWifi);
      provider.setPreferences({ wifiOnly: importedWifi });
      const next = sorted[0] ?? null;
      setActiveId(next?.id ?? null);
      setMessages(next ? await listMessages(next.id) : []);
      showToast("Local data imported");
    },
    [provider, showToast],
  );

  const clearAllData = useCallback(async () => {
    if (stream) return;
    const statusNow = provider.getStatus();
    if (
      statusNow.status === "READY" ||
      statusNow.status === "MODEL_LOADING" ||
      statusNow.status === "PROCESSING"
    ) {
      await provider.unloadModel();
    }
    for (const entry of installed) {
      await provider.removeModel(entry.modelId);
    }
    await clearAllKeenleaData();
    setConversations([]);
    setActiveId(null);
    setMessages([]);
    setMemories([]);
    setMemoryEnabled(false);
    setActiveModelIdState(null);
    setSidebarCollapsedState(false);
    setWifiOnlyState(false);
    setInstalled([]);
    setStorageUsage(null);
    setHealth(null);
    removeAttachment();
    provider.setPreferences({ wifiOnly: false });
    setErrorNotice(null);
    await provider.initialize(null);
    showToast("All local Keenlea data deleted from this browser");
  }, [installed, provider, removeAttachment, showToast, stream]);

  const dismissError = useCallback(() => setErrorNotice(null), []);

  return {
    provider,
    status,
    capabilities,
    mounted,
    models,
    manifestError,
    installed,
    storageUsage,
    conversations,
    filteredConversations,
    activeConversation,
    activeId,
    messages,
    memories,
    memoryEnabled,
    activeModel,
    activeModelId,
    activeModelInstalled,
    sidebarCollapsed,
    wifiOnly,
    stream,
    compacting,
    toast,
    errorNotice,
    health,
    draftAttachment,
    toolStatus,
    searchQuery,
    viewer,
    setSearchQuery,
    newConversation,
    selectConversation,
    renameConversation,
    deleteConversation,
    clearActiveContext,
    sendMessage,
    stopGeneration,
    regenerateLast,
    copyMessage,
    countActiveContextTokens,
    shareMessage,
    shareConversation,
    runTool,
    loadModel,
    setActiveModel,
    installModel,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    removeModel,
    refreshManifest,
    checkCompatibility,
    runHealthCheck,
    addMemory,
    editMemory,
    removeMemory,
    toggleMemoryEnabled,
    setSidebarCollapsed,
    setWifiOnly,
    attachImage,
    removeAttachment,
    exportData,
    importData,
    clearAllData,
    dismissError,
    showToast,
    setToast,
    setHealth,
  };
}

export type KeenleaController = ReturnType<typeof useKeenlea>;
