"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Calculator,
  Check,
  Clock3,
  Copy,
  Link2,
  MoreHorizontal,
  RefreshCw,
  Share2,
  Sparkles,
  Volume2,
  Wrench,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import type { KeenleaMessage as KeenleaMessageRecord } from "@/lib/keenlea/db";
import { formatKeenleaTime } from "@/lib/keenlea/format";
import { KeenleaMarkdown } from "./KeenleaMarkdown";

function ToolIcon({ name }: { name: string }) {
  if (name === "calculator") return <Calculator size={15} strokeWidth={2} aria-hidden="true" />;
  if (name === "local_time") return <Clock3 size={15} strokeWidth={2} aria-hidden="true" />;
  if (name === "social_context") return <Link2 size={15} strokeWidth={2} aria-hidden="true" />;
  return <Wrench size={15} strokeWidth={2} aria-hidden="true" />;
}

export function KeenleaMessage({
  message,
  viewer,
  streaming,
  isLastAssistant,
  canRegenerate,
  canTts,
  onCopy,
  onShare,
  onRegenerate,
}: {
  message: KeenleaMessageRecord;
  viewer: { name: string; avatarUrl: string | null };
  streaming: boolean;
  isLastAssistant: boolean;
  canRegenerate: boolean;
  canTts: boolean;
  onCopy: (text: string) => void;
  onShare: (text: string) => void;
  onRegenerate: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  if (message.role === "tool" && message.tool) {
    return (
      <div className="kn-tool-card" data-status={message.tool.status}>
        <div className="kn-tool-head">
          <span className="kn-tool-icon" aria-hidden="true">
            <ToolIcon name={message.tool.name} />
          </span>
          <span className="kn-tool-name">{message.tool.name.replaceAll("_", " ")}</span>
          <span className="kn-tool-state">{message.tool.status}</span>
          {typeof message.tool.durationMs === "number" ? (
            <span className="kn-tool-duration">{message.tool.durationMs} ms</span>
          ) : null}
        </div>
        {message.tool.output ? (
          <p className="kn-tool-output">{message.tool.output}</p>
        ) : null}
        {message.tool.error ? (
          <p className="kn-tool-error" role="alert">
            {message.tool.error}
          </p>
        ) : null}
        {message.tool.input ? (
          <details className="kn-tool-details">
            <summary>Tool input</summary>
            <code>{message.tool.input}</code>
          </details>
        ) : null}
      </div>
    );
  }

  if (message.role === "user") {
    return (
      <div className="kn-msg kn-msg--user">
        <div className="kn-msg-body">
          <div className="kn-bubble kn-bubble--user">
            <p className="kn-user-text" dir="auto">
              {message.content}
            </p>
            {message.attachments && message.attachments.length > 0 ? (
              <div className="kn-attachment-chips">
                {message.attachments.map((attachment) => (
                  <span key={attachment.id} className="kn-attachment-chip">
                    {attachment.name}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          <div className="kn-msg-meta kn-msg-meta--user">
            <time dateTime={message.createdAt} suppressHydrationWarning>
              {formatKeenleaTime(message.createdAt)}
            </time>
            <button
              type="button"
              className="kn-msg-action"
              aria-label="Copy your message"
              title="Copy message"
              onClick={() => onCopy(message.content)}
            >
              <Copy size={13} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="kn-msg-action"
              aria-label="Share your message"
              title="Share message"
              onClick={() => onShare(message.content)}
            >
              <Share2 size={13} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
        <Avatar
          name={viewer.name}
          src={viewer.avatarUrl}
          alt=""
          size={30}
          className="kn-msg-avatar"
        />
      </div>
    );
  }

  const isStreaming = streaming && message.status === "streaming";
  const canAct = message.content.trim().length > 0 && !isStreaming;

  return (
    <div className="kn-msg kn-msg--assistant" data-status={message.status}>
      <span className="kn-identity-mark" aria-hidden="true">
        <Sparkles size={16} strokeWidth={1.9} />
      </span>
      <div className="kn-msg-body">
        <div className="kn-assistant-head">
          <span className="kn-assistant-name">Keenlea</span>
          <span className="kn-assistant-model">
            {message.modelId ?? "local model"}
          </span>
          <time dateTime={message.createdAt} suppressHydrationWarning>
            {formatKeenleaTime(message.createdAt)}
          </time>
        </div>

        {message.content ? (
          <div className="kn-assistant-content">
            <KeenleaMarkdown
              text={message.content}
              citations={message.citations ?? []}
            />
            {isStreaming ? (
              <span className="kn-stream-cursor" aria-hidden="true" />
            ) : null}
          </div>
        ) : isStreaming ? (
          <p className="kn-streaming-placeholder" role="status">
            <span className="kn-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Generating locally on this device...
          </p>
        ) : null}

        {message.status === "cancelled" ? (
          <p className="kn-msg-status">
            <Check size={13} aria-hidden="true" /> Stopped. Completed text was kept locally.
          </p>
        ) : null}
        {message.status === "error" ? (
          <div className="kn-msg-error" role="status">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>
              Generation stopped{message.content ? "; partial output is shown above." : "."}
            </span>
          </div>
        ) : null}

        {message.citations && message.citations.length > 0 ? (
          <ol className="kn-citations">
            {message.citations.map((citation, index) => (
              <li key={`${citation.url}-${index}`} id={`kn-citation-${index + 1}`}>
                <a href={citation.url} target="_blank" rel="noopener noreferrer">
                  {citation.title}
                </a>
              </li>
            ))}
          </ol>
        ) : null}

        {canAct ? (
          <div className="kn-msg-actions">
            <button
              type="button"
              className="kn-msg-action"
              aria-label="Copy response"
              title="Copy"
              onClick={() => onCopy(message.content)}
            >
              <Copy size={14} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="kn-msg-action"
              aria-label="Share response"
              title="Share"
              onClick={() => onShare(message.content)}
            >
              <Share2 size={14} strokeWidth={2} aria-hidden="true" />
            </button>
            {isLastAssistant && canRegenerate ? (
              <button
                type="button"
                className="kn-msg-action"
                aria-label="Regenerate response"
                title="Regenerate"
                onClick={onRegenerate}
              >
                <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : null}
            <div className="kn-msg-more">
              <button
                type="button"
                className="kn-msg-action"
                aria-label="More response actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((value) => !value)}
              >
                <MoreHorizontal size={14} strokeWidth={2} aria-hidden="true" />
              </button>
              {menuOpen ? (
                <AnchoredMenu
                  label="Response actions"
                  className="right-0 top-[calc(100%+4px)] w-52"
                  innerClassName="kn-menu"
                  onClose={() => setMenuOpen(false)}
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="kn-menu-item"
                    disabled={!canTts}
                    title={
                      canTts
                        ? "Read aloud locally"
                        : "No verified local text-to-speech voice is installed on this device."
                    }
                    onClick={() => setMenuOpen(false)}
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    Read aloud
                    {!canTts ? <span className="kn-menu-note">Not installed</span> : null}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="kn-menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onCopy(message.content);
                    }}
                  >
                    <Copy size={14} aria-hidden="true" />
                    Copy text
                  </button>
                </AnchoredMenu>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
