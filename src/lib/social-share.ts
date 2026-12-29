"use client";

import { shareUrl } from "@/lib/urls";

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export async function copySocialText(text: string): Promise<boolean> {
  return writeClipboard(text);
}

export async function copySocialLink(path: string): Promise<boolean> {
  return writeClipboard(shareUrl(path));
}

export async function shareSocialLink(
  path: string,
  title: string,
  text?: string,
): Promise<"shared" | "copied" | "error"> {
  const url = shareUrl(path);
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return "shared";
    }
  }
  return (await writeClipboard(url)) ? "copied" : "error";
}
