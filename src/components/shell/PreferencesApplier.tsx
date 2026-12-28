"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { UserPreferences } from "@/lib/settings-types";

export function applyPreferencesToDocument(preferences: UserPreferences) {
  const root = document.documentElement;
  root.classList.toggle("reduce-motion", Boolean(preferences.reduceMotion));
  root.classList.toggle("no-spin", !preferences.hoverSpin);
  root.classList.toggle("high-contrast", Boolean(preferences.highContrast));
  root.style.fontSize = `${Number(preferences.textSize ?? 100)}%`;
}

export function PreferencesApplier() {
  const pathname = usePathname();
  useEffect(() => {
    let active = true;
    fetch("/api/preferences", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { preferences?: UserPreferences } | null) => {
        if (!active || !data?.preferences) return;
        applyPreferencesToDocument(data.preferences);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);
  return null;
}
