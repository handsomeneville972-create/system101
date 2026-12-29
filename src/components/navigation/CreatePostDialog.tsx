"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { createHomePost, scheduleHomePost } from "@/lib/actions/home-posts";
import { Composer } from "@/sections/home/Composer";

export type CreatePostViewer = {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
};

export function CreatePostDialog({
  viewer,
  canSchedule = false,
  maxLength = 1200,
}: {
  viewer: CreatePostViewer;
  canSchedule?: boolean;
  maxLength?: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onOpen = () => {
      setToast(null);
      setOpen(true);
    };
    window.addEventListener("ds:open-create-post", onOpen);
    return () => window.removeEventListener("ds:open-create-post", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="presentation"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create Post"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-[560px] overflow-y-auto rounded-t-3xl border border-neutral-800 bg-black p-4 shadow-2xl sm:rounded-3xl"
      >
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-[18px] font-bold tracking-tight text-white">
            Create Post
          </h2>
          <button
            type="button"
            aria-label="Close create post"
            onClick={() => setOpen(false)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-900 hover:text-white"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <Composer
          canSchedule={canSchedule}
          maxLength={maxLength}
          onSchedule={async (text, _tags, mediaPaths = [], videoAssetId = null, scheduledForIso: string) => {
            const result = await scheduleHomePost(text, scheduledForIso, mediaPaths, videoAssetId);
            if (!result.ok) {
              showToast(result.error ?? "Could not schedule that post.");
              return false;
            }
            showToast("Post scheduled");
            setOpen(false);
            router.refresh();
            return true;
          }}
          onPost={async (text, _tags, mediaPaths = [], videoAssetId = null) => {
            const result = await createHomePost(text, mediaPaths, videoAssetId);
            if (!result.ok) {
              showToast(result.error);
              return false;
            }
            window.dispatchEvent(
              new CustomEvent("ds:home-post-created", { detail: result.post }),
            );
            setOpen(false);
            router.refresh();
            return true;
          }}
          showToast={showToast}
          onOpenProfile={() => {
            setOpen(false);
            router.push("/profile");
          }}
          userId={viewer.id}
          viewerAvatar={viewer.avatarUrl}
          viewerName={viewer.name}
          viewerHandle={viewer.handle}
        />
        {toast ? (
          <p role="alert" className="mt-2 px-1 text-[12px] font-semibold text-amber-300">
            {toast}
          </p>
        ) : null}
      </div>
    </div>
  );
}
