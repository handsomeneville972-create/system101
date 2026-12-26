"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  POST_MEDIA_BUCKET,
  POST_MEDIA_MAX_IMAGES,
  clientMediaError,
} from "@/lib/post-media";
import { preparePostMediaUpload } from "@/lib/post-media-client";
import { cn } from "@/lib/cn";

function newUploadId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through to the timestamp-based id on older/restricted WebViews.
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function friendlyUploadError(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("mime") || text.includes("invalid")) {
    return "Use JPEG, PNG, WebP or GIF images.";
  }
  if (text.includes("size") || text.includes("exceeded") || text.includes("maximum") || text.includes("too large")) {
    return "Images must be 10 MB or smaller.";
  }
  if (text.includes("row-level security") || text.includes("unauthorized") || text.includes("jwt") || text.includes("not authenticated")) {
    return "Your session expired. Refresh the page and sign in again.";
  }
  if (text.includes("bucket")) {
    return "Image storage is not ready yet. Try again shortly.";
  }
  return "Could not upload that image. Try again.";
}

type UploadItem = {
  id: string;
  name: string;
  previewUrl: string;
  path: string | null;
  uploading: boolean;
};

/**
 * Client uploader for Home post and Suggy images. Files upload straight to
 * the private `post-media` bucket (own folder policy) and the parent receives
 * the stored object paths via `onChange`.
 */
export type MediaUploaderHandle = { openPicker: () => void };

export const MediaUploader = forwardRef<
  MediaUploaderHandle,
  {
    userId: string;
    onChange: (paths: string[]) => void;
    variant?: "strip" | "slots";
    max?: number;
    disabled?: boolean;
    label?: string;
    onBusyChange?: (busy: boolean) => void;
  }
>(function MediaUploader(
  {
    userId,
    onChange,
    variant = "strip",
    max = POST_MEDIA_MAX_IMAGES,
    disabled = false,
    label = "Add image",
    onBusyChange,
  },
  ref
) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<UploadItem[]>([]);
  const lastEmitted = useRef<string>("[]");

  useImperativeHandle(ref, () => ({
    openPicker: () => inputRef.current?.click(),
  }));

  const commit = useCallback(
    (next: UploadItem[]) => {
      itemsRef.current = next;
      setItems(next);
      const paths = next.flatMap((item) => (item.path ? [item.path] : []));
      const serialized = JSON.stringify(paths);
      if (serialized !== lastEmitted.current) {
        lastEmitted.current = serialized;
        onChange(paths);
      }
    },
    [onChange]
  );

  useEffect(() => {
    onBusyChange?.(items.some((item) => item.uploading));
  }, [items, onBusyChange]);

  useEffect(() => {
    const current = itemsRef.current;
    return () => {
      for (const item of current) URL.revokeObjectURL(item.previewUrl);
    };
  }, []);

  const removeItem = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((entry) => entry.id === id);
      if (!item) return;
      setError(null);
      URL.revokeObjectURL(item.previewUrl);
      commit(itemsRef.current.filter((entry) => entry.id !== id));
      if (item.path) {
        void supabaseBrowser()
          .storage.from(POST_MEDIA_BUCKET)
          .remove([item.path])
          .catch(() => {});
      }
    },
    [commit]
  );

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      if (disabled) return;
      setError(null);
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;
      const remaining = Math.max(0, max - itemsRef.current.length);
      if (remaining === 0) {
        setError(`You can add up to ${max} images.`);
        return;
      }
      if (incoming.length > remaining) {
        setError(`Only ${remaining} more image${remaining === 1 ? "" : "s"} can be added.`);
      }
      const accepted = incoming.slice(0, remaining);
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

      const uploadItems: UploadItem[] = valid.map((entry) => ({
        id: entry.id,
        name: entry.file.name,
        previewUrl: entry.previewUrl,
        path: null,
        uploading: true,
      }));
      commit([...itemsRef.current, ...uploadItems]);

      const sb = supabaseBrowser();
      for (const entry of valid) {
        void (async () => {
          try {
            const prepared = await preparePostMediaUpload(entry.file);
            const path = `${userId}/${newUploadId()}.${prepared.ext}`;
            const { error: uploadError } = await sb.storage
              .from(POST_MEDIA_BUCKET)
              .upload(path, prepared.blob, {
                contentType: prepared.mime,
                cacheControl: "3600",
                upsert: false,
              });
            if (uploadError) {
              setError(friendlyUploadError(uploadError.message));
              URL.revokeObjectURL(entry.previewUrl);
              commit(itemsRef.current.filter((item) => item.id !== entry.id));
              return;
            }
            commit(
              itemsRef.current.map((item) =>
                item.id === entry.id
                  ? { ...item, path, uploading: false }
                  : item
              )
            );
          } catch (cause) {
            setError(
              cause instanceof Error && cause.message
                ? cause.message
                : "Could not upload that image. Try again."
            );
            URL.revokeObjectURL(entry.previewUrl);
            commit(itemsRef.current.filter((item) => item.id !== entry.id));
          }
        })();
      }
    },
    [commit, disabled, max, userId]
  );

  const canAdd = items.length < max && !disabled;
  const busy = items.some((item) => item.uploading);

  return (
    <div
      className={cn("ds-uploader", `ds-uploader--${variant}`)}
      onDragOver={(event) => {
        if (!canAdd) return;
        event.preventDefault();
      }}
      onDrop={(event) => {
        if (!canAdd || !event.dataTransfer?.files?.length) return;
        event.preventDefault();
        addFiles(event.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = event.target.files;
          if (files) addFiles(files);
          event.target.value = "";
        }}
      />

      {variant === "slots" ? (
        <div className="ds-media-slots">
          {items.map((item) => (
            <div key={item.id} className="ds-media-slot is-filled">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.previewUrl} alt={item.name} />
              {item.uploading ? (
                <span className="ds-media-slot-status">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                </span>
              ) : null}
              <button
                type="button"
                className="ds-media-slot-remove"
                aria-label={`Remove ${item.name}`}
                disabled={disabled}
                onClick={() => removeItem(item.id)}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          ))}
          {Array.from({ length: max }).map((_, slot) => {
            if (slot < items.length) return null;
            if (slot === items.length && canAdd) {
              return (
                <button
                  key={`add-${slot}`}
                  type="button"
                  className="ds-media-slot is-add"
                  aria-label={label}
                  onClick={() => inputRef.current?.click()}
                >
                  <span className="ds-media-add-icon">
                    <ImagePlus className="h-5 w-5" aria-hidden />
                  </span>
                  <span>{label}</span>
                </button>
              );
            }
            return (
              <div key={`empty-${slot}`} className="ds-media-slot is-empty" aria-hidden>
                <ImagePlus className="h-4 w-4" aria-hidden />
                <span>{slot + 1}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ds-uploader-strip">
          {items.map((item) => (
            <div key={item.id} className="ds-uploader-thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.previewUrl} alt={item.name} />
              {item.uploading ? (
                <span className="ds-media-slot-status">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                </span>
              ) : null}
              <button
                type="button"
                className="ds-media-slot-remove"
                aria-label={`Remove ${item.name}`}
                disabled={disabled}
                onClick={() => removeItem(item.id)}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          ))}
          {canAdd ? (
            <button
              type="button"
              className="ds-uploader-add"
              aria-label={label}
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" aria-hidden />
              <span>{items.length}/{max}</span>
            </button>
          ) : null}
        </div>
      )}

      {error ? (
        <p className="ds-uploader-error" role="alert">
          {error}
        </p>
      ) : variant === "strip" && items.length > 0 ? (
        <p className="ds-uploader-hint">
          {busy ? "Uploading…" : `${items.length}/${max} images ready`}
        </p>
      ) : null}
    </div>
  );
});
