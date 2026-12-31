"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import {
  AudioLines,
  Calculator,
  Clock3,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  Mic,
  Send,
  Square,
  Wrench,
  X,
} from "lucide-react";
import type { KeenleaCapabilities, KeenleaModality } from "@/lib/keenlea/types";
import type { KeenleaDraftAttachment } from "@/lib/keenlea/useKeenlea";
import { formatKeenleaBytes } from "@/lib/keenlea/format";

export function KeenleaComposer({
  text,
  onChange,
  onSend,
  onStop,
  onAttachFile,
  onRemoveAttachment,
  attachment,
  streaming,
  preparing,
  compacting,
  modelReady,
  modelBlockedReason,
  modelName,
  capabilities,
  onOpenModels,
  onRunTool,
  toolStatus,
  focusSignal,
}: {
  text: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  onAttachFile: (file: File) => void;
  onRemoveAttachment: () => void;
  attachment: KeenleaDraftAttachment | null;
  streaming: boolean;
  preparing?: boolean;
  compacting: boolean;
  modelReady: boolean;
  modelBlockedReason?: string | null;
  modelName: string | null;
  capabilities: KeenleaCapabilities | null;
  onOpenModels: () => void;
  onRunTool: (name: string, input: Record<string, unknown>) => void;
  toolStatus: { name: string; status: string } | null;
  focusSignal: number;
}) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [calcExpression, setCalcExpression] = useState("");
  const [socialUrl, setSocialUrl] = useState("");
  const [webUrl, setWebUrl] = useState("");
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visionAvailable = Boolean(capabilities?.modalities.vision.available);
  const imageBlocked = Boolean(attachment && !visionAvailable);
  const canSend =
    text.trim().length > 0 &&
    !streaming &&
    !preparing &&
    !compacting &&
    modelReady &&
    !imageBlocked;

  useEffect(() => {
    const frame = requestAnimationFrame(() => textareaRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [focusSignal]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(220, Math.max(48, el.scrollHeight))}px`;
  }, [text]);

  const disabledReason = !modelReady
    ? (modelBlockedReason ??
      "Install and load a verified local model in Models before sending.")
    : imageBlocked
      ? "Remove the image to send text with this text-only model."
      : preparing
        ? "Preparing the local model and active context."
      : streaming
        ? "Generation is running. Stop it before sending another message."
        : compacting
          ? "Compacting older context locally."
          : null;

  function submit() {
    if (!canSend) return;
    onSend();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  }

  function pickFile() {
    if (streaming) return;
    fileInputRef.current?.click();
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      onAttachFile(file);
      setPreviewExpanded(false);
    }
    event.target.value = "";
  }

  function unavailableModality(modality: KeenleaModality): string {
    return (
      capabilities?.modalities[modality].reason ??
      "This local capability is not installed or verified on this device."
    );
  }

  return (
    <div className="kn-composer-wrap">
      {attachment ? (
        <div className="kn-attachment-preview">
          <button
            type="button"
            className={`kn-attachment-thumb${previewExpanded ? " is-expanded" : ""}`}
            onClick={() => setPreviewExpanded((value) => !value)}
            aria-expanded={previewExpanded}
            aria-label={
              previewExpanded ? "Collapse image preview" : "Expand image preview"
            }
          >
            {/* Local object URL only; never uploaded. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={attachment.previewUrl} alt={attachment.name} />
          </button>
          <div className="kn-attachment-info">
            <span className="kn-attachment-name">{attachment.name}</span>
            <span className="kn-attachment-meta">
              {formatKeenleaBytes(attachment.size)} · kept on this device
            </span>
            {!visionAvailable ? (
              <span className="kn-attachment-warning">
                Text-only model: image stays local and your message is preserved.
                <button
                  type="button"
                  className="kn-inline-link"
                  onClick={onOpenModels}
                >
                  View local models
                </button>
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className="kn-attachment-remove"
            aria-label="Remove image attachment"
            onClick={() => {
              onRemoveAttachment();
              setPreviewExpanded(false);
            }}
          >
            <X size={14} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div
        className="kn-composer"
        data-blocked={disabledReason ? "true" : "false"}
      >
        <textarea
          ref={textareaRef}
          className="kn-composer-input"
          value={text}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={
            modelReady
              ? "Message Keenlea locally…"
              : "Install a local model to start, or write a draft here…"
          }
          aria-label="Message Keenlea"
          rows={1}
          dir="auto"
          disabled={streaming}
        />

        <div className="kn-composer-bar">
          <div className="kn-composer-left">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="kn-visually-hidden"
              onChange={onFileChange}
              tabIndex={-1}
              aria-hidden="true"
              aria-label="Choose an image file to attach locally"
            />
            <button
              type="button"
              className="kn-icon-btn"
              aria-label="Attach image locally"
              title="Attach an image (stays on this device)"
              disabled={streaming}
              onClick={pickFile}
            >
              <ImagePlus size={17} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="kn-icon-btn"
              aria-label={`Voice input unavailable: ${unavailableModality("asr")}`}
              title={unavailableModality("asr")}
              disabled
            >
              <Mic size={17} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <div className="kn-tools-wrap">
              <button
                type="button"
                className={`kn-icon-btn${toolsOpen ? " is-active" : ""}`}
                aria-label="Local tools"
                aria-expanded={toolsOpen}
                aria-haspopup="dialog"
                title="Local tools"
                disabled={streaming}
                onClick={() => setToolsOpen((value) => !value)}
              >
                <Wrench size={16} strokeWidth={1.9} aria-hidden="true" />
              </button>
              {toolsOpen ? (
                <div
                  className="kn-tools-panel"
                  role="dialog"
                  aria-label="Local tools"
                >
                  <div className="kn-tools-row">
                    <span className="kn-tools-label">
                      <Clock3 size={14} aria-hidden="true" /> Local time
                    </span>
                    <button
                      type="button"
                      className="kn-small-btn"
                      onClick={() => onRunTool("local_time", {})}
                    >
                      Add
                    </button>
                  </div>
                  <div className="kn-tools-row kn-tools-row--stack">
                    <label className="kn-tools-label" htmlFor="kn-calc-input">
                      <Calculator size={14} aria-hidden="true" /> Calculator
                    </label>
                    <div className="kn-tools-inline">
                      <input
                        id="kn-calc-input"
                        className="kn-small-input"
                        value={calcExpression}
                        onChange={(event) => setCalcExpression(event.target.value)}
                        placeholder="(12 + 8) * 3"
                        dir="ltr"
                      />
                      <button
                        type="button"
                        className="kn-small-btn"
                        disabled={!calcExpression.trim()}
                        onClick={() => {
                          onRunTool("calculator", {
                            expression: calcExpression,
                          });
                          setToolsOpen(false);
                        }}
                      >
                        Run
                      </button>
                    </div>
                  </div>
                  <div className="kn-tools-row kn-tools-row--stack">
                    <label className="kn-tools-label" htmlFor="kn-social-input">
                      <Link2 size={14} aria-hidden="true" /> Authorised post /
                      Signal link
                    </label>
                    <div className="kn-tools-inline">
                      <input
                        id="kn-social-input"
                        className="kn-small-input"
                        value={socialUrl}
                        onChange={(event) => setSocialUrl(event.target.value)}
                        placeholder="/posts/… or /suggy/…"
                        dir="ltr"
                      />
                      <button
                        type="button"
                        className="kn-small-btn"
                        disabled={!socialUrl.trim()}
                        onClick={() => {
                          onRunTool("social_context", { url: socialUrl });
                          setSocialUrl("");
                          setToolsOpen(false);
                        }}
                      >
                        Read
                      </button>
                    </div>
                    <p className="kn-tools-hint">
                      Only the link you paste is read, through De&apos;System
                      permissions, then sent to the local model.
                    </p>
                  </div>
                  <div className="kn-tools-row kn-tools-row--stack">
                    <label className="kn-tools-label" htmlFor="kn-web-input">
                      <Globe size={14} aria-hidden="true" /> Web page (needs a
                      connection)
                    </label>
                    <div className="kn-tools-inline">
                      <input
                        id="kn-web-input"
                        className="kn-small-input"
                        value={webUrl}
                        onChange={(event) => setWebUrl(event.target.value)}
                        placeholder="https://example.com/article"
                        dir="ltr"
                        inputMode="url"
                      />
                      <button
                        type="button"
                        className="kn-small-btn"
                        disabled={!webUrl.trim()}
                        onClick={() => {
                          onRunTool("web_page", { url: webUrl });
                          setWebUrl("");
                          setToolsOpen(false);
                        }}
                      >
                        Read
                      </button>
                    </div>
                    <p className="kn-tools-hint">
                      One public https:// page is fetched by this app, reduced to
                      text and given only to the local model. No AI service sees
                      it. Only use pages you are allowed to read.
                    </p>
                  </div>
                  <div className="kn-tools-row kn-tools-row--disabled">
                    <span className="kn-tools-label">
                      <AudioLines size={14} aria-hidden="true" /> Audio
                      transcription
                    </span>
                    <span className="kn-tools-unavailable">
                      {unavailableModality("asr")}
                    </span>
                  </div>
                  <div className="kn-tools-row kn-tools-row--disabled">
                    <span className="kn-tools-label">
                      <Wrench size={14} aria-hidden="true" /> Video analysis
                    </span>
                    <span className="kn-tools-unavailable">
                      {unavailableModality("video")}
                    </span>
                  </div>
                  {toolStatus ? (
                    <p className="kn-tools-status" role="status">
                      {toolStatus.status === "running"
                        ? `Running ${toolStatus.name.replaceAll("_", " ")} locally…`
                        : `${toolStatus.name.replaceAll("_", " ")}: ${toolStatus.status}`}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className="kn-composer-right">
            {disabledReason ? (
              <span className="kn-composer-reason" title={disabledReason}>
                {compacting
                  ? "Compacting context…"
                  : preparing
                    ? "Preparing local model…"
                  : streaming
                    ? "Generating locally…"
                    : !modelReady
                      ? modelBlockedReason
                        ? "Model needs attention"
                        : "Model not installed"
                      : imageBlocked
                        ? "Text-only model"
                        : null}
              </span>
            ) : null}
            {streaming ? (
              <button
                type="button"
                className="kn-stop-btn"
                onClick={onStop}
                aria-label="Stop generating"
              >
                <Square size={13} strokeWidth={2.4} aria-hidden="true" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                className="kn-send-btn"
                onClick={submit}
                disabled={!canSend}
                aria-label="Send message"
                title={disabledReason ?? "Send message"}
              >
                {compacting || preparing ? (
                  <Loader2 size={15} className="kn-spin" aria-hidden="true" />
                ) : (
                  <Send size={15} strokeWidth={2.2} aria-hidden="true" />
                )}
                Send
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="kn-composer-footnote">
        <span className="kn-local-dot" aria-hidden="true" />
        Runs locally in this browser
        {modelName ? ` · ${modelName}` : ""} · Enter sends, Shift+Enter adds a
        line
      </p>
    </div>
  );
}
