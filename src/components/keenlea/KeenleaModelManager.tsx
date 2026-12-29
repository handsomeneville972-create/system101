"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { KeenleaPanel } from "./KeenleaPanel";
import type { KeenleaController } from "@/lib/keenlea/useKeenlea";
import type {
  KeenleaModel,
  KeenleaResourceCompatibility,
} from "@/lib/keenlea/types";
import { formatKeenleaBytes, statusLabel, statusTone } from "@/lib/keenlea/format";

export function KeenleaModelManager({
  controller,
  onClose,
}: {
  controller: KeenleaController;
  onClose: () => void;
}) {
  const [consentId, setConsentId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [compatibility, setCompatibility] = useState<
    Record<string, KeenleaResourceCompatibility>
  >({});

  const {
    models,
    installed,
    storageUsage,
    status,
    activeModelId,
    activeModel,
    wifiOnly,
    setWifiOnly,
    manifestError,
    refreshManifest,
    checkCompatibility,
    installModel,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    removeModel,
    setActiveModel,
    loadModel,
    conversations,
  } = controller;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Record<string, KeenleaResourceCompatibility> = {};
      for (const model of models) {
        next[model.id] = await checkCompatibility(model);
      }
      if (!cancelled) setCompatibility(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [models, checkCompatibility, wifiOnly]);

  const installedMap = useMemo(
    () => new Map(installed.map((entry) => [entry.modelId, entry])),
    [installed],
  );
  const diskMap = useMemo(
    () =>
      new Map(
        (storageUsage?.modelFiles ?? []).map((entry) => [entry.modelId, entry]),
      ),
    [storageUsage],
  );
  const selectedModelId = activeModelId ?? activeModel?.id ?? null;

  function dependencyCount(modelId: string): number {
    return conversations.filter((conversation) => conversation.modelId === modelId)
      .length;
  }

  function modelStatusLine(model: KeenleaModel, isInstalled: boolean) {
    if (status.modelId === model.id) {
      if (status.status === "MODEL_DOWNLOADING") {
        return `Downloading — ${(status.progress ?? 0).toFixed(1)}%`;
      }
      if (status.status === "PAUSED") return "Paused";
      if (status.status === "MODEL_LOADING") return "Loading into local memory";
      if (status.status === "READY") return "Loaded and ready";
      if (status.status === "PROCESSING") return "Generating locally";
      if (status.status === "ERROR" || status.status === "INSUFFICIENT_RESOURCES") {
        return status.error?.whatHappened ?? "Error";
      }
    }
    return isInstalled ? "Installed and verified" : "Not installed";
  }

  function renderCard(model: KeenleaModel) {
    const isInstalled = installedMap.has(model.id);
    const isSelected = selectedModelId === model.id && isInstalled;
    const downloadInfo = diskMap.get(model.id);
    const compat = compatibility[model.id];
    const consent = consentId === model.id;
    const matchesStatus = status.modelId === model.id;
    const downloading = matchesStatus && status.status === "MODEL_DOWNLOADING";
    const paused = matchesStatus && status.status === "PAUSED";
    const loading = matchesStatus && status.status === "MODEL_LOADING";
    const processing = matchesStatus && status.status === "PROCESSING";
    const failed =
      matchesStatus &&
      (status.status === "ERROR" ||
        status.status === "INSUFFICIENT_RESOURCES");
    const busyDownload = status.status === "MODEL_DOWNLOADING" || status.status === "PAUSED";
    const dependencies = dependencyCount(model.id);

    return (
      <article
        key={model.id}
        className={`kn-model-card${isSelected ? " is-selected" : ""}`}
        data-model-id={model.id}
      >
        <div className="kn-model-head">
          <div className="kn-model-title-wrap">
            <h3 className="kn-model-title">{model.name}</h3>
            <p className="kn-model-publisher">
              {model.publisher} · {model.parameters} · {model.architecture}
            </p>
          </div>
          <span className={`kn-model-badge${isSelected ? " is-active" : ""}`}>
            {isSelected ? "Active" : isInstalled ? "Installed" : "Available"}
          </span>
        </div>

        <p className="kn-model-desc">{model.description}</p>

        <dl className="kn-model-facts">
          <div>
            <dt>Quantisation</dt>
            <dd>{model.quantisation}</dd>
          </div>
          <div>
            <dt>Download</dt>
            <dd>{formatKeenleaBytes(model.downloadBytes)}</dd>
          </div>
          <div>
            <dt>Memory estimate</dt>
            <dd>{formatKeenleaBytes(model.memoryEstimateBytes)}</dd>
          </div>
          <div>
            <dt>Context</dt>
            <dd>
              {model.contextWindow.toLocaleString()} max ·{" "}
              {model.recommendedContextWindow.toLocaleString()} active window
            </dd>
          </div>
          <div>
            <dt>Modalities</dt>
            <dd>{model.modalities.join(", ")}</dd>
          </div>
          <div>
            <dt>Languages</dt>
            <dd>{model.languages.join(", ")}</dd>
          </div>
          <div>
            <dt>Runtime</dt>
            <dd>
              {model.runtime.device.toUpperCase()} · {model.runtime.dtype}
            </dd>
          </div>
          <div>
            <dt>Licence</dt>
            <dd>
              <a
                href={model.licenceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {model.licence} <ExternalLink size={11} aria-hidden="true" />
              </a>
            </dd>
          </div>
        </dl>

        <details className="kn-model-details">
          <summary>Verified metadata, source and integrity</summary>
          <div className="kn-model-detail-body">
            <p>{model.memoryEstimateNote}</p>
            <p>
              Source:{" "}
              <a
                href={model.source}
                target="_blank"
                rel="noopener noreferrer"
              >
                {model.source} <ExternalLink size={11} aria-hidden="true" />
              </a>
            </p>
            <p>
              Pinned revision: <code>{model.revision}</code>
            </p>
            <ul className="kn-model-files">
              {model.files.map((file) => (
                <li key={file.path}>
                  <span>
                    <code>{file.path}</code> · {formatKeenleaBytes(file.bytes)}
                  </span>
                  <code className="kn-hash">{file.sha256}</code>
                </li>
              ))}
            </ul>
          </div>
        </details>

        {compat && (compat.warnings.length > 0 || compat.blockers.length > 0) ? (
          <div className="kn-compat">
            {compat.blockers.map((blocker) => (
              <p key={blocker} className="kn-compat-blocker">
                <XCircle size={14} aria-hidden="true" /> {blocker}
              </p>
            ))}
            {compat.warnings.map((warning) => (
              <p key={warning} className="kn-compat-warning">
                <AlertTriangle size={14} aria-hidden="true" /> {warning}
              </p>
            ))}
          </div>
        ) : null}

        {matchesStatus &&
        (status.status === "ERROR" ||
          status.status === "INSUFFICIENT_RESOURCES" ||
          status.status === "DISCONNECTED") &&
        status.error ? (
          <div className="kn-model-error" role="alert">
            <p>{status.error.whatHappened}</p>
            <p className="kn-model-error-next">{status.error.nextStep}</p>
            {status.error.technical ? (
              <details>
                <summary>Technical details</summary>
                <code>{status.error.technical}</code>
              </details>
            ) : null}
          </div>
        ) : null}

        {downloading || paused ? (
          <div className="kn-progress-block" aria-live="polite">
            <div className="kn-progress-head">
              <span>
                {paused ? "Paused" : "Downloading"} ·{" "}
                {(status.progress ?? 0).toFixed(1)}%
              </span>
              <span>
                {formatKeenleaBytes(status.loadedBytes ?? 0)} /{" "}
                {formatKeenleaBytes(status.totalBytes ?? model.downloadBytes)}
              </span>
            </div>
            <div
              className="kn-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(status.progress ?? 0)}
              aria-label="Model download progress"
            >
              <span style={{ width: `${Math.min(100, status.progress ?? 0)}%` }} />
            </div>
            <div className="kn-progress-actions">
              {downloading ? (
                <button
                  type="button"
                  className="kn-btn"
                  onClick={pauseDownload}
                >
                  <Pause size={14} aria-hidden="true" /> Pause
                </button>
              ) : (
                <button
                  type="button"
                  className="kn-btn is-primary"
                  onClick={() => void resumeDownload()}
                >
                  <Play size={14} aria-hidden="true" /> Resume
                </button>
              )}
              <button
                type="button"
                className="kn-btn is-danger"
                onClick={() => void cancelDownload()}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        {loading || processing ? (
          <p className="kn-model-status-line" role="status">
            <Loader2 size={14} className="kn-spin" aria-hidden="true" />
            {statusLabel(status.status)} · {status.detail}
          </p>
        ) : (
          <p className="kn-model-status-line">
            <span
              className={`kn-status-dot is-${statusTone(
                matchesStatus && isInstalled
                  ? status.status
                  : isInstalled
                    ? "INSTALLED"
                    : "NOT_INSTALLED",
              )}`}
              aria-hidden="true"
            />
            {modelStatusLine(model, isInstalled)}
            {isInstalled && downloadInfo
              ? ` · ${formatKeenleaBytes(downloadInfo.bytes)} on disk (${downloadInfo.files} files)`
              : ""}
          </p>
        )}

        {consent ? (
          <div className="kn-consent" role="group" aria-label="Confirm model download">
            <h4>Download and install locally?</h4>
            <p>
              Keenlea will download {formatKeenleaBytes(model.downloadBytes)} from
              the approved Hugging Face source pinned to{" "}
              <code>{model.revision.slice(0, 12)}</code>. Each file is
              SHA-256 verified before use. Prompts are never sent during
              download or inference.
            </p>
            <p>
              Estimated memory budget:{" "}
              <strong>{formatKeenleaBytes(model.memoryEstimateBytes)}</strong>
              {compat?.deviceMemoryGb !== null && compat
                ? ` · browser reports ${compat.deviceMemoryGb} GB device memory`
                : " · device memory not reported by this browser"}
              .
            </p>
            {compat && compat.blockers.length > 0 ? (
              <p className="kn-compat-blocker">
                <XCircle size={14} aria-hidden="true" /> Resolve the blocker
                above before downloading.
              </p>
            ) : null}
            {compat && compat.warnings.length > 0 ? (
              <div className="kn-compat">
                {compat.warnings.map((warning) => (
                  <p key={warning} className="kn-compat-warning">
                    <AlertTriangle size={14} aria-hidden="true" /> {warning}
                  </p>
                ))}
              </div>
            ) : null}
            <label className="kn-consent-check">
              <input
                type="checkbox"
                checked={wifiOnly}
                onChange={(event) => void setWifiOnly(event.target.checked)}
              />
              <span>
                Wi-Fi-only downloads
                {compat?.connectionType
                  ? ` · browser reports "${compat.connectionType}"`
                  : " · browser does not report connection type"}
              </span>
            </label>
            <div className="kn-progress-actions">
              <button
                type="button"
                className="kn-btn is-primary"
                disabled={Boolean(compat && !compat.ok) || busyDownload}
                title={
                  compat && !compat.ok
                    ? compat.blockers[0]
                    : "Approve download and install after verification"
                }
                onClick={() => {
                  setConsentId(null);
                  void installModel(model.id);
                }}
              >
                <Download size={14} aria-hidden="true" />
                Download and install
              </button>
              <button
                type="button"
                className="kn-btn"
                onClick={() => setConsentId(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        {removeId === model.id ? (
          <div className="kn-consent is-danger" role="group" aria-label="Confirm model removal">
            <h4>Remove {model.name} from this device?</h4>
            <p>
              This deletes {formatKeenleaBytes(model.downloadBytes)} of verified
              model files from this browser. Local conversations are kept
              {dependencies > 0
                ? `, but ${dependencies} conversation${dependencies === 1 ? "" : "s"} reference this model and will need another installed model or reinstall.`
                : "."}
            </p>
            <div className="kn-progress-actions">
              <button
                type="button"
                className="kn-btn is-danger"
                onClick={() => {
                  setRemoveId(null);
                  void removeModel(model.id);
                }}
              >
                <Trash2 size={14} aria-hidden="true" /> Remove model
              </button>
              <button
                type="button"
                className="kn-btn"
                onClick={() => setRemoveId(null)}
              >
                Keep model
              </button>
            </div>
          </div>
        ) : null}

        {!consent ? (
          <div className="kn-model-actions">
            {!isInstalled && !busyDownload && !loading ? (
              <button
                type="button"
                className="kn-btn is-primary"
                disabled={status.status === "MODEL_LOADING" || Boolean(compat && !compat.ok)}
                title={
                  compat && !compat.ok
                    ? compat.blockers[0]
                    : "Review download details and approve"
                }
                onClick={() => setConsentId(model.id)}
              >
                <Download size={14} aria-hidden="true" /> Install
              </button>
            ) : null}
            {isInstalled ? (
              <>
                {!isSelected ? (
                  <button
                    type="button"
                    className="kn-btn is-primary"
                    disabled={processing || loading}
                    onClick={() => void setActiveModel(model.id)}
                  >
                    <CheckCircle2 size={14} aria-hidden="true" /> Use model
                  </button>
                ) : null}
                {isSelected && status.status !== "READY" && !loading && !processing ? (
                  <button
                    type="button"
                    className="kn-btn"
                    onClick={() => void loadModel(model.id)}
                  >
                    <Loader2 size={14} aria-hidden="true" /> Load into memory
                  </button>
                ) : null}
                {isSelected && status.status === "READY" ? (
                  <span className="kn-model-ready">
                    <CheckCircle2 size={14} aria-hidden="true" /> Local model ready
                  </span>
                ) : null}
                <button
                  type="button"
                  className="kn-btn"
                  disabled={processing || loading || busyDownload}
                  onClick={() => setRemoveId(model.id)}
                >
                  <Trash2 size={14} aria-hidden="true" /> Remove
                </button>
              </>
            ) : null}
            {failed && !busyDownload ? (
              <button
                type="button"
                className="kn-btn"
                onClick={() => void installModel(model.id)}
              >
                <RefreshCw size={14} aria-hidden="true" /> Retry
              </button>
            ) : null}
          </div>
        ) : null}
      </article>
    );
  }

  return (
    <KeenleaPanel
      title="Local models"
      subtitle="Model downloads require your approval. Files are verified before loading; no prompt data is shared."
      onClose={onClose}
      size="wide"
    >
      <div className="kn-models-top">
        <div className="kn-models-summary">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>
            {installed.length} installed ·{" "}
            {formatKeenleaBytes(storageUsage?.totalModelBytes ?? 0)} used by
            models · {statusLabel(status.status)}
          </span>
        </div>
        <label className="kn-consent-check kn-inline-toggle">
          <input
            type="checkbox"
            checked={wifiOnly}
            onChange={(event) => void setWifiOnly(event.target.checked)}
          />
          <span>Wi-Fi-only downloads</span>
        </label>
      </div>

      {manifestError ? (
        <div className="kn-error-panel" role="alert">
          <p>{manifestError}</p>
          <button type="button" className="kn-btn" onClick={() => void refreshManifest()}>
            <RefreshCw size={14} aria-hidden="true" /> Retry manifest
          </button>
        </div>
      ) : null}

      {!manifestError && models.length === 0 ? (
        <div className="kn-empty-panel">
          <HardDrive size={22} aria-hidden="true" />
          <p>
            No approved local models are listed in the runtime manifest. Nothing
            is offered for download until its source, licence and integrity are
            verified.
          </p>
        </div>
      ) : null}

      <div className="kn-model-list">
        {models.map(renderCard)}
      </div>
    </KeenleaPanel>
  );
}
