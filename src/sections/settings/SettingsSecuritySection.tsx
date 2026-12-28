"use client";

import { useState } from "react";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import {
  sendPasswordResetEmail,
  signOutEverywhere,
} from "@/lib/actions/settings";

const PILL_BTN =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 text-[13px] font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50";
const PILL_PRIMARY =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50";

export function SettingsSecuritySection({
  email,
  onToast,
}: {
  email: string | null;
  onToast: (message: string) => void;
}) {
  const [busy, setBusy] = useState<"password" | "signout" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetPassword = async () => {
    if (busy) return;
    setBusy("password");
    setError(null);
    try {
      const result = await sendPasswordResetEmail();
      if (!result.ok) {
        setError(result.error ?? "Could not send the reset email.");
        return;
      }
      onToast("Password reset email sent");
    } finally {
      setBusy(null);
    }
  };

  const signOutAll = async () => {
    if (busy) return;
    setBusy("signout");
    setError(null);
    try {
      const result = await signOutEverywhere();
      if (!result.ok) {
        setError(result.error ?? "Could not sign out everywhere.");
        setBusy(null);
      }
    } catch {
      // redirect() throws a control-flow signal handled by Next.js.
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h2 className="flex items-center gap-2 text-[16px] font-bold tracking-tight">
          <ShieldCheck size={17} aria-hidden />
          Password and sessions
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Password changes are completed through a secure email link. Signing
          out everywhere revokes refresh sessions on all devices.
        </p>
        {email ? (
          <p className="mt-3 text-[13px] text-[var(--silver)]">
            Recovery email: <span className="font-semibold text-white">{email}</span>
          </p>
        ) : (
          <p className="mt-3 text-[13px] text-red-300">
            This account has no email address for password recovery.
          </p>
        )}
        {error ? (
          <p role="alert" className="mt-3 text-[13px] font-semibold text-red-300">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={Boolean(busy) || !email}
            onClick={() => void resetPassword()}
            className={PILL_PRIMARY}
          >
            <KeyRound size={14} aria-hidden />
            {busy === "password" ? "Sending…" : "Send password reset email"}
          </button>
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void signOutAll()}
            className={PILL_BTN}
          >
            <LogOut size={14} aria-hidden />
            {busy === "signout" ? "Signing out…" : "Sign out everywhere"}
          </button>
        </div>
      </section>

      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h3 className="text-[15px] font-bold tracking-tight">Two-factor and login alerts</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Two-factor authentication and login alert controls are hidden until
          server-side enforcement is available.
        </p>
      </section>
    </div>
  );
}
