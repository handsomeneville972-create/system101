/**
 * Video processing with FFmpeg.
 *
 * Runs in the independent media worker (never in a Vercel request handler or
 * Edge Function). Encodes H.264/AAC progressive MP4 renditions and, for longer
 * videos, HLS adaptive streaming. Never upscales; never generates resolutions
 * above the source.
 *
 * Outputs:
 *   video/{360,480,720,1080}p.mp4   (progressive renditions <= source)
 *   video/master.m3u8               (HLS master, long videos only)
 *   video/{height}p.m3u8 + segments (HLS renditions, long videos only)
 *   thumbnails/poster.webp          (poster image)
 *   thumbnails/{width}x{height}.webp (thumbnail)
 */

import { execFileSync, execFile, type ExecFileOptions } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { downloadBytes, uploadBuffer, removeObjects } from "./storage";
import { finishJob, failJob, type QueuedJob } from "./queue";

const execFileAsync = promisify(execFile);

const FFMPEG = process.env.FFMPEG_PATH ?? "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH ?? "ffprobe";

/** Videos at or below this duration (seconds) get progressive MP4 only. */
const PROGRESSIVE_ONLY_MAX_SECONDS = 60;

/** HLS segment duration in seconds. */
const HLS_SEGMENT_SECONDS = 4;

/** Rendition ladder (height -> bitrate kbps). Never exceeds source. */
const RENDITION_LADDER: Array<{ height: number; bitrateKbps: number; audioKbps: number }> = [
  { height: 360, bitrateKbps: 800, audioKbps: 96 },
  { height: 480, bitrateKbps: 1400, audioKbps: 128 },
  { height: 720, bitrateKbps: 2800, audioKbps: 128 },
  { height: 1080, bitrateKbps: 5000, audioKbps: 160 },
];

const MAX_VIDEO_DIMENSION = 4096;

type VideoInfo = {
  width: number;
  height: number;
  duration: number;
  fps: number;
  codec: string;
  hasAudio: boolean;
};

type ProcessContext = {
  workerId: string;
  job: QueuedJob;
  ownerId: string;
  mediaId: string;
  kind: string;
  bucket: string;
  stagingPath: string;
  mime: string;
  ext: string;
  size: number;
};

export async function processVideoJob(context: ProcessContext): Promise<void> {
  const { job, ownerId, mediaId, bucket, stagingPath, ext } = context;

  let original: Buffer;
  try {
    original = await downloadBytes(bucket, stagingPath);
  } catch (cause) {
    await scheduleRetry(job, `Could not download original: ${(cause as Error).message}`);
    return;
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "media-video-"));
  const originalPath = path.join(workDir, `original.${ext}`);
  fs.writeFileSync(originalPath, original);

  let info: VideoInfo;
  try {
    info = await probe(originalPath);
  } catch (cause) {
    fs.rmSync(workDir, { recursive: true, force: true });
    await failPermanently(job, mediaId, "corrupt_video", "The video file is corrupt or unreadable.");
    return;
  }

  if (info.width > MAX_VIDEO_DIMENSION || info.height > MAX_VIDEO_DIMENSION) {
    fs.rmSync(workDir, { recursive: true, force: true });
    await failPermanently(job, mediaId, "video_too_large", "Video resolution is too high to process.");
    return;
  }

  try {
    const optimizedPaths: Record<string, string> = {};
    const availableResolutions: string[] = [];
    let posterPath: string | null = null;
    let thumbnailPath: string | null = null;

    // Poster from the first frame.
    const poster = await generatePoster(workDir, originalPath, ownerId, mediaId, info);
    if (poster) {
      posterPath = poster.path;
      await uploadBuffer(poster.upload);
    }

    // Thumbnail.
    const thumb = await generateThumbnail(workDir, originalPath, ownerId, mediaId, info);
    if (thumb) {
      thumbnailPath = thumb.path;
      await uploadBuffer(thumb.upload);
    }

    // Progressive renditions (never above source).
    const renditions = RENDITION_LADDER.filter((r) => r.height <= info.height);
    const renditionPaths: Record<string, string> = {};

    for (const rendition of renditions) {
      const outPath = path.join(workDir, `${rendition.height}p.mp4`);
      await encodeMp4(originalPath, outPath, rendition, info);
      const storagePath = `media/${ownerId}/${mediaId}/video/${rendition.height}p.mp4`;
      const data = fs.readFileSync(outPath);
      await uploadBuffer({
        bucket: "media-videos",
        path: storagePath,
        data,
        contentType: "video/mp4",
        cacheControl: "public, max-age=31536000, immutable",
      });
      optimizedPaths[`${rendition.height}p`] = storagePath;
      renditionPaths[`${rendition.height}p`] = storagePath;
      availableResolutions.push(`${rendition.height}p`);
    }

    // HLS for longer videos (adaptive streaming).
    let hlsMasterPath: string | null = null;
    if (info.duration > PROGRESSIVE_ONLY_MAX_SECONDS && renditions.length > 0) {
      const hls = await generateHls(workDir, originalPath, ownerId, mediaId, renditions, info);
      if (hls) {
        hlsMasterPath = hls.masterPath;
        optimizedPaths.hls_master = hls.masterPath;
        for (const [key, val] of Object.entries(hls.playlists)) {
          optimizedPaths[`hls_${key}`] = val;
        }
      }
    }

    // Prefer the best progressive rendition (highest <= source) as default.
    const best = renditions[renditions.length - 1];
    const defaultVideo = best ? renditionPaths[`${best.height}p`] : optimizedPaths.original;

    await finishJob({
      jobId: job.job_id,
      mediaId,
      optimizedPaths,
      availableResolutions,
      processedWidth: info.width,
      processedHeight: info.height,
      durationSeconds: info.duration,
      posterPath,
      thumbnailPath,
      result: {
        renditionCount: renditions.length,
        hls: !!hlsMasterPath,
        masterPath: hlsMasterPath,
        defaultVideo,
        sourceBytes: original.length,
      },
    });
  } catch (cause) {
    const message = (cause as Error).message;
    if (/codec|format|unsupported|corrupt/i.test(message)) {
      await failPermanently(job, mediaId, "processing_failed", message);
    } else {
      await scheduleRetry(job, message);
    }
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

/** Probe a video file with ffprobe. */
async function probe(filePath: string): Promise<VideoInfo> {
  const { stdout } = await execFileAsync(
    FFPROBE,
    [
      "-v", "error",
      "-select_streams", "v:0",
      "-show_entries", "stream=width,height,r_frame_rate,codec_name",
      "-show_entries", "format=duration",
      "-of", "json",
      filePath,
    ],
    { timeout: 60_000 },
  );
  const parsed = JSON.parse(stdout);
  const stream = parsed.streams?.[0] ?? {};
  const format = parsed.format ?? {};

  const width = Number(stream.width) || 0;
  const height = Number(stream.height) || 0;
  const duration = Number(format.duration) || 0;
  const fps = parseFps(stream.r_frame_rate);
  const codec = String(stream.codec_name ?? "unknown");
  const hasAudio = await hasAudioStream(filePath);

  return { width, height, duration, fps, codec, hasAudio };
}

function parseFps(rate: string | number): number {
  if (typeof rate === "number") return rate;
  const parts = String(rate).split("/");
  if (parts.length === 2) {
    const a = Number(parts[0]);
    const b = Number(parts[1]);
    if (b) return a / b;
  }
  return Number(rate) || 0;
}

async function hasAudioStream(filePath: string): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync(
      FFPROBE,
      ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=index", "-of", "csv=p=0", filePath],
      { timeout: 30_000 },
    );
    return stdout.trim().length > 0;
  } catch {
    return false;
  }
}

/** Generate a poster (first frame) as WebP. */
async function generatePoster(
  workDir: string,
  input: string,
  ownerId: string,
  mediaId: string,
  info: VideoInfo,
): Promise<{ path: string; upload: { bucket: string; path: string; data: Buffer; contentType: string } } | null> {
  const out = path.join(workDir, "poster.webp");
  try {
    execFileSync(
      FFMPEG,
      [
        "-y", "-v", "error",
        "-i", input,
        "-frames:v", "1",
        "-q:v", "82",
        "-f", "image2",
        out,
      ],
      { timeout: 60_000 },
    );
  } catch {
    return null;
  }
  const data = fs.readFileSync(out);
  const storagePath = `media/${ownerId}/${mediaId}/thumbnails/poster.webp`;
  return {
    path: storagePath,
    upload: { bucket: "media-thumbnails", path: storagePath, data, contentType: "image/webp" },
  };
}

/** Generate a small thumbnail as WebP. */
async function generateThumbnail(
  workDir: string,
  input: string,
  ownerId: string,
  mediaId: string,
  info: VideoInfo,
): Promise<{ path: string; upload: { bucket: string; path: string; data: Buffer; contentType: string } } | null> {
  const out = path.join(workDir, "thumb.webp");
  try {
    execFileSync(
      FFMPEG,
      [
        "-y", "-v", "error",
        "-i", input,
        "-frames:v", "1",
        "-vf", "scale=320:-2",
        "-q:v", "82",
        "-f", "image2",
        out,
      ],
      { timeout: 60_000 },
    );
  } catch {
    return null;
  }
  const data = fs.readFileSync(out);
  const storagePath = `media/${ownerId}/${mediaId}/thumbnails/320x180.webp`;
  return {
    path: storagePath,
    upload: { bucket: "media-thumbnails", path: storagePath, data, contentType: "image/webp" },
  };
}

/** Encode one progressive H.264/AAC MP4 rendition, never upscaling. */
async function encodeMp4(
  input: string,
  output: string,
  rendition: { height: number; bitrateKbps: number; audioKbps: number },
  info: VideoInfo,
): Promise<void> {
  const scaleFilter = `scale=w='min(${info.width},iw)':h='min(${rendition.height},ih)':force_original_aspect_ratio=decrease,pad=ceil(iw/2)*2:ceil(ih/2)*2`;
  const args = [
    "-y", "-v", "error",
    "-i", input,
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "23",
    "-maxrate", `${rendition.bitrateKbps}k`,
    "-bufsize", `${rendition.bitrateKbps * 2}k`,
    "-vf", scaleFilter,
    "-c:a", "aac",
    "-b:a", `${rendition.audioKbps}k`,
    "-ac", "2",
    "-movflags", "+faststart",
    "-profile:v", "main",
    "-level", "4.0",
    output,
  ];
  execFileSync(FFMPEG, args, { timeout: 300_000 });
}

/** Generate HLS master + variant playlists + segments. */
async function generateHls(
  workDir: string,
  input: string,
  ownerId: string,
  mediaId: string,
  renditionPaths: Record<string, string>,
  info: VideoInfo,
): Promise<{ masterPath: string; playlists: Record<string, string> } | null> {
  // Use ffmpeg's hls muxer to produce per-rendition playlists + segments, then
  // write a master playlist referencing them.
  const variantNames = Object.keys(renditionPaths).sort();
  const playlists: Record<string, string> = {};

  try {
    for (const name of variantNames) {
      const rendition = RENDITION_LADDER.find((r) => `${r.height}p` === name);
      if (!rendition) continue;
      const playlistPath = path.join(workDir, `${name}.m3u8`);
      const segmentPattern = path.join(workDir, `${name}-%05d.ts`);
      const args = [
        "-y", "-v", "error",
        "-i", input,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "23",
        "-maxrate", `${rendition.bitrateKbps}k`,
        "-bufsize", `${rendition.bitrateKbps * 2}k`,
        "-vf", `scale=w='min(${info.width},iw)':h='min(${rendition.height},ih)':force_original_aspect_ratio=decrease,pad=ceil(iw/2)*2:ceil(ih/2)*2`,
        "-c:a", "aac",
        "-b:a", `${rendition.audioKbps}k`,
        "-ac", "2",
        "-f", "hls",
        "-hls_time", String(HLS_SEGMENT_SECONDS),
        "-hls_playlist_type", "vod",
        "-hls_segment_filename", segmentPattern,
        playlistPath,
      ];
      execFileSync(FFMPEG, args, { timeout: 300_000 });

      // Upload playlist + segments.
      const playlistStorage = `media/${ownerId}/${mediaId}/video/${name}.m3u8`;
      const playlistData = fs.readFileSync(playlistPath);
      await uploadBuffer({
        bucket: "media-hls",
        path: playlistStorage,
        data: playlistData,
        contentType: "application/vnd.apple.mpegurl",
        cacheControl: "public, max-age=60, must-revalidate",
      });
      playlists[name] = playlistStorage;

      // Upload segments.
      const segFiles = fs.readdirSync(workDir).filter((f) => f.startsWith(`${name}-`) && f.endsWith(".ts"));
      for (const seg of segFiles) {
        const segData = fs.readFileSync(path.join(workDir, seg));
        await uploadBuffer({
          bucket: "media-hls",
          path: `media/${ownerId}/${mediaId}/video/${name}/${seg}`,
          data: segData,
          contentType: "video/mp2t",
          cacheControl: "public, max-age=31536000, immutable",
        });
      }
    }
  } catch {
    return null;
  }

  // Build master playlist.
  const masterLines: string[] = ["#EXTM3U", "#EXT-X-VERSION:3"];
  for (const name of variantNames) {
    const rendition = RENDITION_LADDER.find((r) => `${r.height}p` === name);
    if (!rendition) continue;
    masterLines.push(
      `#EXT-X-STREAM-INF:BANDWIDTH=${rendition.bitrateKbps * 1000},RESOLUTION=${info.width}x${rendition.height},CODECS="avc1.42001E,mp4a.40.2"`,
      `${name}.m3u8`,
    );
  }
  const masterStorage = `media/${ownerId}/${mediaId}/video/master.m3u8`;
  await uploadBuffer({
    bucket: "media-hls",
    path: masterStorage,
    data: Buffer.from(masterLines.join("\n") + "\n"),
    contentType: "application/vnd.apple.mpegurl",
    cacheControl: "public, max-age=60, must-revalidate",
  });

  return { masterPath: masterStorage, playlists };
}

async function failPermanently(
  job: QueuedJob,
  mediaId: string,
  code: string,
  message: string,
): Promise<void> {
  await failJob({ jobId: job.job_id, error: `${code}: ${message}`, retryInSeconds: 0 });
}

async function scheduleRetry(job: QueuedJob, message: string): Promise<void> {
  await failJob({ jobId: job.job_id, error: message, retryInSeconds: 30 });
}
