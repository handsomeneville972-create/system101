"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Download, RefreshCw } from "lucide-react";
import { exportMyData } from "@/lib/actions/settings";
import type { LegalKind } from "./settingsData";

const PILL_BTN =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 text-[13px] font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50";
const PILL_PRIMARY =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50";

const LEGAL_LINKS: [LegalKind, string, string][] = [
  ["terms", "Terms", "Rules for rooms, posts, uploads and payments"],
  ["privacy", "Privacy", "What is stored and how payments are handled"],
  ["copyright", "Copyright", "Brand, books and app ownership"],
  ["about", "About", "What De'System is"],
  ["help", "Help", "Answers, guides and support"],
];

export function SettingsDataLegalSection({
  onLegal,
  onToast,
}: {
  onLegal: (kind: LegalKind) => void;
  onToast: (message: string) => void;
}) {
  const [busy, setBusy] = useState<"export" | "cache" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const downloadData = async () => {
    if (busy) return;
    setBusy("export");
    setError(null);
    try {
      const result = await exportMyData();
      if (!result.ok || !result.json) {
        setError(result.error ?? "Could not prepare your data export.");
        return;
      }
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "desystem-data.json";
      document.body.appendChild(anchor);
      anchor.click();
      window.setTimeout(() => {
        anchor.remove();
        URL.revokeObjectURL(url);
      }, 1000);
      onToast("Your data export started");
    } finally {
      setBusy(null);
    }
  };

  const clearCache = async () => {
    if (busy) return;
    setBusy("cache");
    setError(null);
    try {
      try {
        window.localStorage.clear();
      } catch {
        // storage may be unavailable
      }
      if ("caches" in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      }
      onToast("Local cache cleared");
    } catch {
      setError("Could not clear all local cache.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h2 className="text-[16px] font-bold tracking-tight">Your data</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Download a JSON copy of your profile, preferences, payment history,
          campaign periods and payout details, or clear local browser cache.
        </p>
        {error ? (
          <p role="alert" className="mt-3 text-[13px] font-semibold text-red-300">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void downloadData()}
            className={PILL_PRIMARY}
          >
            <Download size={14} aria-hidden />
            {busy === "export" ? "Preparing…" : "Download my data"}
          </button>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void clearCache()}
            className={PILL_BTN}
          >
            <RefreshCw size={14} aria-hidden />
            {busy === "cache" ? "Clearing…" : "Clear cache"}
          </button>
        </div>
      </section>

      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h2 className="text-[16px] font-bold tracking-tight">Legal and help</h2>
        <div className="mt-2 divide-y divide-[var(--line)]">
          {LEGAL_LINKS.map(([kind, label, desc]) => {
            const body = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-white">
                    {label}
                  </span>
                  <span className="block text-[12px] text-[var(--muted)]">
                    {desc}
                  </span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-[var(--muted)]" aria-hidden />
              </>
            );
            const route =
              kind === "terms"
                ? "/legal/terms"
                : kind === "privacy"
                  ? "/privacy"
                  : kind === "about"
                    ? "/about"
                    : kind === "help"
                      ? "/help"
                      : null;
            return route ? (
              <Link
                key={kind}
                href={route}
                className="flex w-full items-center gap-3 py-3.5 text-left transition hover:opacity-85"
              >
                {body}
              </Link>
            ) : (
              <button
                key={kind}
                type="button"
                onClick={() => onLegal(kind)}
                className="flex w-full items-center gap-3 py-3.5 text-left transition hover:opacity-85"
              >
                {body}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
