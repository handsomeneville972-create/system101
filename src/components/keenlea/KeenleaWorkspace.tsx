"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Info,
  MoreHorizontal,
  PanelLeft,
  Plus,
  Share2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { KeenleaComposer } from "./KeenleaComposer";
import { KeenleaMessage } from "./KeenleaMessage";
import { KeenleaModelManager } from "./KeenleaModelManager";
import { KeenleaPanel } from "./KeenleaPanel";
import {
  KeenleaDiagnosticsPanel,
  KeenleaMemoryPanel,
  KeenleaPrivacyPanel,
} from "./KeenleaPanels";
import { KeenleaSidebar } from "./KeenleaSidebar";
import { useKeenlea } from "@/lib/keenlea/useKeenlea";
import { getKeenleaSocialContext } from "@/lib/actions/keenlea-context";
import { selectActiveHistory } from "@/lib/keenlea/context";
import { statusLabel, statusTone } from "@/lib/keenlea/format";

type PanelKind = "models" | "memory" | "privacy" | "diagnostics" | null;

const SUGGESTIONS = [
  {
    label: "Explain a concept",
    prompt: "Explain how local AI inference works in one clear paragraph.",
  },
  {
    label: "Draft a post",
    prompt: "Draft a short, thoughtful post about what I am building.",
  },
  {
    label: "Summarise notes",
    prompt: "Help me summarise these notes: ",
  },
  {
    label: "Debug code",
    prompt: "Help me debug this code and explain the fix:\n\n",
  },
] as const;

export function KeenleaWorkspace({
  viewer,
}: {
  viewer: { id: string; name: string; avatarUrl: string | null };
}) {
  const controller = useKeenlea(viewer);
  const {
    mounted,
    status,
    capabilities,
    filteredConversations,
    activeConversation,
    activeId,
    messages,
    activeModel,
    activeModelInstalled,
    installed,
    sidebarCollapsed,
    setSidebarCollapsed,
    stream,
    compacting,
    toast,
    errorNotice,
    dismissError,
    draftAttachment,
    attachImage,
    removeAttachment,
    searchQuery,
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
    shareMessage,
    shareConversation,
    runTool,
    toolStatus,
    countActiveContextTokens,
    memoryEnabled,
  } = controller;

  const [draft, setDraft] = useState("");
  const [focusSignal, setFocusSignal] = useState(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [panel, setPanel] = useState<PanelKind>(null);
  const [contextOpen, setContextOpen] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [contextTokens, setContextTokens] = useState<number | null>(null);
  const [tokenBusy, setTokenBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const prefilledRef = useRef(false);
  const nearBottomRef = useRef(true);
  const lastCountRef = useRef(0);

  const isStreaming = Boolean(stream);
  const lastAssistantIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "assistant") return i;
    }
    return -1;
  }, [messages]);
  const lastMessage = messages[messages.length - 1];
  const activeContextMessages = useMemo(
    () =>
      activeConversation
        ? selectActiveHistory(messages, activeConversation)
        : [],
    [activeConversation, messages],
  );

  // "Ask Keenlea" on a post opens /keenlea?context=/posts/<id>. Only the
  // post the member chose is read, through the signed-in permission check.
  useEffect(() => {
    if (prefilledRef.current) return;
    const param = new URLSearchParams(window.location.search).get("context");
    if (!param) return;
    prefilledRef.current = true;
    void (async () => {
      const result = await getKeenleaSocialContext({ url: param });
      if (result.ok) {
        setDraft(`About this post:\n\n${result.text.slice(0, 3000)}\n\n`);
        setFocusSignal((value) => value + 1);
        controller.showToast("Post added to your draft");
      } else {
        controller.showToast(result.error);
      }
      window.history.replaceState(null, "", "/keenlea");
    })();
  }, [controller]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const sync = () => setIsMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  // Keep the latest message in view only when the reader is already near the bottom.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    if (messages.length > lastCountRef.current || isStreaming) {
      if (nearBottomRef.current) {
        node.scrollTop = node.scrollHeight;
      }
    }
    lastCountRef.current = messages.length;
  }, [messages, isStreaming, lastMessage?.content]);

  function handleScroll() {
    const node = scrollRef.current;
    if (!node) return;
    nearBottomRef.current =
      node.scrollHeight - node.scrollTop - node.clientHeight < 140;
  }

  async function handleNew() {
    if (isStreaming) return;
    await newConversation();
    setDraft("");
    removeAttachment();
    setContextOpen(false);
    setContextTokens(null);
    setFocusSignal((value) => value + 1);
  }

  async function handleSelect(id: string) {
    if (isStreaming && id !== activeId) return;
    await selectConversation(id);
    setDraft("");
    removeAttachment();
    setContextOpen(false);
    setContextTokens(null);
    nearBottomRef.current = true;
  }

  async function handleSend() {
    const text = draft;
    if (!text.trim() || submitting || isStreaming) return;
    setSubmitting(true);
    setDraft("");
    try {
      const ok = await sendMessage(text);
      if (!ok) setDraft(text);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckTokens() {
    if (tokenBusy) return;
    setTokenBusy(true);
    try {
      const count = await countActiveContextTokens();
      setContextTokens(count ?? null);
      if (count === null) {
        controller.showToast("Load the local model to count context tokens");
      }
    } finally {
      setTokenBusy(false);
    }
  }

  function chooseSuggestion(prompt: string) {
    setDraft(prompt);
    setFocusSignal((value) => value + 1);
  }

  function statusChip() {
    const tone = statusTone(status.status);
    return (
      <span className={`kn-status-chip is-${tone}`} title={status.detail}>
        <span className={`kn-status-dot is-${tone}`} aria-hidden="true" />
        {statusLabel(status.status)}
      </span>
    );
  }

  const showLanding = messages.length === 0;
  const sidebarCollapsedEffective = sidebarCollapsed && !isMobile;
  const modelBlockedReason =
    activeModelInstalled && activeModel
      ? status.status === "ERROR"
        ? "The local model reported an error. Open Models to repair or reinstall it before sending."
        : status.status === "INSUFFICIENT_RESOURCES"
          ? "The local model could not fit in memory. Close other tabs or open Models to retry."
          : status.status === "DISCONNECTED"
            ? "The local browser runtime is unavailable. Open Models to check this browser."
            : null
      : null;

  return (
    <div
      className={`kn-root${sidebarCollapsedEffective ? " is-rail" : ""}`}
      data-testid="keenlea-root"
    >
      <KeenleaSidebar
        collapsed={sidebarCollapsedEffective}
        onToggleCollapsed={() =>
          void setSidebarCollapsed(!sidebarCollapsedEffective)
        }
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        conversations={filteredConversations}
        activeId={activeId}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
        onNew={() => void handleNew()}
        onSelect={(id) => void handleSelect(id)}
        onRename={(id, title) => void renameConversation(id, title)}
        onDelete={(id) => void deleteConversation(id)}
        status={status}
        activeModel={activeModel}
        activeModelInstalled={activeModelInstalled}
        installed={installed}
        onOpenModels={() => setPanel("models")}
        onOpenSettings={() => setPanel("diagnostics")}
        onOpenMemory={() => setPanel("memory")}
        onOpenPrivacy={() => setPanel("privacy")}
        memoryEnabled={memoryEnabled}
        streaming={isStreaming || submitting}
      />

      <main className="kn-main">
        <header className="kn-header">
          <div className="kn-header-left">
            <button
              type="button"
              className="kn-icon-btn kn-mobile-history"
              aria-label="Open conversation history"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <PanelLeft size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <div className="kn-header-title">
              <h1>{activeConversation?.title ?? "Keenlea"}</h1>
              <span className="kn-header-sub">
                {activeModel ? activeModel.name : "Local assistant"} ·{" "}
                {statusLabel(status.status)}
              </span>
            </div>
          </div>
          <div className="kn-header-right">
            <span className="kn-local-pill">
              <ShieldCheck size={13} strokeWidth={1.9} aria-hidden="true" />
              Local only
            </span>
            {statusChip()}
            <button
              type="button"
              className="kn-icon-btn"
              aria-label="New conversation"
              title="New conversation"
              disabled={isStreaming || submitting}
              onClick={() => void handleNew()}
            >
              <Plus size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`kn-icon-btn${contextOpen ? " is-active" : ""}`}
              aria-label="Context information"
              aria-expanded={contextOpen}
              title="Active context and actions"
              onClick={() => {
                setContextOpen((value) => {
                  if (!value) setContextTokens(null);
                  return !value;
                });
              }}
            >
              <Info size={18} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <div className="kn-header-more">
              <button
                type="button"
                className="kn-icon-btn"
                aria-label="Conversation actions"
                aria-haspopup="menu"
                aria-expanded={headerMenuOpen}
                onClick={() => setHeaderMenuOpen((value) => !value)}
              >
                <MoreHorizontal size={19} strokeWidth={2} aria-hidden="true" />
              </button>
              {headerMenuOpen ? (
                <AnchoredMenu
                  label="Conversation actions"
                  className="right-0 top-[calc(100%+6px)] w-56"
                  innerClassName="kn-menu"
                  onClose={() => setHeaderMenuOpen(false)}
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="kn-menu-item"
                    disabled={isStreaming || submitting}
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      void handleNew();
                    }}
                  >
                    <Plus size={14} aria-hidden="true" /> New conversation
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="kn-menu-item"
                    disabled={!activeConversation || messages.length === 0 || isStreaming}
                    title={
                      !activeConversation || messages.length === 0
                        ? "No conversation messages to clear"
                        : isStreaming
                          ? "Stop generation before clearing context"
                          : undefined
                    }
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      void clearActiveContext();
                    }}
                  >
                    Clear active context
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="kn-menu-item"
                    disabled={!activeConversation || messages.length === 0}
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      void shareConversation();
                    }}
                  >
                    <Share2 size={14} aria-hidden="true" /> Share conversation
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="kn-menu-item is-danger"
                    disabled={!activeConversation}
                    title={
                      !activeConversation
                        ? "Start a conversation first"
                        : isStreaming
                          ? "Stop generation before deleting"
                          : undefined
                    }
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      if (!isStreaming) setConfirmDeleteOpen(true);
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" /> Clear and delete
                    conversation
                  </button>
                </AnchoredMenu>
              ) : null}
            </div>
          </div>
        </header>

        {contextOpen ? (
          <div className="kn-context-bar" role="region" aria-label="Active context information">
            <div className="kn-context-copy">
              <span>
                <strong>Active context</strong>{" "}
                {activeContextMessages.length} message
                {activeContextMessages.length === 1 ? "" : "s"}
                {activeConversation?.contextSummary ? " + local summary" : ""}
              </span>
              <span>
                Model limit {activeModel?.contextWindow.toLocaleString() ?? "—"}{" "}
                · active window{" "}
                {activeModel?.recommendedContextWindow.toLocaleString() ?? "—"} tokens
              </span>
              <span>
                Memory {memoryEnabled ? "on (local)" : "off"} ·{" "}
                {contextTokens !== null
                  ? `${contextTokens.toLocaleString()} tokens reported by local tokenizer`
                  : "Token count not measured yet"}
              </span>
            </div>
            <div className="kn-context-actions">
              <button
                type="button"
                className="kn-small-btn"
                disabled={!activeConversation || !activeModel || status.status !== "READY" || tokenBusy}
                title={
                  status.status !== "READY"
                    ? "Load the local model to count tokens with its tokenizer"
                    : "Count active context tokens with the local tokenizer"
                }
                onClick={() => void handleCheckTokens()}
              >
                {tokenBusy ? "Counting…" : "Count tokens"}
              </button>
              <button
                type="button"
                className="kn-small-btn"
                onClick={() => setPanel("memory")}
              >
                Memory
              </button>
              <button
                type="button"
                className="kn-small-btn"
                disabled={!activeConversation || messages.length === 0 || isStreaming}
                onClick={() => void clearActiveContext()}
              >
                Clear context
              </button>
              <button
                type="button"
                className="kn-icon-btn is-small"
                aria-label="Close context information"
                onClick={() => setContextOpen(false)}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        {!mounted ? (
          <div className="kn-loading" role="status">
            <span className="kn-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Opening local Keenlea storage…
          </div>
        ) : (
          <div
            className="kn-scroll"
            ref={scrollRef}
            onScroll={handleScroll}
            aria-label="Keenlea conversation"
          >
            <div className="kn-thread">
              {showLanding ? (
                <section className="kn-landing" aria-label="Start a local conversation">
                  <span className="kn-landing-mark">
                    <Image
                      src="/keenlea/keenlea-mark.png"
                      alt=""
                      width={46}
                      height={46}
                      className="kn-mark-img"
                      priority
                    />
                  </span>
                  <h2 className="kn-landing-title">KEENLEA</h2>
                  <p className="kn-landing-line">
                    One local assistant for thinking, writing and building —
                    running on your device.
                  </p>
                  {!activeModelInstalled ? (
                    <div className="kn-setup-strip">
                      <div>
                        <strong>No verified local model installed</strong>
                        <p>
                          Keenlea will not fall back to cloud inference. Review a
                          verified local model, its memory estimate and licence to
                          begin.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="kn-btn is-primary"
                        onClick={() => setPanel("models")}
                      >
                        Open Models
                      </button>
                    </div>
                  ) : status.status !== "READY" ? (
                    <p className="kn-setup-note">
                      {activeModel?.name} is installed. It loads into memory on
                      your first message.
                    </p>
                  ) : null}
                  <div className="kn-suggestions" aria-label="Suggestion shortcuts">
                    {SUGGESTIONS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        className="kn-suggestion"
                        onClick={() => chooseSuggestion(item.prompt)}
                      >
                        <span>{item.label}</span>
                        <ArrowRight size={14} strokeWidth={1.9} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </section>
              ) : (
                messages.map((message) => (
                  <KeenleaMessage
                    key={message.id}
                    message={message}
                    viewer={viewer}
                    streaming={isStreaming}
                    isLastAssistant={
                      lastAssistantIndex >= 0 &&
                      messages[lastAssistantIndex]?.id === message.id
                    }
                    canRegenerate={
                      !isStreaming &&
                      !submitting &&
                      activeModelInstalled &&
                      Boolean(activeModel) &&
                      lastAssistantIndex > 0
                    }
                    canTts={Boolean(capabilities?.modalities.tts.available)}
                    onCopy={(text) => void copyMessage(text)}
                    onShare={(text) =>
                      void shareMessage(text, activeConversation?.title)
                    }
                    onRegenerate={() => void regenerateLast()}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {errorNotice ? (
          <div className="kn-notice" role="alert">
            <span className="kn-notice-icon" aria-hidden="true">
              <AlertTriangle size={16} strokeWidth={2} />
            </span>
            <div className="kn-notice-copy">
              <strong>{errorNotice.title}</strong>
              <p>{errorNotice.detail}</p>
              {errorNotice.nextStep ? (
                <p className="kn-notice-next">{errorNotice.nextStep}</p>
              ) : null}
              {errorNotice.technical ? (
                <details className="kn-notice-tech">
                  <summary>Technical details</summary>
                  <code>{errorNotice.technical}</code>
                </details>
              ) : null}
            </div>
            <div className="kn-notice-actions">
              {!activeModelInstalled || status.status === "ERROR" ? (
                <button
                  type="button"
                  className="kn-small-btn is-primary"
                  onClick={() => setPanel("models")}
                >
                  Models
                </button>
              ) : null}
              <button
                type="button"
                className="kn-icon-btn is-small"
                aria-label="Dismiss notice"
                onClick={dismissError}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        <KeenleaComposer
          text={draft}
          onChange={setDraft}
          onSend={() => void handleSend()}
          onStop={stopGeneration}
          onAttachFile={(file) => void attachImage(file)}
          onRemoveAttachment={removeAttachment}
          attachment={draftAttachment}
          streaming={isStreaming}
          preparing={submitting && !isStreaming}
          compacting={compacting}
          modelReady={
            activeModelInstalled && Boolean(activeModel) && !modelBlockedReason
          }
          modelBlockedReason={modelBlockedReason}
          modelName={activeModel?.name ?? null}
          capabilities={capabilities}
          onOpenModels={() => setPanel("models")}
          onRunTool={(name, input) => void runTool(name, input)}
          toolStatus={toolStatus}
          focusSignal={focusSignal}
        />
      </main>

      {panel === "models" ? (
        <KeenleaModelManager controller={controller} onClose={() => setPanel(null)} />
      ) : null}
      {panel === "memory" ? (
        <KeenleaMemoryPanel controller={controller} onClose={() => setPanel(null)} />
      ) : null}
      {panel === "privacy" ? (
        <KeenleaPrivacyPanel controller={controller} onClose={() => setPanel(null)} />
      ) : null}
      {panel === "diagnostics" ? (
        <KeenleaDiagnosticsPanel controller={controller} onClose={() => setPanel(null)} />
      ) : null}
      {confirmDeleteOpen && activeConversation ? (
        <KeenleaPanel
          title="Delete conversation?"
          subtitle="This removes the conversation and messages from this browser. Model files, memory and other conversations are kept."
          onClose={() => setConfirmDeleteOpen(false)}
        >
          <div className="kn-confirm-body">
            <p>
              Delete <strong>{activeConversation.title}</strong>?
            </p>
            <div className="kn-progress-actions">
              <button
                type="button"
                className="kn-btn is-danger"
                onClick={() => {
                  const id = activeConversation.id;
                  setConfirmDeleteOpen(false);
                  void deleteConversation(id);
                  setDraft("");
                  removeAttachment();
                }}
              >
                <Trash2 size={14} aria-hidden="true" /> Delete conversation
              </button>
              <button
                type="button"
                className="kn-btn"
                onClick={() => setConfirmDeleteOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </KeenleaPanel>
      ) : null}

      {toast ? (
        <div key={toast.id} className="kn-toast" role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
