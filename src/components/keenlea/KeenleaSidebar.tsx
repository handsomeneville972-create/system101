"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import type { KeenleaConversation } from "@/lib/keenlea/db";
import type {
  KeenleaInstalledModel,
  KeenleaModel,
  KeenleaStatusSnapshot,
} from "@/lib/keenlea/types";
import {
  dateGroupKey,
  formatKeenleaTime,
  statusLabel,
  statusTone,
} from "@/lib/keenlea/format";

function groupConversations(list: KeenleaConversation[]) {
  const groups: { label: string; items: KeenleaConversation[] }[] = [];
  for (const conversation of list) {
    const label = dateGroupKey(conversation.updatedAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(conversation);
    else groups.push({ label, items: [conversation] });
  }
  return groups;
}

export function KeenleaSidebar({
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  conversations,
  activeId,
  searchQuery,
  onSearch,
  onNew,
  onSelect,
  onRename,
  onDelete,
  status,
  activeModel,
  activeModelInstalled,
  installed,
  onOpenModels,
  onOpenSettings,
  onOpenMemory,
  onOpenPrivacy,
  memoryEnabled,
  streaming,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  conversations: KeenleaConversation[];
  activeId: string | null;
  searchQuery: string;
  onSearch: (value: string) => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  status: KeenleaStatusSnapshot;
  activeModel: KeenleaModel | null;
  activeModelInstalled: boolean;
  installed: KeenleaInstalledModel[];
  onOpenModels: () => void;
  onOpenSettings: () => void;
  onOpenMemory: () => void;
  onOpenPrivacy: () => void;
  memoryEnabled: boolean;
  streaming: boolean;
}) {
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const editRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingId) {
      requestAnimationFrame(() => editRef.current?.select());
    }
  }, [editingId]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  const grouped = useMemo(() => groupConversations(conversations), [conversations]);

  function beginRename(conversation: KeenleaConversation) {
    setEditingId(conversation.id);
    setEditTitle(conversation.title);
    setMenuId(null);
  }

  function commitRename(id: string) {
    const clean = editTitle.trim();
    if (clean) onRename(id, clean);
    setEditingId(null);
    setEditTitle("");
  }

  const tone = statusTone(status.status);
  const modelLabel = activeModel?.name ?? "No model selected";

  if (collapsed) {
    return (
      <aside className="kn-rail" aria-label="Keenlea conversation rail">
        <button
          type="button"
          className="kn-rail-btn"
          aria-label="Expand conversation sidebar"
          title="Expand sidebar"
          onClick={onToggleCollapsed}
        >
          <PanelLeftOpen size={18} strokeWidth={1.9} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="kn-rail-btn is-primary"
          aria-label="New conversation"
          title="New conversation"
          disabled={streaming}
          onClick={onNew}
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="kn-rail-btn"
          aria-label="Local models"
          title="Models"
          onClick={onOpenModels}
        >
          <SlidersHorizontal size={17} strokeWidth={1.9} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="kn-rail-btn"
          aria-label="Keenlea settings and diagnostics"
          title="Settings & diagnostics"
          onClick={onOpenSettings}
        >
          <Settings size={17} strokeWidth={1.9} aria-hidden="true" />
        </button>
        <span className={`kn-status-dot is-${tone}`} title={statusLabel(status.status)} />
      </aside>
    );
  }

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          className="kn-sidebar-backdrop"
          aria-label="Close conversation history"
          onClick={onCloseMobile}
        />
      ) : null}
      <aside
        className={`kn-sidebar${mobileOpen ? " is-mobile-open" : ""}`}
        aria-label="Keenlea conversations"
      >
        <div className="kn-side-head">
          <div className="kn-brand">
            <span className="kn-brand-mark">
              <Image
                src="/keenlea/keenlea-mark.png"
                alt=""
                width={34}
                height={34}
                className="kn-mark-img"
                priority
              />
            </span>
            <div className="kn-brand-copy">
              <span className="kn-brand-name">KEENLEA</span>
              <span className="kn-brand-sub">Local · on this device</span>
            </div>
          </div>
          <button
            type="button"
            className="kn-icon-btn kn-side-collapse"
            aria-label="Collapse conversation sidebar"
            title="Collapse sidebar"
            onClick={onToggleCollapsed}
          >
            <PanelLeftClose size={17} strokeWidth={1.9} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="kn-icon-btn kn-side-close"
            aria-label="Close conversation history"
            onClick={onCloseMobile}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="kn-side-actions">
          <button
            type="button"
            className="kn-new-btn"
            disabled={streaming}
            onClick={() => {
              onNew();
              onCloseMobile();
            }}
          >
            <Plus size={16} strokeWidth={2.1} aria-hidden="true" />
            New conversation
          </button>
        </div>

        <label className="kn-side-search">
          <Search size={14} strokeWidth={2} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search local conversations"
            aria-label="Search local conversations"
          />
          {searchQuery ? (
            <button
              type="button"
              className="kn-search-clear"
              aria-label="Clear conversation search"
              onClick={() => onSearch("")}
            >
              <X size={12} strokeWidth={2.4} aria-hidden="true" />
            </button>
          ) : null}
        </label>

        <nav
          className="kn-history"
          aria-label="Local conversation history"
        >
          {conversations.length === 0 ? (
            <p className="kn-history-empty">
              No local conversations yet. Start one above; it stays in this
              browser.
            </p>
          ) : grouped.length === 0 ? (
            <p className="kn-history-empty">
              No local conversation matches that search.
            </p>
          ) : (
            grouped.map((group) => (
              <section key={group.label} className="kn-history-group">
                <h3 className="kn-history-label">{group.label}</h3>
                <ul className="kn-history-list">
                  {group.items.map((conversation) => {
                    const active = conversation.id === activeId;
                    const editing = editingId === conversation.id;
                    const confirming = confirmDeleteId === conversation.id;
                    return (
                      <li key={conversation.id} className="kn-history-item">
                        {editing ? (
                          <form
                            className="kn-rename-form"
                            onSubmit={(event) => {
                              event.preventDefault();
                              commitRename(conversation.id);
                            }}
                          >
                            <input
                              ref={editRef}
                              className="kn-rename-input"
                              value={editTitle}
                              onChange={(event) => setEditTitle(event.target.value)}
                              aria-label="Conversation title"
                              maxLength={120}
                              dir="auto"
                            />
                            <button
                              type="submit"
                              className="kn-icon-btn is-small"
                              aria-label="Save title"
                            >
                              <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="kn-icon-btn is-small"
                              aria-label="Cancel rename"
                              onClick={() => setEditingId(null)}
                            >
                              <X size={14} strokeWidth={2.2} aria-hidden="true" />
                            </button>
                          </form>
                        ) : confirming ? (
                          <div className="kn-delete-confirm" role="group" aria-label="Delete conversation confirmation">
                            <p>Delete this conversation from this device?</p>
                            <div className="kn-delete-actions">
                              <button
                                type="button"
                                className="kn-small-btn is-danger"
                                onClick={() => {
                                  onDelete(conversation.id);
                                  setConfirmDeleteId(null);
                                }}
                              >
                                <Trash2 size={12} aria-hidden="true" /> Delete
                              </button>
                              <button
                                type="button"
                                className="kn-small-btn"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Keep
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              className={`kn-history-open${active ? " is-active" : ""}`}
                              aria-current={active ? "page" : undefined}
                              disabled={streaming && !active}
                              onClick={() => {
                                onSelect(conversation.id);
                                onCloseMobile();
                              }}
                            >
                              <span className="kn-history-title" dir="auto">
                                {conversation.title}
                              </span>
                              <span className="kn-history-preview" dir="auto">
                                {conversation.preview || "Empty conversation"}
                              </span>
                              <span className="kn-history-time">
                                {formatKeenleaTime(conversation.updatedAt)}
                              </span>
                            </button>
                            <div className="kn-history-more">
                              <button
                                type="button"
                                className="kn-icon-btn is-small"
                                aria-label={`Actions for ${conversation.title}`}
                                aria-haspopup="menu"
                                aria-expanded={menuId === conversation.id}
                                onClick={() =>
                                  setMenuId((cur) =>
                                    cur === conversation.id
                                      ? null
                                      : conversation.id,
                                  )
                                }
                              >
                                <MoreHorizontal size={15} strokeWidth={2} aria-hidden="true" />
                              </button>
                              {menuId === conversation.id ? (
                                <AnchoredMenu
                                  label="Conversation actions"
                                  className="right-0 top-[calc(100%+4px)] w-40"
                                  innerClassName="kn-menu"
                                  onClose={() => setMenuId(null)}
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    className="kn-menu-item"
                                    onClick={() => beginRename(conversation)}
                                  >
                                    Rename
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    className="kn-menu-item is-danger"
                                    onClick={() => {
                                      setMenuId(null);
                                      setConfirmDeleteId(conversation.id);
                                    }}
                                  >
                                    Delete
                                  </button>
                                </AnchoredMenu>
                              ) : null}
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </nav>

        <div className="kn-side-foot">
          <div className="kn-status-block">
            <span className={`kn-status-dot is-${tone}`} aria-hidden="true" />
            <div className="kn-status-copy">
              <span className="kn-status-title" data-testid="status-label">
                {statusLabel(status.status)}
              </span>
              <span className="kn-status-detail">
                {activeModelInstalled
                  ? modelLabel
                  : installed.length > 0
                    ? `${modelLabel} · not installed`
                    : "No verified model installed"}
              </span>
            </div>
          </div>
          <div className="kn-side-links">
            <button type="button" className="kn-side-link" onClick={onOpenModels}>
              <SlidersHorizontal size={14} aria-hidden="true" /> Models
            </button>
            <button type="button" className="kn-side-link" onClick={onOpenMemory}>
              Memory {memoryEnabled ? "on" : "off"}
            </button>
            <button type="button" className="kn-side-link" onClick={onOpenPrivacy}>
              Privacy
            </button>
            <button type="button" className="kn-side-link" onClick={onOpenSettings}>
              <Settings size={14} aria-hidden="true" /> Diagnostics
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
