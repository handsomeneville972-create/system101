"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  ChartBar,
  Image as ImageIcon,
  Smile,
  X,
} from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  POST_MEDIA_BUCKET,
  POST_MEDIA_MAX_IMAGES,
  clientMediaError,
} from "@/lib/post-media";
import { preparePostMediaUpload } from "@/lib/post-media-client";
import {
  discardVideoAsset,
  finalizeVideoUpload,
  prepareVideoUpload,
} from "@/lib/actions/videos";
import { Avatar } from "@/components/ui/avatar";
import { MediaPreview } from "@/components/media/MediaPreview";

const MAX_CHARS = 1200;
const UNDER_REMAINING_SHOW = 100;

type MediaKind = "image" | "video";

type PreviewItem = {
  id: string;
  kind: MediaKind;
  name: string;
  previewUrl: string;
  path: string | null;
  uploading: boolean;
  failed: boolean;
  durationSeconds: number;
  assetId?: string;
};

function newUploadId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through.
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function friendlyUploadError(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("mime") || text.includes("invalid")) {
    return "Use JPEG, PNG, WebP or GIF images.";
  }
  if (text.includes("size") || text.includes("exceeded") || text.includes("maximum") || text.includes("too large")) {
    return "Media must be 10 MB or smaller.";
  }
  if (text.includes("row-level security") || text.includes("unauthorized") || text.includes("jwt") || text.includes("not authenticated")) {
    return "Your session expired. Refresh the page and sign in again.";
  }
  if (text.includes("bucket")) {
    return "Media storage is not ready yet. Try again shortly.";
  }
  return "Could not upload that media. Try again.";
}


export type PostComposerHandle = { open: () => void };

export const PostComposer = forwardRef<
  PostComposerHandle,
  {
    viewerAvatar?: string | null;
    viewerName?: string;
    userId?: string;
    onPost: (text: string, mediaPaths: string[], videoAssetId: string | null) => Promise<boolean | void>;
    showToast: (message: string) => void;
  }
>(function PostComposer(
  { viewerAvatar, viewerName, userId, onPost },
  ref
) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [items, setItems] = useState<PreviewItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const itemsRef = useRef<PreviewItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    open: () => {
      setConfirmDiscard(false);
      setOpen(true);
    },
  }));

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    const onOpen = () => {
      setConfirmDiscard(false);
      setOpen(true);
    };
    window.addEventListener("ds:open-create-post", onOpen);
    return () => window.removeEventListener("ds:open-create-post", onOpen);
  }, []);

  const hasContent = text.trim().length > 0 || items.length > 0;

  const attemptClose = useCallback(() => {
    if (hasContent) {
      setConfirmDiscard(true);
      return;
    }
    setOpen(false);
    setText("");
    setItems([]);
    setError(null);
  }, [hasContent]);

  const uploading = items.some((item) => item.uploading);
  const videoItem = items.find((item) => item.kind === "video") ?? null;
  const imageItems = items.filter((item) => item.kind === "image");
  const remainingChars = MAX_CHARS - text.length;
  const canPost =
    !busy &&
    !uploading &&
    text.trim().length > 0 &&
    remainingChars >= 0 &&
    items.every((item) => !item.failed);

  const handleSubmit = async () => {
    if (!canPost) return;
    setBusy(true);
    try {
      const mediaPaths = items
        .filter((item) => item.kind === "image" && item.path)
        .map((item) => item.path as string);
      const videoAssetId =
        videoItem && videoItem.assetId && !videoItem.failed ? videoItem.assetId : null;
      const result = await onPost(text.trim(), mediaPaths, videoAssetId);
      if (result === false) {
        setBusy(false);
        return;
      }
      for (const item of items) {
        URL.revokeObjectURL(item.previewUrl);
      }
      setOpen(false);
      setText("");
      setItems([]);
      setError(null);
      setConfirmDiscard(false);
    } catch {
      setBusy(false);
    }
  };

  const discardDraft = useCallback(() => {
    for (const item of itemsRef.current) {
      URL.revokeObjectURL(item.previewUrl);
      if (item.path) {
        void supabaseBrowser()
          .storage.from(POST_MEDIA_BUCKET)
          .remove([item.path])
          .catch(() => {});
      }
    }
    setOpen(false);
    setText("");
    setItems([]);
    setError(null);
    setConfirmDiscard(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (confirmDiscard) {
          setConfirmDiscard(false);
          return;
        }
        attemptClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, confirmDiscard, attemptClose]);

  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open]);

  const removeItem = useCallback((id: string) => {
    const item = itemsRef.current.find((entry) => entry.id === id);
    if (!item) return;
    URL.revokeObjectURL(item.previewUrl);
    setItems((prev) => prev.filter((entry) => entry.id !== id));
    if (item.path) {
      void supabaseBrowser()
        .storage.from(POST_MEDIA_BUCKET)
        .remove([item.path])
        .catch(() => {});
    }
  }, []);

  const retryVideo = useCallback(async (item: PreviewItem) => {
    if (!userId) return;
    try {
      const blob = await fetch(item.previewUrl).then((res) => res.blob());
      const file = new File([blob], item.name, { type: "video/mp4" });
      const prepared = await prepareVideoUpload({
        fileName: item.name,
        fileSize: file.size,
      });
      if (!prepared.ok) {
        setError(prepared.error);
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
          )
        );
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
        setError("Could not upload that video. Try again.");
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
          )
        );
        return;
      }
      const finalized = await finalizeVideoUpload(prepared.assetId);
      if (!finalized.ok) {
        setError(finalized.error);
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
          )
        );
        return;
      }
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id
            ? { ...entry, path: finalized.asset.path, assetId: finalized.asset.id, uploading: false }
            : entry
        )
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload that video.");
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
        )
      );
    }
  }, [userId]);

  const uploadToStorage = useCallback(async (item: PreviewItem & { file?: File }) => {
    if (!userId) return;
    try {
      const file =
        item.file ??
        new File(
          [await fetch(item.previewUrl).then((res) => res.blob())],
          item.name,
          { type: item.kind === "video" ? "video/mp4" : "image/jpeg" }
        );
      const prepared = await preparePostMediaUpload(file);
      const ext =
        item.kind === "video" ? "mp4" : prepared.ext;
      const path = `${userId}/${newUploadId()}.${ext}`;
      const sb = supabaseBrowser();
      const { error: uploadError } = await sb.storage
        .from(POST_MEDIA_BUCKET)
        .upload(path, prepared.blob, {
          contentType: prepared.mime,
          cacheControl: "3600",
          upsert: false,
        });
      if (uploadError) {
        setError(friendlyUploadError(uploadError.message));
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
          )
        );
        return;
      }
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, path, uploading: false } : entry
        )
      );
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : "Could not upload that media.");
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
        )
      );
    }
  }, [userId]);

  const uploadVideoToStorage = useCallback(
    async (item: PreviewItem, file: File) => {
      if (!userId) return;
      try {
        const prepared = await prepareVideoUpload({
          fileName: file.name,
          fileSize: file.size,
        });
        if (!prepared.ok) {
          setError(prepared.error);
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
            )
          );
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
          setError("Could not upload that video. Try again.");
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
            )
          );
          return;
        }
        const finalized = await finalizeVideoUpload(prepared.assetId);
        if (!finalized.ok) {
          setError(finalized.error);
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
            )
          );
          return;
        }
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  path: finalized.asset.path,
                  assetId: finalized.asset.id,
                  uploading: false,
                }
              : entry
          )
        );
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not upload that video.");
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, uploading: false, failed: true } : entry
          )
        );
      }
    },
    [userId]
  );

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      if (!userId) return;
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;
      setError(null);

      const images = incoming.filter((file) => /^image\//i.test(file.type || ""));
      const videos = incoming.filter((file) => /^video\//i.test(file.type || ""));

      if (itemsRef.current.length > 0) {
        const existingVideo = itemsRef.current.some((item) => item.kind === "video");
        const existingImages = itemsRef.current.filter((item) => item.kind === "image");
        if (existingVideo && images.length > 0) {
          setError("You cannot mix a video with images.");
          return;
        }
        if (existingImages.length > 0 && videos.length > 0) {
          setError("You cannot mix a video with images.");
          return;
        }
        if (existingVideo && videos.length > 0) {
          setError("Only one video can be attached.");
          return;
        }
      }

      if (videos.length > 0) {
        const video = videos[0];
        const previewUrl = URL.createObjectURL(video);
        const item: PreviewItem = {
          id: newUploadId(),
          kind: "video",
          name: video.name,
          previewUrl,
          path: null,
          uploading: true,
          failed: false,
          durationSeconds: 0,
          assetId: "",
        };
        const videoElement = document.createElement("video");
        videoElement.preload = "metadata";
        videoElement.onloadedmetadata = () => {
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id ? { ...entry, durationSeconds: videoElement.duration } : entry
            )
          );
          URL.revokeObjectURL(videoElement.src);
        };
        videoElement.src = previewUrl;
        setItems((prev) => [...prev, item]);
        uploadVideoToStorage(item, video).catch(() => {});
        return;
      }

      const remaining = Math.max(0, POST_MEDIA_MAX_IMAGES - itemsRef.current.length);
      const accepted = images.slice(0, remaining);
      const valid: { file: File; previewUrl: string; id: string }[] = [];
      for (let index = 0; index < accepted.length; index += 1) {
        const file = accepted[index];
        const problem = clientMediaError(file, index);
        if (problem) {
          setError(problem);
          continue;
        }
        valid.push({
          file,
          id: newUploadId(),
          previewUrl: URL.createObjectURL(file),
        });
      }
      if (valid.length === 0) return;

      const uploadItems: PreviewItem[] = valid.map((entry) => ({
        id: entry.id,
        kind: "image",
        name: entry.file.name,
        previewUrl: entry.previewUrl,
        path: null,
        uploading: true,
        failed: false,
        durationSeconds: 0,
        assetId: "",
      }));
      setItems((prev) => [...prev, ...uploadItems]);
      for (const entry of valid) {
        const item = uploadItems.find((candidate) => candidate.id === entry.id);
        if (item) {
          uploadToStorage({ ...item, file: entry.file }).catch(() => {});
        }
      }
    },
    [userId, uploadToStorage, uploadVideoToStorage]
  );

  const retryItem = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((entry) => entry.id === id);
      if (!item || item.path || !item.failed) return;
      setItems((prev) =>
        prev.map((entry) => (entry.id === id ? { ...entry, uploading: true, failed: false } : entry))
      );
      if (item.kind === "video") {
        retryVideo(item).catch(() => {});
      } else {
        uploadToStorage(item).catch(() => {});
      }
    },
    [uploadToStorage, retryVideo]
  );

  const handlePaste = useCallback(
    (event: React.ClipboardEvent) => {
      const files = event.clipboardData?.files;
      if (!files || files.length === 0) return;
      event.preventDefault();
      addFiles(files);
    },
    [addFiles]
  );

  const pickImageOrVideo = () => {
    inputRef.current?.click();
  };

  if (!open) return null;

  return (
    <div
      className="pc-root fixed inset-0 z-[85] flex items-end justify-center p-0 sm:items-start sm:p-0 pc-fade-in"
      style={{ top: 0 }}
      role="presentation"
      onClick={() => {
        if (confirmDiscard) return;
        attemptClose();
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        if (!event.dataTransfer?.files?.length) return;
        addFiles(event.dataTransfer.files);
      }}
    >
      {dragOver ? <div className="pc-drag-over absolute inset-4 pointer-events-none rounded-[20px]" /> : null}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Post composer"
        onClick={(event) => event.stopPropagation()}
        className="pc-sheet-up fixed bottom-0 left-0 right-0 top-auto flex h-[100dvh] w-full flex-col overflow-y-auto border border-[#2f3336] bg-black px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 md:absolute md:inset-auto md:left-1/2 md:top-[5vh] md:h-auto md:max-h-[calc(100dvh-10vh)] md:w-[600px] md:-translate-x-1/2 md:rounded-[24px] md:p-4 md:pb-4"
      >


        {/* Row 1: top bar */}
        <div className="mb-3 flex items-center gap-3">
          <button
            type="button"
            aria-label="Close composer"
            onClick={() => {
              if (confirmDiscard) return;
              attemptClose();
            }}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/[0.08]"
          >
            <X size={20} strokeWidth={1.75} aria-hidden />
          </button>
          <div className="flex flex-1 items-center justify-end gap-3">
            <button
              type="button"
              className="text-[15px] font-semibold text-white hover:underline"
              onClick={() => {
                /* Drafts list reserved for future drafts panel */
              }}
            >
              Drafts
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!canPost}
              className="pc-post-pill md:hidden"
            >
              Post
            </button>
          </div>
        </div>

        {/* Row 2: avatar + borderless textarea */}
        <div className="flex items-start gap-3">
          <div className="pc-avatar-frame h-11 w-11 shrink-0 md:h-10 md:w-10">
            <Avatar
              src={viewerAvatar}
              name={viewerName ?? "Member"}
              alt=""
              size={44}
              outline={false}
              className="pc-octagon h-11 w-11 md:h-10 md:w-10"
            />
          </div>
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
              const element = event.currentTarget;
              element.style.height = "auto";
              element.style.height = `${Math.min(element.scrollHeight, 320)}px`;
            }}
            onPaste={handlePaste}
            rows={1}
            placeholder="Share with the network"
            aria-label="Share with the network"
            className="pc-textarea min-h-[28px] flex-1 text-[17px] leading-[1.35] md:text-[20px]"
            disabled={busy}
          />
        </div>

        {/* Media preview below the textarea */}
        {items.length > 0 ? (
          <div className="mt-4">
            <MediaPreview
              items={items}
              imageItems={imageItems}
              videoItem={videoItem}
              removeItem={removeItem}
              retryItem={retryItem}
              busy={busy}
            />
          </div>
        ) : null}

        {/* Upload caption pill under the media (video only) */}
        {videoItem && !videoItem.failed ? (
          <div className="mt-3">
            <button type="button" className="pc-outline-pill">
              <span aria-hidden>+</span>
              Upload caption file (.srt)
            </button>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 text-[12.5px] font-semibold text-red-300">
            {error}
          </p>
        ) : null}

        {/* Row 5: toolbar */}
        <div className="sticky bottom-0 mt-4 flex items-center gap-2 bg-black pb-[max(0.5rem,env(safe-area-inset-bottom))] md:static md:pb-0">
          <button
            type="button"
            aria-label="Add image or video"
            onClick={pickImageOrVideo}
            disabled={busy}
            className="pc-toolbar-btn"
          >
            <ImageIcon size={20} strokeWidth={1.75} aria-hidden />
          </button>
          <button type="button" aria-label="GIF" className="pc-gif-btn">
            GIF
          </button>
          <button type="button" aria-label="Emoji" className="pc-toolbar-btn">
            <Smile size={20} strokeWidth={1.75} aria-hidden />
          </button>
          <button type="button" aria-label="Poll" className="pc-toolbar-btn">
            <ChartBar size={20} strokeWidth={1.75} aria-hidden />
          </button>
          <div className="ml-auto flex items-center gap-3">
            {remainingChars <= UNDER_REMAINING_SHOW ? (
              <span className="text-[12px] font-semibold tabular-nums text-[#71767b]">
                {remainingChars}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!canPost}
              className="pc-post-pill"
            >
              Post
            </button>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime"
          multiple
          className="hidden"
          onChange={(event) => {
            const files = event.target.files;
            if (files) addFiles(files);
            event.target.value = "";
          }}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept=".srt"
          className="hidden"
          onChange={() => {}}
        />

        {confirmDiscard ? (
          <div
            role="alertdialog"
            aria-labelledby="pc-discard-title"
            className="absolute inset-0 z-10 flex items-end justify-center bg-black/70 sm:items-center"
          >
            <div className="w-full max-w-[360px] rounded-t-[24px] border border-[#2f3336] bg-black p-5 sm:rounded-[24px]">
              <h3 id="pc-discard-title" className="text-[17px] font-bold text-white">
                Save draft?
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[#71767b]">
                You have text or media that has not been posted yet.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDiscard(false);
                  }}
                  className="min-h-[40px] rounded-full border border-[#2f3336] text-[13px] font-bold text-white hover:bg-white/[0.06]"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={() => {
                    discardDraft();
                  }}
                  className="min-h-[40px] rounded-full border border-[#2f3336] text-[13px] font-bold text-red-300 hover:bg-white/[0.06]"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="min-h-[40px] rounded-full bg-white text-[13px] font-bold text-black hover:bg-zinc-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
});

export default PostComposer;
