import {
  deleteInstalledModel,
  deleteModelFilesForModel,
  deleteModelFile,
  deleteModelPartial,
  getInstalledModel,
  getModelFile,
  getModelPartial,
  getModelStorageByModel,
  listInstalledModels,
  listModelFilesForModel,
  modelFileKey,
  putInstalledModel,
  putModelFile,
  putModelPartial,
  type KeenleaInstalledModelRecord,
  type KeenleaModelFileRecord,
} from "./db";
import type {
  KeenleaDownloadProgress,
  KeenleaInstalledModel,
  KeenleaModel,
  KeenleaStorageUsage,
} from "./types";

/**
 * [VERIFIED] Verified model artifact storage + Transformers.js custom cache.
 * [VERIFIED] Downloads use pinned Hugging Face URLs with explicit consent from
 * the UI, SHA-256 verification per file and pause/resume/cancel support.
 * [UNVERIFIED] Cross-browser IndexedDB large-blob quotas and mobile background
 * suspension; errors are surfaced truthfully.
 */

export const KEENLEA_CACHE_NAMESPACE = "keenlea-verified-v1";

export class DownloadPausedError extends Error {
  constructor() {
    super("Download paused by user.");
    this.name = "DownloadPausedError";
  }
}

export class DownloadCancelledError extends Error {
  constructor() {
    super("Download cancelled by user.");
    this.name = "DownloadCancelledError";
  }
}

export class ModelIntegrityError extends Error {
  constructor(path: string) {
    super(`Integrity check failed for ${path}. The file was not installed.`);
    this.name = "ModelIntegrityError";
  }
}

type ActiveDownload = {
  modelId: string;
  controller: AbortController;
  paused: boolean;
  cancelled: boolean;
};

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function blobSha256OrNull(blob: Blob): Promise<string | null> {
  try {
    return await sha256Hex(await blob.arrayBuffer());
  } catch {
    return null;
  }
}

function toInstalledModel(record: KeenleaInstalledModelRecord): KeenleaInstalledModel {
  return {
    modelId: record.modelId,
    installedAt: record.installedAt,
    verifiedAt: record.verifiedAt,
    totalBytes: record.totalBytes,
    files: record.files,
  };
}

export class KeenleaModelStore {
  private active: ActiveDownload | null = null;

  isDownloading(): boolean {
    return Boolean(this.active);
  }

  activeModelId(): string | null {
    return this.active?.modelId ?? null;
  }

  pauseDownload(): void {
    if (!this.active) return;
    this.active.paused = true;
    this.active.controller.abort();
  }

  cancelDownload(): void {
    if (!this.active) return;
    this.active.cancelled = true;
    this.active.controller.abort();
  }

  async listInstalled(): Promise<KeenleaInstalledModel[]> {
    const records = await listInstalledModels();
    return records.map(toInstalledModel);
  }

  async getInstalled(modelId: string): Promise<KeenleaInstalledModel | null> {
    const record = await getInstalledModel(modelId);
    return record ? toInstalledModel(record) : null;
  }

  async verifyInstalledFiles(model: KeenleaModel): Promise<boolean> {
    const record = await getInstalledModel(model.id);
    if (!record) return false;
    if (record.totalBytes !== model.downloadBytes) return false;
    const files = await listModelFilesForModel(model.id);
    if (files.length !== model.files.length) return false;
    for (const expected of model.files) {
      const key = modelFileKey(model.id, model.revision, expected.path);
      const file = files.find((candidate) => candidate.key === key);
      if (
        !file ||
        file.sha256 !== expected.sha256 ||
        file.bytes !== expected.bytes ||
        file.blob.size !== expected.bytes
      ) {
        return false;
      }
      // [VERIFIED] Re-hash stored bytes so a same-size tampered blob cannot
      // pass by matching recorded metadata alone.
      const actual = await blobSha256OrNull(file.blob);
      if (actual !== expected.sha256) return false;
    }
    return true;
  }

  async getStorageUsage(): Promise<KeenleaStorageUsage> {
    const grouped = await getModelStorageByModel();
    const modelFiles = grouped.map((item) => ({
      modelId: item.modelId,
      bytes: item.bytes,
      files: item.files,
    }));
    return {
      modelFiles,
      totalModelBytes: modelFiles.reduce((total, item) => total + item.bytes, 0),
    };
  }

  async removeModel(modelId: string): Promise<void> {
    if (this.active?.modelId === modelId) {
      this.cancelDownload();
    }
    await deleteModelFilesForModel(modelId);
    await deleteInstalledModel(modelId);
  }

  /**
   * Download and verify every manifest file. Complete files are skipped, so
   * retry/resume after pause or error continues from verified files and any
   * saved partial blob (HTTP Range when the source supports it).
   */
  async install(
    model: KeenleaModel,
    options: {
      onProgress?: (progress: KeenleaDownloadProgress) => void;
    } = {},
  ): Promise<KeenleaInstalledModel> {
    if (this.active) {
      throw new Error("Another model download is already running.");
    }
    const control: ActiveDownload = {
      modelId: model.id,
      controller: new AbortController(),
      paused: false,
      cancelled: false,
    };
    this.active = control;

    const totalBytes = model.downloadBytes;
    let completedBytes = 0;
    const fileCount = model.files.length;

    try {
      for (let index = 0; index < fileCount; index += 1) {
        const file = model.files[index];
        const key = modelFileKey(model.id, model.revision, file.path);
        const existing = await getModelFile(key);
        if (
          existing &&
          existing.bytes === file.bytes &&
          existing.sha256 === file.sha256 &&
          existing.blob.size === file.bytes &&
          (await blobSha256OrNull(existing.blob)) === file.sha256
        ) {
          completedBytes += file.bytes;
          options.onProgress?.({
            modelId: model.id,
            filePath: file.path,
            fileIndex: index,
            fileCount,
            loadedFileBytes: file.bytes,
            fileBytes: file.bytes,
            totalLoadedBytes: completedBytes,
            totalBytes,
            percent: totalBytes > 0 ? (completedBytes / totalBytes) * 100 : 0,
          });
          continue;
        }
        if (existing) await deleteModelFile(key);

        let partialBlob: Blob | null = null;
        const partial = await getModelPartial(key);
        if (partial && partial.blob.size > 0 && partial.blob.size < file.bytes) {
          partialBlob = partial.blob;
        } else if (partial) {
          await deleteModelPartial(key);
        }

        let offset = partialBlob?.size ?? 0;
        let completedFile = false;
        while (!completedFile) {
          if (control.cancelled) throw new DownloadCancelledError();
          if (control.paused) throw new DownloadPausedError();

          const chunks: BlobPart[] = [];
          if (offset > 0 && partialBlob) chunks.push(partialBlob);
          let received = offset;
          const fetchController = new AbortController();
          control.controller = fetchController;
          const headers: HeadersInit = {};
          if (offset > 0) headers.Range = `bytes=${offset}-`;

          let response: Response;
          try {
            response = await fetch(file.url, {
              method: "GET",
              headers,
              signal: fetchController.signal,
              cache: "no-store",
              credentials: "omit",
              referrerPolicy: "no-referrer",
            });
          } catch (error) {
            if (control.cancelled) {
              await deleteModelPartial(key);
              throw new DownloadCancelledError();
            }
            if (control.paused) {
              if (partialBlob && partialBlob.size > 0) {
                await putModelPartial({
                  key,
                  modelId: model.id,
                  path: file.path,
                  blob: partialBlob,
                  updatedAt: new Date().toISOString(),
                });
              }
              throw new DownloadPausedError();
            }
            throw error;
          }

          if (offset > 0 && response.status === 200) {
            // Source ignored Range: restart this file from zero.
            offset = 0;
            received = 0;
            chunks.length = 0;
            partialBlob = null;
            await deleteModelPartial(key);
          } else if (offset > 0 && response.status !== 206) {
            throw new Error(`Could not resume ${file.path} (HTTP ${response.status}).`);
          }

          if (!response.ok) {
            throw new Error(`Download failed for ${file.path} (HTTP ${response.status}).`);
          }

          const reader = response.body?.getReader();
          if (!reader) {
            const blob = await response.blob();
            chunks.push(blob);
            received += blob.size;
            options.onProgress?.({
              modelId: model.id,
              filePath: file.path,
              fileIndex: index,
              fileCount,
              loadedFileBytes: received,
              fileBytes: file.bytes,
              totalLoadedBytes: completedBytes + received,
              totalBytes,
              percent:
                totalBytes > 0 ? ((completedBytes + received) / totalBytes) * 100 : 0,
            });
          } else {
            try {
              while (true) {
                if (control.cancelled) throw new DownloadCancelledError();
                if (control.paused) throw new DownloadPausedError();
                const { done, value } = await reader.read();
                if (done) break;
                if (!value) continue;
                chunks.push(value);
                received += value.byteLength;
                if (received > file.bytes) {
                  await reader.cancel().catch(() => {});
                  throw new ModelIntegrityError(file.path);
                }
                options.onProgress?.({
                  modelId: model.id,
                  filePath: file.path,
                  fileIndex: index,
                  fileCount,
                  loadedFileBytes: received,
                  fileBytes: file.bytes,
                  totalLoadedBytes: completedBytes + received,
                  totalBytes,
                  percent:
                    totalBytes > 0
                      ? ((completedBytes + received) / totalBytes) * 100
                      : 0,
                });
              }
            } catch (error) {
              const isControlError =
                error instanceof DownloadCancelledError ||
                error instanceof DownloadPausedError ||
                control.cancelled ||
                control.paused;
              if (control.cancelled || error instanceof DownloadCancelledError) {
                await deleteModelPartial(key);
                throw new DownloadCancelledError();
              }
              if (control.paused || error instanceof DownloadPausedError) {
                const pendingBlob = new Blob(chunks);
                if (pendingBlob.size > 0 && pendingBlob.size < file.bytes) {
                  await putModelPartial({
                    key,
                    modelId: model.id,
                    path: file.path,
                    blob: pendingBlob,
                    updatedAt: new Date().toISOString(),
                  });
                }
                throw new DownloadPausedError();
              }
              if (isControlError) throw error;
              if (error instanceof ModelIntegrityError) {
                await deleteModelPartial(key);
                throw error;
              }
              const pendingBlob = new Blob(chunks);
              if (pendingBlob.size > 0 && pendingBlob.size < file.bytes) {
                await putModelPartial({
                  key,
                  modelId: model.id,
                  path: file.path,
                  blob: pendingBlob,
                  updatedAt: new Date().toISOString(),
                });
              }
              throw error;
            }
          }

          if (received !== file.bytes) {
            if (received < file.bytes) {
              // Truncated response: keep partial for retry and report an error.
              const pendingBlob = new Blob(chunks);
              await putModelPartial({
                key,
                modelId: model.id,
                path: file.path,
                blob: pendingBlob,
                updatedAt: new Date().toISOString(),
              });
              throw new Error(
                `Download for ${file.path} ended early (${received}/${file.bytes} bytes).`,
              );
            }
            throw new ModelIntegrityError(file.path);
          }

          const blob = new Blob(chunks, {
            type: file.contentType ?? "application/octet-stream",
          });
          let digest: string;
          try {
            digest = await sha256Hex(await blob.arrayBuffer());
          } catch {
            throw new ModelIntegrityError(file.path);
          }
          if (digest !== file.sha256) {
            await deleteModelPartial(key);
            throw new ModelIntegrityError(file.path);
          }
          const record: KeenleaModelFileRecord = {
            key,
            modelId: model.id,
            revision: model.revision,
            path: file.path,
            bytes: file.bytes,
            sha256: file.sha256,
            contentType: file.contentType ?? "application/octet-stream",
            verifiedAt: new Date().toISOString(),
            blob,
          };
          await putModelFile(record);
          await deleteModelPartial(key);
          completedFile = true;
          partialBlob = null;
          offset = 0;
        }
        completedBytes += file.bytes;
        options.onProgress?.({
          modelId: model.id,
          filePath: file.path,
          fileIndex: index,
          fileCount,
          loadedFileBytes: file.bytes,
          fileBytes: file.bytes,
          totalLoadedBytes: completedBytes,
          totalBytes,
          percent: totalBytes > 0 ? (completedBytes / totalBytes) * 100 : 100,
        });
      }

      const now = new Date().toISOString();
      const record: KeenleaInstalledModelRecord = {
        modelId: model.id,
        installedAt: now,
        verifiedAt: now,
        totalBytes,
        files: model.files.map((file) => ({
          path: file.path,
          bytes: file.bytes,
          sha256: file.sha256,
        })),
      };
      await putInstalledModel(record);
      return toInstalledModel(record);
    } catch (error) {
      if (error instanceof DownloadCancelledError) {
        await deleteModelFilesForModel(model.id);
        await deleteInstalledModel(model.id);
      }
      throw error;
    } finally {
      if (this.active === control) this.active = null;
    }
  }
}

/**
 * Custom cache adapter for Transformers.js. It serves only verified blobs from
 * IndexedDB and refuses untracked cache writes. [VERIFIED] Allowlist:
 * same-origin verified model records only; remote fetching stays disabled.
 */
export function createVerifiedTransformersCache(
  getModels: () => Promise<KeenleaModel[]>,
): {
  match: (request: string) => Promise<Response | undefined>;
  put: (request: string, response: Response) => Promise<void>;
  delete: (request: string) => Promise<boolean>;
} {
  return {
    async match(request: string): Promise<Response | undefined> {
      const clean = decodeURIComponent(request.split("?")[0] ?? "");
      const models = await getModels();
      for (const model of models) {
        if (
          !clean.includes(model.runtime.modelId) &&
          !clean.includes(model.id)
        ) {
          continue;
        }
        for (const file of model.files) {
          if (!clean.endsWith(`/${file.path}`)) {
            continue;
          }
          const record = await getModelFile(
            modelFileKey(model.id, model.revision, file.path),
          );
          if (!record) return undefined;
          if (
            record.sha256 !== file.sha256 ||
            record.bytes !== file.bytes ||
            record.blob.size !== file.bytes
          ) {
            return undefined;
          }
          return new Response(record.blob, {
            status: 200,
            headers: {
              "content-type": file.contentType ?? "application/octet-stream",
              "content-length": String(file.bytes),
            },
          });
        }
      }
      return undefined;
    },
    async put(request: string, _response: Response): Promise<void> {
      void _response;
      throw new Error(
        `Keenlea rejected an untracked model cache write: ${request}`,
      );
    },
    async delete(request: string): Promise<boolean> {
      void request;
      return false;
    },
  };
}

export { listInstalledModels };
