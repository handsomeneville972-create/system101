"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { updateUserPreferences } from "@/lib/actions/settings";
import { updateProfileTheme } from "@/lib/actions/profile";
import {
  DEFAULT_PREFERENCES,
  type UserPreferences,
} from "@/lib/settings-types";
import { applyPreferencesToDocument } from "@/components/shell/PreferencesApplier";

function Toggle({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{label}</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">
          {desc}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${
          checked
            ? "bg-white"
            : "bg-[var(--surface-3)] ring-1 ring-[var(--line-strong)]"
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full transition-all ${
            checked ? "left-6 bg-zinc-950" : "left-1 bg-zinc-400"
          }`}
        />
      </button>
    </div>
  );
}

const PROFILE_THEME_OPTIONS = [
  { id: "default", label: "Default" },
  { id: "ember", label: "Ember" },
  { id: "forest", label: "Forest" },
  { id: "violet", label: "Violet" },
  { id: "ocean", label: "Ocean" },
  { id: "gold", label: "Gold" },
];

export function SettingsAppearanceSection({
  initial,
  profileTheme = "default",
  canUseProfileThemes = false,
  onToast,
}: {
  initial: UserPreferences;
  profileTheme?: string;
  canUseProfileThemes?: boolean;
  onToast: (message: string) => void;
}) {
  const [prefs, setPrefs] = useState<UserPreferences>(initial);
  const [theme, setTheme] = useState(profileTheme);
  const [themeSaving, setThemeSaving] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    applyPreferencesToDocument(prefs);
  }, [prefs]);

  const save = async (next: UserPreferences) => {
    setPrefs(next);
    applyPreferencesToDocument(next);
    setSaving(true);
    try {
      const result = await updateUserPreferences(next);
      if (!result.ok) {
        onToast(result.error ?? "Could not save preferences");
        return;
      }
      onToast("Appearance saved");
    } finally {
      setSaving(false);
    }
  };

  const patch = (partial: Partial<UserPreferences>) => {
    void save({ ...prefs, ...partial });
  };

  const saveProfileTheme = async (next: string) => {
    if (themeSaving) return;
    const previous = theme;
    setTheme(next);
    setThemeSaving(true);
    try {
      const result = await updateProfileTheme(next);
      if (result.error) {
        setTheme(previous);
        onToast(result.error);
        return;
      }
      onToast(next === "default" ? "Profile theme reset" : "Profile theme saved");
    } finally {
      setThemeSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold tracking-tight">Profile theme</h2>
            <p className="mt-1 text-[13px] text-[var(--muted)]">
              {canUseProfileThemes
                ? "Choose an accent theme for your profile header."
                : "Profile themes are included with Pro and Plus."}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {PROFILE_THEME_OPTIONS.map((option) => {
            const selected = theme === option.id;
            const locked = !canUseProfileThemes && option.id !== "default";
            return (
              <button
                key={option.id}
                type="button"
                disabled={themeSaving || locked}
                aria-pressed={selected}
                onClick={() => void saveProfileTheme(option.id)}
                className={
                  selected
                    ? "rounded-full bg-white px-4 py-2 text-[12.5px] font-extrabold text-zinc-950"
                    : "rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 py-2 text-[12.5px] font-bold text-zinc-200 disabled:opacity-40"
                }
              >
                {option.label}
                {locked ? " · Pro" : ""}
              </button>
            );
          })}
        </div>
      </section>
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold tracking-tight">Appearance</h2>
            <p className="mt-1 text-[13px] text-[var(--muted)]">
              Saved to your account and applied across De&apos;System. Dark theme is
              always on.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void save(DEFAULT_PREFERENCES)}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3.5 text-[12px] font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50"
          >
            <RotateCcw size={13} aria-hidden />
            Reset
          </button>
        </div>

        <div className="mt-3 divide-y divide-[var(--line)]">
          <div className="flex flex-wrap items-center gap-3 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">Text size</p>
              <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                Scale interface text between 90% and 115%.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <input
                type="range"
                min={90}
                max={115}
                step={5}
                value={prefs.textSize}
                aria-label="Text size"
                onChange={(event) =>
                  setPrefs((current) => ({
                    ...current,
                    textSize: Number(event.target.value),
                  }))
                }
                onPointerUp={(event) =>
                  patch({ textSize: Number(event.currentTarget.value) })
                }
                onKeyUp={(event) =>
                  patch({ textSize: Number(event.currentTarget.value) })
                }
                onBlur={(event) =>
                  patch({ textSize: Number(event.currentTarget.value) })
                }
                className="w-[140px] accent-white"
              />
              <span className="w-11 text-right text-[13px] font-bold tabular-nums">
                {prefs.textSize}%
              </span>
            </div>
          </div>

          <Toggle
            label="Reduce motion"
            desc="Turn off interface animations and transitions."
            checked={prefs.reduceMotion}
            onChange={(value) => patch({ reduceMotion: value })}
          />
          <Toggle
            label="Hover animation"
            desc="Allow icon and card hover motion when not reducing motion."
            checked={prefs.hoverSpin}
            onChange={(value) => patch({ hoverSpin: value })}
          />
          <Toggle
            label="High contrast"
            desc="Brighten muted text and borders for readability."
            checked={prefs.highContrast}
            onChange={(value) => patch({ highContrast: value })}
          />
        </div>
      </section>
    </div>
  );
}
