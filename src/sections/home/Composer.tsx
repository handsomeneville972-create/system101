"use client";

import { useRef, useState } from "react";
import { CalendarClock, Image as ImageIcon, Link2, Loader2, Send, Video, X } from "lucide-react";
import {
  MediaUploader,
  type MediaUploaderHandle,
} from "@/components/media/MediaUploader";
import { Avatar } from "@/components/ui/avatar";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  discardVideoAsset,
  finalizeVideoUpload,
  prepareVideoUpload,
} from "@/lib/actions/videos";
import type { HomeProfileDetail } from "./homeData";

type UploadedVideo = {
  assetId: string;
  path: string;
  name: string;
  durationSeconds: number;
};

export function Composer({
  onPost,
  onSchedule,
  canSchedule = false,
  maxLength = 1200,
  showToast,
  onOpenProfile,
  userId,
  viewerAvatar,
  viewerName,
  viewerHandle,
}: {
  onPost: (
    text: string,
    tags: string,
    mediaPaths?: string[],
    mediaIds?: string[],
    videoAssetId?: string | null,
  ) => Promise<boolean | void> | boolean | void;
  onSchedule?: (
    text: string,
    tags: string,
    mediaPaths: string[],
    mediaIds: string[],
    videoAssetId: string | null,
    scheduledForIso: string,
  ) => Promise<boolean | void> | boolean | void;
  canSchedule?: boolean;
  maxLength?: number;
  showToast: (message: string) => void;
  onOpenProfile?: (detail: HomeProfileDetail) => void;
  /** Signed-in member id used for post-media uploads. */
  userId?: string;
  viewerAvatar?: string | null;
  viewerName?: string;
  viewerHandle?: string;
}) {
  const [text, setText] = useState("");
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [mediaIds, setMediaIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [video, setVideo] = useState<UploadedVideo | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const uploaderRef = useRef<MediaUploaderHandle>(null);
  const showPhotoTray = mediaPaths.length > 0 || mediaIds.length > 0 || uploading;

  const openPhotoPicker = () => {
    if (!userId) {
      showToast("Sign in to upload photos");
      return;
    }
    if (mediaPaths.length + mediaIds.length >= 4 && !uploading) {
      showToast("You can add up to 4 images.");
      return;
    }
    uploaderRef.current?.openPicker();
  };

  const pickVideo = () => {
    if (!userId) {
      showToast("Sign in to upload videos");
      return;
    }
    if (videoBusy || uploading) {
      showToast("Wait for the current upload to finish");
      return;
    }
    videoInputRef.current?.click();
  };

  const uploadVideo = async (file: File) => {
    if (!userId || videoBusy) return;
    setVideoBusy(true);
    try {
      const prepared = await prepareVideoUpload({
        fileName: file.name,
        fileSize: file.size,
      });
      if (!prepared.ok) {
        showToast(prepared.error);
        return;
      }
      const sb = supabaseBrowser();
      const { error: uploadError } = await sb.storage
        .from("videos")
        .uploadToSignedUrl(prepared.path, prepared.token, file, {
          contentType: "video/mp4",
        });
      if (uploadError) {
        await discardVideoAsset(prepared.assetId).catch(() => {});
        showToast("Could not upload that video. Try again.");
        return;
      }
      const finalized = await finalizeVideoUpload(prepared.assetId);
      if (!finalized.ok) {
        showToast(finalized.error);
        return;
      }
      if (video) await discardVideoAsset(video.assetId).catch(() => {});
      setVideo({
        assetId: finalized.asset.id,
        path: finalized.asset.path,
        name: file.name,
        durationSeconds: finalized.asset.durationSeconds,
      });
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Could not upload that video.");
    } finally {
      setVideoBusy(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  };

  const removeVideo = async () => {
    if (!video || videoBusy) return;
    const existing = video;
    setVideo(null);
    await discardVideoAsset(existing.assetId).catch(() => {});
  };

  const submit = async () => {
    if (submitting) return;
    if (uploading || videoBusy) {
      showToast("Wait for the upload to finish");
      return;
    }
    const value = text.trim();
    if (value.length > maxLength) {
      showToast(`Posts are limited to ${maxLength.toLocaleString()} characters.`);
      return;
    }
    if (!value && mediaPaths.length === 0 && mediaIds.length === 0 && !video) {
      showToast("Write a post first");
      return;
    }
    const tags = (value.match(/#\w+/g) ?? []).join(" ");
    setSubmitting(true);
    let ok = true;
    try {
      const result =
        scheduleOpen && scheduleAt && onSchedule
          ? await onSchedule(
              value,
              tags,
              mediaPaths,
              mediaIds,
              video?.assetId ?? null,
              new Date(scheduleAt).toISOString()
            )
          : await onPost(value, tags, mediaPaths, mediaIds, video?.assetId ?? null);
      if (result === false) ok = false;
    } catch {
      ok = false;
    }
    setSubmitting(false);
    if (!ok) return;
    setText("");
    setMediaPaths([]);
    setMediaIds([]);
    setVideo(null);
    setUploading(false);
    setScheduleAt("");
    setScheduleOpen(false);
    setUploaderKey((value) => value + 1);
    if (inputRef.current) inputRef.current.style.height = "";
  };

  return (
    <section className="card relative p-4" aria-label="Composer">
      <div className="flex items-start gap-3">
        <span className="mt-1.5 shrink-0">
          <button
            type="button"
            aria-label="View your profile"
            onClick={() =>
              onOpenProfile?.({ name: viewerName ?? "Member", handle: viewerHandle })
            }
            className="inline-flex rounded-full"
          >
            <Avatar
              src={viewerAvatar}
              name={viewerName ?? "Member"}
              alt={viewerName ?? "Your profile"}
              size={44}
            />
          </button>
        </span>
        <textarea
          ref={inputRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            const element = event.currentTarget;
            element.style.height = "auto";
            element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
          }}
          rows={1}
          placeholder="Share with the network"
          aria-label="Share with the network"
          className="composer-input no-scrollbar min-w-0 flex-1 resize-none overflow-y-auto text-[16px] leading-6 text-zinc-100"
        />
      </div>

      {text.match(/https?:\/\/|www\./) ? (
        <div className="mt-2 sm:ml-[56px] flex items-start gap-2 text-xs text-zinc-400">
          <Link2 size={12} className="mt-0.5 shrink-0" aria-hidden />
          <span className="leading-relaxed">
            <LinkifiedText text={text} linkClassName="text-[#3b82f6] underline decoration-[#3b82f6]/40 text-underline-offset-1 hover:text-[#60a5fa]" />
          </span>
        </div>
      ) : null}

      <div className={showPhotoTray ? "mt-2 sm:ml-[56px]" : "hidden"}>
        <MediaUploader
          key={uploaderKey}
          ref={uploaderRef}
          userId={userId ?? ""}
          onChange={setMediaIds}
          mode="mediaIds"
          onBusyChange={setUploading}
          variant="strip"
          max={4}
          label="Add image"
          disabled={submitting}
        />
      </div>

      {video ? (
        <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 sm:ml-[56px]">
          <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-zinc-200">
            <Video size={15} aria-hidden />
            <span className="truncate">{video.name}</span>
            <span className="shrink-0 text-zinc-500">
              {Math.max(1, Math.round(video.durationSeconds / 60))} min
            </span>
          </span>
          <button
            type="button"
            aria-label="Remove video"
            onClick={() => void removeVideo()}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X size={15} aria-hidden />
          </button>
        </div>
      ) : null}

      {scheduleOpen && canSchedule ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[12.5px] text-zinc-300 sm:ml-[56px]">
          <CalendarClock size={15} aria-hidden />
          <label htmlFor="ds-schedule-at">Publish at</label>
          <input
            id="ds-schedule-at"
            type="datetime-local"
            value={scheduleAt}
            onChange={(event) => setScheduleAt(event.target.value)}
            className="rounded-lg border border-white/15 bg-black px-2 py-1 text-[12.5px] text-white"
          />
          <button
            type="button"
            onClick={() => setScheduleOpen(false)}
            className="ml-auto text-[12px] font-semibold text-zinc-400 hover:text-white"
          >
            Post now
          </button>
        </div>
      ) : null}

      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/mp4v,.mp4,.m4v"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void uploadVideo(file);
        }}
      />

      <div className="relative mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--line)] pt-3">
        <button
          type="button"
          aria-label="Attach image"
          title="Add photos (up to 4)"
          onClick={openPhotoPicker}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)]"
        >
          <ImageIcon size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Attach video"
          title="Add a video"
          onClick={pickVideo}
          disabled={videoBusy || submitting}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)] disabled:opacity-50"
        >
          {videoBusy ? (
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <Video size={18} aria-hidden="true" />
          )}
        </button>
        {canSchedule && onSchedule ? (
          <button
            type="button"
            aria-label="Schedule post"
            title="Schedule this post"
            aria-pressed={scheduleOpen}
            onClick={() => setScheduleOpen((open) => !open)}
            className={
              scheduleOpen
                ? "inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white"
                : "inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)]"
            }
          >
            <CalendarClock size={18} aria-hidden="true" />
          </button>
        ) : null}
        <span className="ml-auto text-[11px] tabular-nums text-zinc-500">
          {text.trim().length.toLocaleString()}/{maxLength.toLocaleString()}
        </span>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={submitting || videoBusy || uploading}
          aria-busy={submitting || undefined}
          className="post-btn inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
        >
          {scheduleOpen && scheduleAt && onSchedule ? "Schedule" : "Post"}{" "}
          {submitting ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={15} className="plane" aria-hidden="true" />
          )}
        </button>
      </div>
    </section>
  );
}
