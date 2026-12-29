import {
  CHAT_MAX_IMAGE_BYTES,
  chatImageExtension,
} from "@/lib/chat";
import type { AttachFileKind } from "../group/AttachSheet";

export const DIRECT_PDF_MAX_BYTES = 200 * 1024 * 1024;
export const DIRECT_PDF_MAX_FILENAME = 180;

export type DirectAttachmentValidation =
  | {
      ok: true;
      kind: AttachFileKind;
      file: File;
      mime: string;
      ext: string;
      filename: string;
    }
  | { ok: false; error: string };

/** Mirrors the server-side rules in `sendDirectMessage`. */
export function validateDirectAttachment(
  kind: AttachFileKind,
  file: File
): DirectAttachmentValidation {
  if (file.size <= 0) return { ok: false, error: "That file is empty." };

  if (kind === "pdf") {
    const isPdf =
      file.type === "application/pdf" ||
      (!file.type && /\.pdf$/i.test(file.name));
    if (!isPdf) return { ok: false, error: "Choose a PDF file." };
    if (file.size > DIRECT_PDF_MAX_BYTES) {
      return { ok: false, error: "That file is larger than the 200 MB limit." };
    }
    const filename = (file.name || "document.pdf").trim().slice(0, DIRECT_PDF_MAX_FILENAME);
    const normalized =
      file.type === "application/pdf"
        ? file
        : new File([file], filename, { type: "application/pdf" });
    return {
      ok: true,
      kind: "pdf",
      file: normalized,
      mime: "application/pdf",
      ext: "pdf",
      filename,
    };
  }

  if (kind === "gif") {
    if (file.type !== "image/gif") {
      return { ok: false, error: "Choose a GIF file." };
    }
    if (file.size > CHAT_MAX_IMAGE_BYTES) {
      return { ok: false, error: "That file is larger than the 200 MB limit." };
    }
    return {
      ok: true,
      kind: "gif",
      file,
      mime: "image/gif",
      ext: "gif",
      filename: (file.name || "animation.gif").trim().slice(0, DIRECT_PDF_MAX_FILENAME),
    };
  }

  if (
    file.type !== "image/jpeg" &&
    file.type !== "image/png" &&
    file.type !== "image/webp"
  ) {
    return { ok: false, error: "Choose a JPEG, PNG, or WebP image." };
  }
  if (file.size > CHAT_MAX_IMAGE_BYTES) {
    return { ok: false, error: "That file is larger than the 200 MB limit." };
  }
  return {
    ok: true,
    kind: "image",
    file,
    mime: file.type,
    ext: chatImageExtension(file.type),
    filename: (file.name || `image.${chatImageExtension(file.type)}`)
      .trim()
      .slice(0, DIRECT_PDF_MAX_FILENAME),
  };
}

export function directUploadErrorMessage(
  message: string,
  kind: AttachFileKind
): string {
  if (/exceeded|too large|maximum|413|payload/i.test(message)) {
    return kind === "pdf"
      ? "That file is larger than the 200 MB limit."
      : "That image is larger than the 200 MB limit.";
  }
  if (/mime|not supported|invalid|content type/i.test(message)) {
    return "Chat storage does not accept that file type yet.";
  }
  return "Could not upload that file. Try again.";
}
