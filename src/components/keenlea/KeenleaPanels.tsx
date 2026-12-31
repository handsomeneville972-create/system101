"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { KeenleaPanel } from "./KeenleaPanel";
import type { KeenleaController } from "@/lib/keenlea/useKeenlea";
import { formatKeenleaBytes, statusLabel } from "@/lib/keenlea/format";

export function KeenleaMemoryPanel({
  controller,
  onClose,
}: {
  controller: KeenleaController;
  onClose: () => void;
}) {
  const {
    memories,
    memoryEnabled,
    toggleMemoryEnabled,
    addMemory,
    editMemory,
    removeMemory,
  } = controller;
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  async function submitNew() {
    if (!draft.trim()) return;
    await addMemory(draft);
    setDraft("");
    controller.showToast("Memory fact saved locally");
  }

  return (
    <KeenleaPanel
      title="Long-term memory"
      subtitle="Opt-in facts stored only in this browser. Keenlea never extracts or syncs memory automatically."
      onClose={onClose}
    >
      <div className="kn-memory-toggle">
        <div>
          <strong>Use memory in local context</strong>
          <p>
            {memoryEnabled
              ? "Enabled: saved facts are added to your local system prompt for this browser."
              : "Disabled: saved facts stay visible here but are not sent to the local model."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={memoryEnabled}
          className={`kn-switch${memoryEnabled ? " is-on" : ""}`}
          onClick={() => void toggleMemoryEnabled()}
        >
          <span />
        </button>
      </div>

      <div className="kn-memory-add">
        <label htmlFor="kn-memory-new" className="kn-field-label">
          Add a fact or preference
        </label>
        <div className="kn-inline-form">
          <input
            id="kn-memory-new"
            className="kn-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="e.g. Prefer concise answers with code examples."
            maxLength={1000}
            dir="auto"
          />
          <button
            type="button"
            className="kn-btn is-primary"
            disabled={!draft.trim()}
            onClick={() => void submitNew()}
          >
            Add
          </button>
        </div>
      </div>

      {memories.length === 0 ? (
        <div className="kn-empty-panel">
          <Brain size={22} aria-hidden="true" />
          <p>No memory facts yet. Add only what you want Keenlea to remember.</p>
        </div>
      ) : (
        <ul className="kn-memory-list">
          {memories.map((memory) => (
            <li key={memory.id} className="kn-memory-item">
              {editingId === memory.id ? (
                <>
                  <input
                    className="kn-input"
                    value={editText}
                    onChange={(event) => setEditText(event.target.value)}
                    aria-label="Edit memory fact"
                    maxLength={1000}
                    dir="auto"
                  />
                  <div className="kn-memory-actions">
                    <button
                      type="button"
                      className="kn-btn is-primary"
                      onClick={() => {
                        void editMemory(memory.id, editText);
                        setEditingId(null);
                      }}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="kn-btn"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p dir="auto">{memory.text}</p>
                  <div className="kn-memory-actions">
                    <button
                      type="button"
                      className="kn-btn"
                      onClick={() => {
                        setEditingId(memory.id);
                        setEditText(memory.text);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="kn-btn is-danger"
                      onClick={() => void removeMemory(memory.id)}
                    >
                      <Trash2 size={13} aria-hidden="true" /> Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </KeenleaPanel>
  );
}

export function KeenleaPrivacyPanel({
  controller,
  onClose,
}: {
  controller: KeenleaController;
  onClose: () => void;
}) {
  const {
    exportData,
    importData,
    clearAllData,
    storageUsage,
    installed,
    status,
  } = controller;
  const [storageEstimate, setStorageEstimate] = useState<{
    usage: number;
    quota: number;
  } | null>(null);
  const [importText, setImportText] = useState<string | null>(null);
  const [importName, setImportName] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importChecked, setImportChecked] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.storage?.estimate) return;
    void navigator.storage
      .estimate()
      .then((estimate) =>
        setStorageEstimate({
          usage: estimate.usage ?? 0,
          quota: estimate.quota ?? 0,
        }),
      )
      .catch(() => {});
  }, []);

  async function onFile(file: File) {
    setImportError(null);
    if (file.size > 5 * 1024 * 1024) {
      setImportError("Import files must be 5 MB or smaller.");
      return;
    }
    try {
      const text = await file.text();
      JSON.parse(text);
      setImportText(text);
      setImportName(file.name);
      setImportChecked(false);
    } catch {
      setImportError("That file is not valid JSON.");
      setImportText(null);
    }
  }

  async function runImport() {
    if (!importText || !importChecked) return;
    setBusy(true);
    setImportError(null);
    try {
      await importData(importText);
      setImportText(null);
      setImportName("");
      setImportChecked(false);
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : "Could not import that file.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeenleaPanel
      title="Privacy and local data"
      subtitle="Keenlea data stays inside this browser profile unless you explicitly export it."
      onClose={onClose}
    >
      <section className="kn-panel-section">
        <h3>
          <Database size={16} aria-hidden="true" /> Where your data lives
        </h3>
        <p>
          Conversations, messages, memory facts, settings and verified model
          files are stored in this browser&apos;s origin-local IndexedDB under{" "}
          <code>keenlea-local</code>. Nothing is synchronised to your
          De&apos;System account and no prompts, transcripts or memory are sent
          to De&apos;System servers or external AI services.
        </p>
        <ul className="kn-list">
          <li>
            [VERIFIED] Storage is browser-origin storage, not encrypted at rest
            by Keenlea. Anyone with access to this browser profile or developer
            tools may read it.
          </li>
          <li>
            [VERIFIED] Clearing site data, using a different browser/profile or
            reinstalling can remove local data. Local data does not survive
            browser storage eviction.
          </li>
          <li>
            [VERIFIED] Model files are shared by this browser origin across
            Keenlea conversations; deleting a model removes its files but keeps
            conversation transcripts.
          </li>
          <li>
            [VERIFIED] Attachments stay in memory while composing and are not
            uploaded. Export files include conversations, messages, memory and
            safe settings, not model weights or attachment binaries.
          </li>
        </ul>
        <div className="kn-storage-row">
          <span>
            Keenlea model files:{" "}
            <strong>
              {formatKeenleaBytes(storageUsage?.totalModelBytes ?? 0)}
            </strong>{" "}
            across {installed.length} installed model
            {installed.length === 1 ? "" : "s"}
          </span>
          {storageEstimate ? (
            <span>
              Browser origin usage: {formatKeenleaBytes(storageEstimate.usage)}{" "}
              of {formatKeenleaBytes(storageEstimate.quota)}
            </span>
          ) : (
            <span>Browser storage estimate is unavailable here.</span>
          )}
        </div>
      </section>

      <section className="kn-panel-section">
        <h3>
          <Download size={16} aria-hidden="true" /> Export
        </h3>
        <p className="kn-warning-text">
          <AlertTriangle size={14} aria-hidden="true" /> Export creates a plain
          text JSON file of your local conversations and memory. Keep it
          private. Attachments and model files are not included.
        </p>
        <button
          type="button"
          className="kn-btn"
          onClick={() => void exportData()}
        >
          <Download size={14} aria-hidden="true" /> Export local data
        </button>
      </section>

      <section className="kn-panel-section">
        <h3>
          <Upload size={16} aria-hidden="true" /> Import
        </h3>
        <p className="kn-warning-text">
          <AlertTriangle size={14} aria-hidden="true" /> Import validates a
          Keenlea version 1 export and replaces local conversations, memory and
          privacy-safe settings in this browser. Model files stay installed.
        </p>
        <input
          type="file"
          accept="application/json,.json"
          className="kn-file-input"
          aria-label="Choose Keenlea export JSON"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onFile(file);
            event.target.value = "";
          }}
        />
        {importError ? (
          <p className="kn-form-error" role="alert">
            {importError}
          </p>
        ) : null}
        {importText ? (
          <div className="kn-import-confirm">
            <p>
              Ready to import <strong>{importName}</strong>.
            </p>
            <label className="kn-consent-check">
              <input
                type="checkbox"
                checked={importChecked}
                onChange={(event) => setImportChecked(event.target.checked)}
              />
              <span>I understand this replaces local Keenlea conversations and memory.</span>
            </label>
            <div className="kn-progress-actions">
              <button
                type="button"
                className="kn-btn is-primary"
                disabled={!importChecked || busy}
                onClick={() => void runImport()}
              >
                {busy ? "Importing…" : "Import and replace local data"}
              </button>
              <button
                type="button"
                className="kn-btn"
                onClick={() => {
                  setImportText(null);
                  setImportName("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="kn-panel-section is-danger">
        <h3>
          <Trash2 size={16} aria-hidden="true" /> Delete everything local
        </h3>
        <p>
          Deletes local Keenlea conversations, memory, settings and all installed
          model files from this browser. Your De&apos;System account, social
          posts, messages and messages in other apps are untouched.
        </p>
        {confirmClear ? (
          <div className="kn-consent is-danger">
            <p>Delete all local Keenlea data and model files?</p>
            <div className="kn-progress-actions">
              <button
                type="button"
                className="kn-btn is-danger"
                disabled={status.status === "PROCESSING" || busy}
                onClick={async () => {
                  setBusy(true);
                  await clearAllData();
                  setConfirmClear(false);
                  setBusy(false);
                }}
              >
                Delete all local data
              </button>
              <button
                type="button"
                className="kn-btn"
                onClick={() => setConfirmClear(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="kn-btn is-danger"
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 size={14} aria-hidden="true" /> Delete local Keenlea data
          </button>
        )}
      </section>
    </KeenleaPanel>
  );
}

const KEENLEA_MODALITY_LABELS: Record<string, string> = {
  text: "Text",
  vision: "Vision",
  asr: "ASR",
  tts: "TTS",
  video: "Video",
  embeddings: "Embeddings",
};

export function KeenleaDiagnosticsPanel({
  controller,
  onClose,
}: {
  controller: KeenleaController;
  onClose: () => void;
}) {
  const {
    status,
    capabilities,
    health,
    runHealthCheck,
    wifiOnly,
    setWifiOnly,
    activeModel,
    installed,
    provider,
  } = controller;
  const [busy, setBusy] = useState(false);

  const deviceMemory =
    typeof navigator !== "undefined" &&
    typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === "number"
      ? `${(navigator as Navigator & { deviceMemory?: number }).deviceMemory} GB`
      : "not reported by this browser";
  const cores =
    typeof navigator !== "undefined" && navigator.hardwareConcurrency
      ? String(navigator.hardwareConcurrency)
      : "not reported";

  return (
    <KeenleaPanel
      title="Settings and diagnostics"
      subtitle="Real runtime state only; Keenlea does not invent hardware readings."
      onClose={onClose}
    >
      <section className="kn-panel-section">
        <h3>
          <ShieldCheck size={16} aria-hidden="true" /> Local runtime
        </h3>
        <dl className="kn-diag-list">
          <div>
            <dt>Status</dt>
            <dd>
              <strong>{statusLabel(status.status)}</strong> · {status.detail}
            </dd>
          </div>
          <div>
            <dt>Runtime</dt>
            <dd>{status.runtime}</dd>
          </div>
          <div>
            <dt>Active model</dt>
            <dd>
              {activeModel?.name ?? "None"} ·{" "}
              {activeModel
                ? installed.some((entry) => entry.modelId === activeModel.id)
                  ? "installed"
                  : "not installed"
                : "no model selected"}
            </dd>
          </div>
          <div>
            <dt>Capability tier</dt>
            <dd>
              {capabilities
                ? `${capabilities.tierLabel} — ${capabilities.tierReason}`
                : "Checking…"}
            </dd>
          </div>
          <div>
            <dt>Device memory</dt>
            <dd>{deviceMemory}</dd>
          </div>
          <div>
            <dt>Logical cores</dt>
            <dd>{cores}</dd>
          </div>
        </dl>
        <label className="kn-consent-check">
          <input
            type="checkbox"
            checked={wifiOnly}
            onChange={(event) => void setWifiOnly(event.target.checked)}
          />
          <span>
            Prefer Wi-Fi-only model downloads (enforced only when the browser
            reports connection type)
          </span>
        </label>
      </section>

      <section className="kn-panel-section">
        <h3>
          <HardDrive size={16} aria-hidden="true" /> Capability availability
        </h3>
        <ul className="kn-cap-list">
          {capabilities
            ? (
                Object.entries(capabilities.modalities) as [
                  string,
                  KeenleaController["capabilities"] extends infer C
                    ? C extends { modalities: Record<string, infer M> }
                      ? M
                      : never
                    : never,
                ][]
              ).map(([key, capability]) => (
                <li key={key}>
                  {capability.available ? (
                    <CheckCircle2 size={15} className="is-ok" aria-hidden="true" />
                  ) : (
                    <XCircle size={15} className="is-off" aria-hidden="true" />
                  )}
                  <div>
                    <strong>{KEENLEA_MODALITY_LABELS[key] ?? key}</strong>
                    <p>
                      {capability.available
                        ? capability.reason
                        : capability.reason}
                    </p>
                    {!capability.available && capability.setupPath ? (
                      <p className="kn-setup-path">{capability.setupPath}</p>
                    ) : null}
                  </div>
                </li>
              ))
            : null}
        </ul>
      </section>

      <section className="kn-panel-section">
        <h3>
          <RefreshCw size={16} aria-hidden="true" /> Health check
        </h3>
        <p>
          Runs real checks against this browser and installed runtime assets.
          No inference request leaves the device.
        </p>
        <button
          type="button"
          className="kn-btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await runHealthCheck();
            setBusy(false);
          }}
        >
          <Play size={14} aria-hidden="true" />
          {busy ? "Checking…" : "Run health check"}
        </button>
        {health ? (
          <ul className="kn-health-list">
            {health.map((check) => (
              <li key={check.id}>
                {check.ok ? (
                  <CheckCircle2 size={15} className="is-ok" aria-hidden="true" />
                ) : (
                  <AlertTriangle size={15} className="is-warn" aria-hidden="true" />
                )}
                <div>
                  <strong>{check.label}</strong>
                  <p>{check.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="kn-panel-section">
        <h3>Optional local providers</h3>
        <div className="kn-provider-card">
          <div>
            <strong>{provider.name}</strong>
            <p>
              [VERIFIED] Active browser-local provider. No external inference
              provider is configured, and no plan-based AI lock is used.
            </p>
          </div>
        </div>
        <div className="kn-provider-card is-unavailable">
          <div>
            <strong>Strata · Local inference</strong>
            <p>
              [BLOCKED] Strata is not detected through an authenticated desktop
              bridge. Keenlea never calls Strata directly from the browser, never
              enables wildcard CORS, and never runs downloaded installers
              automatically.
            </p>
            <p className="kn-setup-path">
              Setup path: install and verify Strata separately on a supported
              desktop, start its user-managed authenticated bridge, then connect
              from the desktop app.
            </p>
          </div>
        </div>
        <div className="kn-provider-card is-unavailable">
          <div>
            <strong>WhisperFlow · local ASR</strong>
            <p>
              [BLOCKED] Not installed or verified on this device. No audio is
              uploaded or sent to a remote speech service.
            </p>
          </div>
        </div>
        <div className="kn-provider-card is-unavailable">
          <div>
            <strong>Local TTS and media</strong>
            <p>
              [BLOCKED] No verified local TTS voice engine or FFmpeg/media
              pipeline is installed. Unavailable controls are disabled with
              reasons.
            </p>
          </div>
        </div>
      </section>

      <section className="kn-panel-section">
        <h3>Language and direction</h3>
        <p>
          Formatting uses browser locale data for dates, numbers and storage
          sizes. Keenlea layout uses logical CSS properties for right-to-left
          directions. [NOT IMPLEMENTED] Full translated UI strings and
          low-resource language accuracy testing are not provided in this
          build; model language support is per model.
        </p>
      </section>
    </KeenleaPanel>
  );
}
