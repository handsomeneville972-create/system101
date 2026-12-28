"use client";

import { useState } from "react";
import { Camera, ChevronRight } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { OctIcon } from "@/components/shell/oct-icon";
import { GenderPicker } from "@/components/profile/GenderPicker";
import { parseGenderDisplay, type GenderDisplay } from "@/lib/gender";
import {
  PROFILE_CATEGORIES,
  type LegalKind,
  type Settings,
  type SettingValue,
} from "./settingsData";

/* ------------------------------- legal sheets ------------------------------ */

export const LEGAL_CONTENT: Record<
  LegalKind,
  { title: string; body: string[] }
> = {
  terms: {
    title: "Terms",
    body: [
      "De'System is a network for sharing ideas: posts, Signals pushed to a group for voting, books on Shelf, and apps uploaded by community members.",
      "You are responsible for what you post. A signal passes to the Signals showcase when at least 80% of the votes in its group are for it. Do not post spam, impersonate other members, or share content you do not have the right to share.",
      "Groups set their own norms. De'System may remove content or accounts that break these terms, and may update these terms as the network grows. Continued use after an update means you accept the new terms.",
    ],
  },
  privacy: {
    title: "Privacy",
    body: [
      "Your profile, posts, and passed signals are visible according to the visibility choices in Settings. You control who can message you, who can add you to groups, and whether you appear in Guilds and Suggested to network.",
      "Settings such as activity status (the green web), read receipts, and typing indicators can be turned off at any time in Settings under Privacy and Safety and Messages.",
      "We do not sell your personal information. Data you save in De'System — posts, messages, apps, and settings — is stored so the network can show it back to you and the people you share it with.",
    ],
  },
  about: {
    title: "About",
    body: [
      "De'System is one web of connected projects: Home, Profile, Guilds, Signals, Group Chat, Messages, Shelf, and Apps.",
      "The idea is simple — small signals, checked in the open by a trusted network, ship stronger than big launches nobody can inspect.",
    ],
  },
  help: {
    title: "Help",
    body: [
      "Create a Signal from the Home composer or the Signals page, push it to one group, and it is pinned in that Group Chat for voting. At an 80% pass rate it joins the Signals showcase.",
      "Find groups by interest in Guilds, message people from Online members or your Network sheet, and upload community apps from Apps or your profile.",
      "Everything about your account — privacy, notifications, display, and more — lives in Settings at the bottom of the sidebar.",
    ],
  },
  copyright: {
    title: "Copyright",
    body: [
      "© 2026 De'System. The De'System name, percent mark, and octagon web design belong to De'System.",
      "Books on Shelf and apps in the Apps directory belong to their authors and uploaders. Report content you believe infringes your rights from the menu on any post or signal.",
    ],
  },
};

export function LegalSheet({
  kind,
  onClose,
}: {
  kind: LegalKind;
  onClose: () => void;
}) {
  const content = LEGAL_CONTENT[kind];
  return (
    <Sheet title={content.title} onClose={onClose}>
      <div className="flex flex-col gap-3.5">
        {content.body.map((paragraph, index) => (
          <p
            key={index}
            className="text-[15px] leading-relaxed text-zinc-200"
          >
            {paragraph}
          </p>
        ))}
        <p className="pt-1 text-[12px] text-[var(--muted)]">
          © 2026 De&apos;System
        </p>
      </div>
    </Sheet>
  );
}

/* ------------------------------- edit profile ------------------------------ */

export function EditProfileSheet({
  settings,
  onClose,
  onSave,
  onChangeAvatar,
  onChangeBanner,
  genderDisplay,
  onGenderChange,
}: {
  settings: Settings;
  onClose: () => void;
  onSave: (patch: Record<string, SettingValue>) => Promise<string | null | void> | string | null | void;
  onChangeAvatar?: () => void;
  onChangeBanner?: () => void;
  genderDisplay?: GenderDisplay;
  onGenderChange?: (value: GenderDisplay) => void;
}) {
  const [name, setName] = useState(String(settings.displayName ?? ""));
  const [handle, setHandle] = useState(String(settings.username ?? ""));
  const [category, setCategory] = useState(String(settings.category ?? "Builder"));
  const [bio, setBio] = useState(String(settings.bio ?? ""));
  const [errors, setErrors] = useState<{ name?: string; handle?: string }>({});
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const field =
    "w-full rounded-2xl border border-[var(--line)] bg-black/30 px-4 py-3 text-[15px] outline-none transition focus:border-[var(--line-strong)]";

  const save = async () => {
    if (pending) return;
    const nextErrors: { name?: string; handle?: string } = {};
    if (!name.trim()) nextErrors.name = "Your name cannot be empty.";
    if (!handle.trim()) nextErrors.handle = "Your handle cannot be empty.";
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.handle) return;
    setPending(true);
    setSaveError(null);
    try {
      const result = await onSave({
        displayName: name.trim(),
        username: handle.trim().replace(/^@/, ""),
        category,
        accountCategory: category,
        bio: bio.trim(),
      });
      if (typeof result === "string" && result) setSaveError(result);
    } catch {
      setSaveError("Could not save your profile.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Sheet title="Edit profile" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {(
          [
            ["Change profile picture", "Octagon avatar on your profile"],
            ["Change banner", "Honeycomb banner behind your profile"],
          ] as const
        ).map(([label, desc]) => (
          <button
            key={label}
            type="button"
            onClick={() => label === "Change profile picture" ? onChangeAvatar?.() : onChangeBanner?.()}
            className="flex w-full items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3 text-left transition hover:bg-[var(--surface-3)]"
          >
            <span className="spin-hover inline-flex">
              <OctIcon size={38}>
                <Camera size={17} />
              </OctIcon>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold leading-tight">
                {label}
              </span>
              <span className="block text-[13px] text-[var(--muted)]">
                {desc}
              </span>
            </span>
            <ChevronRight
              size={16}
              className="shrink-0 text-[var(--muted)]"
              aria-hidden="true"
            />
          </button>
        ))}

        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-[var(--silver)]">
            Name
          </span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label="Name"
            className={field}
          />
        </label>
        {errors.name ? (
          <p className="text-[13px] font-semibold text-red-300" role="alert">
            {errors.name}
          </p>
        ) : null}

        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-[var(--silver)]">
            Handle
          </span>
          <input
            value={handle}
            onChange={(event) => setHandle(event.target.value)}
            aria-label="Handle"
            className={field}
          />
        </label>
        {errors.handle ? (
          <p className="text-[13px] font-semibold text-red-300" role="alert">
            {errors.handle}
          </p>
        ) : null}

        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-[var(--silver)]">
            Category
          </span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Category"
            className={field}
          >
            {PROFILE_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-[var(--silver)]">
            Bio
          </span>
          <textarea
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={3}
            aria-label="Bio"
            className={`${field} resize-none`}
          />
        </label>

        {onGenderChange ? (
          <section
            className="dp-settings-gender dp-gender-scope hidden border-t border-[var(--line)] pt-4 md:block"
            aria-label="Gender"
          >
            <p className="text-[15px] font-bold text-white">Gender</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
              Shown as an icon next to Network on your profile. Choose Prefer
              not to say to show a circle instead.
            </p>
            <GenderPicker
              value={parseGenderDisplay(genderDisplay)}
              onChange={onGenderChange}
            />
          </section>
        ) : null}

        {saveError ? (
          <p className="text-[13px] font-semibold text-red-300" role="alert">
            {saveError}
          </p>
        ) : null}

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] py-3 text-[15px] font-bold text-zinc-100 transition hover:bg-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={pending}
            className="flex-1 rounded-full bg-white py-3 text-[15px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
          >
            {pending ? "Saving?" : "Save"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
