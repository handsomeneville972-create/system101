"use client";

import { useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import {
  prepareAvatarUpload,
  prepareBannerUpload,
  removeAvatar,
  removeBanner,
  setAvatar,
  setBanner,
} from "@/lib/actions/profile";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  BANNER_SPEC,
  bannerDimensionError,
  readImageDimensions,
} from "@/lib/image-dimensions";

const IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"];
export const BANNER_UPLOAD_HINT =
  "JPG, PNG or WebP \u00b7 max 5 MB \u00b7 wide landscape, at least 1000\u00d7300 (1600\u00d7560 recommended)";

export function useProfileMedia(
  kind: "avatar" | "banner",
  onToast: (message: string) => void,
) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const isAvatar = kind === "avatar";

  const upload = async (file: File) => {
    if (busy) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!IMAGE_EXTS.includes(ext)) {
      onToast("Use JPG, PNG or WebP.");
      return;
    }
    if (isAvatar && file.size > 2 * 1024 * 1024) {
      onToast("Profile picture must be under 2MB.");
      return;
    }
    if (!isAvatar && file.size > BANNER_SPEC.maxBytes) {
      onToast("Banner must be under 5MB.");
      return;
    }
    if (!isAvatar) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const dimensions = readImageDimensions(bytes);
        const sizeError = dimensions
          ? bannerDimensionError(dimensions.width, dimensions.height)
          : "Could not read the banner image size. Upload a JPG, PNG or WebP banner.";
        if (sizeError) {
          onToast(sizeError);
          return;
        }
      } catch {
        onToast("Could not read that banner image. Try another file.");
        return;
      }
    }
    setBusy(true);
    try {
      const prepared = isAvatar
        ? await prepareAvatarUpload({ ext })
        : await prepareBannerUpload({ ext });
      if ("error" in prepared) {
        onToast(prepared.error);
        return;
      }
      const { error: uploadError } = await supabaseBrowser()
        .storage.from("avatars")
        .uploadToSignedUrl(prepared.path, prepared.token, file, {
          contentType: file.type || undefined,
          upsert: false,
        });
      if (uploadError) {
        onToast(isAvatar ? "Could not upload profile picture." : "Could not upload banner.");
        return;
      }
      const formData = new FormData();
      formData.set(isAvatar ? "avatar_path" : "banner_path", prepared.path);
      const saved = isAvatar ? await setAvatar(formData) : await setBanner(formData);
      if (saved.error) {
        onToast(saved.error);
        return;
      }
      onToast(isAvatar ? "Profile picture updated" : "Banner updated");
      router.refresh();
    } catch {
      onToast("Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = isAvatar ? await removeAvatar() : await removeBanner();
      if (result.error) {
        onToast(result.error);
        return;
      }
      onToast(isAvatar ? "Profile picture removed" : "Banner removed");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    inputRef,
    openPicker: () => inputRef.current?.click(),
    handleInput: (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (file) void upload(file);
    },
    remove,
  };
}

export function ProfileMediaInput({
  kind,
  inputRef,
  onChange,
}: {
  kind: "avatar" | "banner";
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      className="hidden"
      aria-label={kind === "avatar" ? "Upload profile picture" : "Upload banner"}
      onChange={onChange}
    />
  );
}
