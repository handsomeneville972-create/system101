import type {
  KeenleaCapabilities,
  KeenleaChatRequest,
  KeenleaChatResult,
  KeenleaError,
  KeenleaHealthCheck,
  KeenleaModel,
  KeenleaProvider,
  KeenleaStatusSnapshot,
} from "./types";

/**
 * [BLOCKED] Strata was not installed or verifiable on the implementation host.
 * [VERIFIED] Per policy, this adapter never calls a Strata endpoint from the
 * browser. The only allowed transport is a separate desktop bridge that binds to
 * loopback, validates Host/Origin, uses a per-session bearer token and does not
 * enable wildcard CORS. No bridge implementation is bundled in this repo.
 */
export interface StrataBridgeTransport {
  health(): Promise<{
    connected: boolean;
    runtime?: string;
    models?: string[];
    detail?: string;
  }>;
  listModels(): Promise<KeenleaModel[]>;
  loadModel(modelId: string): Promise<void>;
  unloadModel(): Promise<void>;
  chatStream(
    request: KeenleaChatRequest,
  ): Promise<KeenleaChatResult>;
  cancel(requestId: string): void;
}

export class StrataBridgeProvider implements KeenleaProvider {
  readonly id = "strata" as const;
  readonly name = "Strata · Local inference";
  private transport: StrataBridgeTransport | null;
  private status: KeenleaStatusSnapshot;
  private listeners = new Set<(status: KeenleaStatusSnapshot) => void>();

  constructor(transport: StrataBridgeTransport | null = null) {
    this.transport = transport;
    this.status = {
      status: "DISCONNECTED",
      modelId: null,
      modelName: null,
      detail:
        "Strata is not installed or no authenticated desktop bridge is connected. Keenlea does not call Strata directly from the browser.",
      error: this.disconnectedError(),
      runtime: "Strata · Local inference (unavailable)",
      updatedAt: Date.now(),
    };
  }

  private disconnectedError(): KeenleaError {
    return {
      code: "STRATA_DISCONNECTED",
      message:
        "Strata is not detected through an authenticated desktop bridge.",
      whatHappened:
        "No verified Strata installation or desktop bridge is connected on this device.",
      dataPreserved: true,
      processingActive: false,
      nextStep:
        "Install and verify Strata separately on a supported desktop, start its user-managed bridge and connect from the desktop app. Keenlea never runs downloaded installers automatically and never calls an unverified local endpoint from the browser.",
    };
  }

  private emit(next: Partial<KeenleaStatusSnapshot>): void {
    this.status = {
      ...this.status,
      ...next,
      updatedAt: Date.now(),
    };
    for (const listener of this.listeners) listener({ ...this.status });
  }

  subscribe(listener: (status: KeenleaStatusSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getStatus(): KeenleaStatusSnapshot {
    return { ...this.status };
  }

  async getCapabilities(): Promise<KeenleaCapabilities> {
    const unavailable = {
      available: false,
      status: "blocked" as const,
      reason:
        "Strata requires a verified desktop installation and authenticated local bridge, which is not connected.",
      setupPath:
        "Verify Strata on a supported desktop and connect through its desktop bridge. The browser never calls Strata directly.",
    };
    return {
      tier: 0,
      tierLabel: "Strata unavailable (Tier 0)",
      tierReason: "No verified Strata bridge is connected.",
      runtime: "Strata · Local inference (unavailable)",
      streaming: false,
      installable: false,
      modalities: {
        text: unavailable,
        vision: unavailable,
        asr: unavailable,
        tts: unavailable,
        video: unavailable,
        embeddings: unavailable,
      },
    };
  }

  async listModels(): Promise<KeenleaModel[]> {
    if (!this.transport) return [];
    try {
      return await this.transport.listModels();
    } catch {
      return [];
    }
  }

  async loadModel(modelId: string): Promise<void> {
    if (!this.transport) {
      this.emit({
        status: "DISCONNECTED",
        detail: "Strata bridge is not connected.",
        error: this.disconnectedError(),
      });
      return;
    }
    this.emit({
      status: "MODEL_LOADING",
      modelId,
      detail: "Waiting for the authenticated Strata bridge to load the model...",
      error: null,
    });
    try {
      await this.transport.loadModel(modelId);
      this.emit({
        status: "READY",
        modelId,
        detail: "Strata · Local inference",
        error: null,
      });
    } catch (error) {
      this.emit({
        status: "ERROR",
        detail: "The Strata bridge could not load this model.",
        error: {
          code: "STRATA_LOAD_FAILED",
          message: "Strata model load failed through the desktop bridge.",
          whatHappened:
            error instanceof Error
              ? error.message
              : "The bridge rejected the model load.",
          dataPreserved: true,
          processingActive: false,
          nextStep:
            "Check the Strata desktop app and bridge status, then retry. No prompt data was sent by Keenlea.",
        },
      });
    }
  }

  async unloadModel(): Promise<void> {
    if (this.transport) {
      try {
        await this.transport.unloadModel();
      } catch {
        /* bridge unload is best-effort */
      }
    }
    this.emit({
      status: "DISCONNECTED",
      detail: "Strata bridge is not connected.",
      error: this.disconnectedError(),
    });
  }

  async chatStream(request: KeenleaChatRequest): Promise<KeenleaChatResult> {
    if (!this.transport) throw new Error("Strata bridge is not connected.");
    this.emit({
      status: "PROCESSING",
      detail: "Generating through the local Strata bridge...",
      error: null,
    });
    try {
      return await this.transport.chatStream(request);
    } finally {
      if (this.status.status === "PROCESSING") {
        this.emit({
          status: "READY",
          detail: "Strata · Local inference",
        });
      }
    }
  }

  cancel(requestId: string): void {
    this.transport?.cancel(requestId);
  }

  async healthCheck(): Promise<KeenleaHealthCheck[]> {
    if (!this.transport) {
      return [
        {
          id: "strata-bridge",
          label: "Strata desktop bridge",
          ok: false,
          detail:
            "Not connected. Strata is not detected; no browser-direct endpoint or auto-installer is used.",
        },
      ];
    }
    try {
      const health = await this.transport.health();
      return [
        {
          id: "strata-bridge",
          label: "Strata desktop bridge",
          ok: health.connected,
          detail:
            health.detail ??
            (health.connected
              ? `Authenticated bridge reports ${health.runtime ?? "local runtime"} with ${health.models?.length ?? 0} model(s).`
              : "The bridge is not connected."),
        },
      ];
    } catch (error) {
      return [
        {
          id: "strata-bridge",
          label: "Strata desktop bridge",
          ok: false,
          detail: `Health check failed: ${error instanceof Error ? error.message : String(error)}`,
        },
      ];
    }
  }
}
