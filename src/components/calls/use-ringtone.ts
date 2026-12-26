"use client";

import { useEffect, useRef } from "react";

/**
 * Small synthesised ringtone so calling needs no bundled audio asset and works
 * offline. Browsers may keep Web Audio suspended until the first user gesture;
 * failures are intentionally silent.
 */
export function useRingtone(kind: "incoming" | "outgoing" | null) {
  const contextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!kind || typeof window === "undefined") return;
    let stopped = false;
    let timer: number | null = null;

    const playTone = () => {
      if (stopped) return;
      try {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        const ctx = contextRef.current ?? new Ctor();
        contextRef.current = ctx;
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
        const now = ctx.currentTime;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(kind === "incoming" ? 660 : 440, now);
        if (kind === "incoming") {
          oscillator.frequency.setValueAtTime(880, now + 0.18);
          oscillator.frequency.setValueAtTime(660, now + 0.36);
        } else {
          oscillator.frequency.setValueAtTime(520, now + 0.25);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(kind === "incoming" ? 0.09 : 0.035, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === "incoming" ? 0.62 : 0.45));
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.start(now);
        oscillator.stop(now + (kind === "incoming" ? 0.66 : 0.5));
      } catch {
        // Audio output can be blocked by the browser; visual cues remain.
      }
    };

    playTone();
    timer = window.setInterval(playTone, kind === "incoming" ? 1850 : 2800);
    return () => {
      stopped = true;
      if (timer !== null) window.clearInterval(timer);
      const ctx = contextRef.current;
      if (ctx && ctx.state !== "closed") {
        void ctx.close().catch(() => {});
        contextRef.current = null;
      }
    };
  }, [kind]);
}
