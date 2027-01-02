/**
 * DeSystem media processing worker.
 *
 * Independent background process (not Vercel). Claims jobs from the PostgreSQL
 * media queue, processes images (Sharp) or video (FFmpeg), uploads optimized
 * variants to Supabase Storage, and flips media rows to ready/failed.
 *
 * Concurrency: claim → process → complete, one job at a time per worker.
 * Multiple worker instances can run in parallel; SKIP LOCKED in the claim RPC
 * prevents duplicate processing.
 *
 * Required env:
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 *   FFMPEG_PATH, FFPROBE_PATH   (optional; default to ffmpeg/ffprobe on PATH)
 *   WORKER_ID                   (optional; defaults to a random id)
 *   POLL_INTERVAL_MS            (default 3000)
 */

import { claimJob, failJob, type QueuedJob } from "./queue";
import { processImageJob } from "./image";
import { processVideoJob } from "./video";

const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS ?? 3000);
const WORKER_ID = process.env.WORKER_ID ?? `worker-${crypto.randomUUID()}`;

let running = true;

process.on("SIGINT", () => { running = false; });
process.on("SIGTERM", () => { running = false; });

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function processJob(job: QueuedJob): Promise<void> {
  const payload = job.payload as Record<string, unknown>;
  const ownerId = String(payload.owner_id ?? "");
  const mediaId = String(payload.media_id ?? "");
  const kind = String(payload.kind ?? "");
  const mediaType = String(payload.media_type ?? "");
  const bucket = String(payload.bucket ?? "");
  const stagingPath = String(payload.path ?? "");
  const mime = String(payload.mime ?? "");
  const ext = String(payload.ext ?? "");
  const size = Number(payload.size ?? 0);

  const context = {
    workerId: WORKER_ID,
    job,
    ownerId,
    mediaId,
    kind,
    bucket,
    stagingPath,
    mime,
    ext,
    size,
    config: {
      jpegQuality: Number((payload.config as Record<string, unknown> | undefined)?.jpegQuality ?? 84),
      webpQuality: Number((payload.config as Record<string, unknown> | undefined)?.webpQuality ?? 82),
      avifQuality: Number((payload.config as Record<string, unknown> | undefined)?.avifQuality ?? 34),
      maxWidth: Number((payload.config as Record<string, unknown> | undefined)?.maxWidth ?? 1920),
      progressive: Boolean((payload.config as Record<string, unknown> | undefined)?.progressive ?? true),
    },
  };

  if (mediaType === "video") {
    await processVideoJob(context);
  } else {
    await processImageJob(context);
  }
}

async function run(): Promise<void> {
  console.log(`[media-worker] started id=${WORKER_ID} poll=${POLL_INTERVAL_MS}ms`);

  while (running) {
    let job: QueuedJob | null = null;
    try {
      job = await claimJob(WORKER_ID);
    } catch (error) {
      console.error(`[media-worker] claim error: ${(error as Error).message}`);
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    if (!job) {
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    console.log(`[media-worker] job=${job.job_id} media=${job.media_id} type=${job.job_type} attempt=${job.attempts}`);
    try {
      await processJob(job);
      console.log(`[media-worker] job=${job.job_id} completed`);
    } catch (error) {
      const message = (error as Error).message;
      console.error(`[media-worker] job=${job.job_id} error: ${message}`);
      try {
        await failJob({ jobId: job.job_id, error: message, retryInSeconds: 30 });
      } catch (err) {
        console.error(`[media-worker] job=${job.job_id} fail record error: ${(err as Error).message}`);
      }
    }
  }

  console.log(`[media-worker] stopped id=${WORKER_ID}`);
}

run().catch((error) => {
  console.error(`[media-worker] fatal: ${(error as Error).message}`);
  process.exit(1);
});
