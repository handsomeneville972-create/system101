"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { createHomePost } from "@/lib/actions/home-posts";
import { PostComposer } from "@/sections/home/PostComposer";
import "@/sections/home/composer.css";

export type CreatePostViewer = {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
};

export function CreatePostDialog({
  viewer,
}: {
  viewer: CreatePostViewer;
}) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const handlePost = async (
    text: string,
    mediaPaths: string[],
    videoAssetId: string | null,
  ) => {
    const result = await createHomePost(text, mediaPaths, videoAssetId);
    if (!result.ok) {
      showToast(result.error);
      return false;
    }
    window.dispatchEvent(
      new CustomEvent("ds:home-post-created", { detail: result.post }),
    );
    router.refresh();
    return true;
  };

  return (
    <>
      <PostComposer
        viewerAvatar={viewer.avatarUrl}
        viewerName={viewer.name}
        userId={viewer.id}
        onPost={handlePost}
        showToast={showToast}
      />
      {toast ? (
        <p role="alert" className="fixed bottom-4 left-1/2 z-[100] -translate-x-1/2 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-black">
          {toast}
        </p>
      ) : null}
    </>
  );
}
