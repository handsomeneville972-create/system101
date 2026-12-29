import type { KeenleaStatus } from "./types";

export function formatKeenleaBytes(bytes: number, locale?: string): string {
  const value = Math.max(0, bytes);
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  try {
    return `${new Intl.NumberFormat(locale, {
      maximumFractionDigits: size >= 100 ? 0 : size >= 10 ? 1 : 2,
    }).format(size)} ${units[unit]}`;
  } catch {
    return `${size.toFixed(1)} ${units[unit]}`;
  }
}

export function formatKeenleaTime(iso: string, locale?: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
}

export function formatKeenleaDate(iso: string, locale?: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function dateGroupKey(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "Earlier";
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return "Previous 7 days";
  if (diffDays < 30) return "Previous 30 days";
  return "Earlier";
}

export function statusLabel(status: KeenleaStatus): string {
  switch (status) {
    case "READY":
      return "Ready";
    case "INSTALLED":
      return "Installed · not loaded";
    case "MODEL_LOADING":
      return "Loading model";
    case "MODEL_DOWNLOADING":
      return "Downloading model";
    case "NOT_INSTALLED":
      return "No model installed";
    case "DISCONNECTED":
      return "Runtime unavailable";
    case "INSUFFICIENT_RESOURCES":
      return "Insufficient resources";
    case "PROCESSING":
      return "Processing locally";
    case "ERROR":
      return "Error";
    case "PAUSED":
      return "Download paused";
  }
}

export function statusTone(
  status: KeenleaStatus,
): "ready" | "busy" | "idle" | "error" {
  if (status === "READY") return "ready";
  if (
    status === "MODEL_LOADING" ||
    status === "MODEL_DOWNLOADING" ||
    status === "PROCESSING" ||
    status === "PAUSED"
  ) {
    return "busy";
  }
  if (
    status === "ERROR" ||
    status === "INSUFFICIENT_RESOURCES" ||
    status === "DISCONNECTED"
  ) {
    return "error";
  }
  return "idle";
}
