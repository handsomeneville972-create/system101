"use client";

import { useState, type ReactNode } from "react";
import {
  ChevronRight,
  Download,
  Lock,
  Plus,
  Search,
  Settings as GearIcon,
  X,
} from "lucide-react";
import { deleteAccount } from "@/lib/actions/account";
import { Honeycomb } from "@/components/ui/honeycomb";
import { OctIcon } from "@/components/shell/oct-icon";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import { GenderPicker } from "@/components/profile/GenderPicker";
import { parseGenderDisplay, type GenderDisplay } from "@/lib/gender";
import {
  buildSettingCategories,
  type SettingControl,
} from "./settingsControls";
import type {
  LegalKind,
  Settings,
  SettingValue,
} from "./settingsData";

export function SettingsView({
  mobileLogo,
  settings,
  updateSetting,
  showToast,
  onLegal,
  onGoApps,
  onEditProfile,
  onChangeAvatar,
  onChangeBanner,
  onGenderChange,
  myAppsCount,
  activeCategory,
  onCategoryChange,
  blockedList,
  mutedList,
  sessions,
  onBlockedChange,
  onMutedChange,
  onSessionsChange,
}: {
  mobileLogo: ReactNode;
  settings: Settings;
  updateSetting: (id: string, value: SettingValue, silent?: boolean) => void;
  showToast: (message: string) => void;
  onLegal: (kind: LegalKind) => void;
  onGoApps: () => void;
  onEditProfile: () => void;
  onChangeAvatar?: () => void;
  onChangeBanner?: () => void;
  onGenderChange?: (value: GenderDisplay) => void;
  myAppsCount: number;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  blockedList: string[];
  mutedList: string[];
  sessions: string[];
  onBlockedChange: (next: string[]) => void;
  onMutedChange: (next: string[]) => void;
  onSessionsChange: (next: string[]) => void;
}) {
  const active = activeCategory;
  const isMobile = useIsMobile();
  const [query, setQuery] = useState("");
  const [newInterest, setNewInterest] = useState("");
  const [confirmDanger, setConfirmDanger] = useState<
    null | "deactivate" | "delete"
  >(null);
  const [dangerBusy, setDangerBusy] = useState(false);

  const categories = buildSettingCategories(myAppsCount);
  const q = query.trim().toLowerCase();
  const visible = q
    ? categories
        .map((category) => ({
          ...category,
          controls: category.controls.filter(
            (control) =>
              category.name.toLowerCase().includes(q) ||
              control.label.toLowerCase().includes(q) ||
              (control.desc ?? "").toLowerCase().includes(q)
          ),
        }))
        .filter((category) => category.controls.length > 0)
    : categories.filter((category) => category.name === active);

  const runAction = (control: SettingControl) => {
    switch (control.action) {
      case "terms":
      case "privacy":
      case "copyright":
      case "about":
      case "help":
        onLegal(control.action);
        break;
      case "photo":
        if (control.id === "profilePicture") onChangeAvatar?.();
        else if (control.id === "banner") onChangeBanner?.();
        else showToast("Photo uploads are not available yet");
        break;
      case "editProfile":
        onEditProfile();
        break;
      case "apps":
        onGoApps();
        break;
      case "payout":
        showToast("Payout method: M-Pesa on file");
        break;
      case "password":
        showToast("Password change is not available yet");
        break;
      case "deactivate":
      case "delete":
        setConfirmDanger(control.action);
        break;
      case "cache":
        showToast("Cache cleared");
        break;
      case "download": {
        const blob = new Blob([JSON.stringify({ settings }, null, 2)], {
          type: "application/json",
        });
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
        showToast("Your data download started");
        break;
      }
      default:
        showToast(control.label);
    }
  };

  const addInterest = () => {
    const interests = Array.isArray(settings.interests)
      ? settings.interests
      : [];
    const value = newInterest.trim();
    if (!value) {
      showToast("Type an interest first");
      return;
    }
    if (interests.includes(value)) {
      showToast("That interest is already added");
      return;
    }
    updateSetting("interests", [...interests, value]);
    setNewInterest("");
  };

  const renderControl = (control: SettingControl) => {
    const labelBlock = (
      <div className="min-w-0 flex-1">
        <p
          className={`text-[15px] font-semibold leading-snug [overflow-wrap:anywhere] ${
            control.type === "danger" ? "text-red-400" : ""
          }`}
        >
          {control.label}
        </p>
        {control.desc ? (
          <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--muted)]">
            {control.desc}
          </p>
        ) : null}
      </div>
    );

    switch (control.type) {
      case "toggle": {
        const on = Boolean(settings[control.id]);
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="flex items-center gap-3 py-3.5"
          >
            {labelBlock}
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={control.label}
              data-setting-id={control.id}
              onClick={() => updateSetting(control.id, !on)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                on
                  ? "bg-white"
                  : "bg-[var(--surface-3)] ring-1 ring-[var(--line-strong)]"
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full transition-all ${
                  on ? "left-6 bg-zinc-950" : "left-1 bg-zinc-400"
                }`}
              />
            </button>
          </div>
        );
      }
      case "select":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="flex flex-wrap items-center gap-3 py-3.5"
          >
            {labelBlock}
            <select
              value={String(
                settings[control.id] ?? control.options?.[0] ?? ""
              )}
              aria-label={control.label}
              data-setting-id={control.id}
              onChange={(event) =>
                updateSetting(control.id, event.target.value)
              }
              className="max-w-full shrink-0 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3.5 py-2 text-[14px] font-semibold outline-none"
            >
              {control.options?.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        );
      case "segmented":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="flex flex-wrap items-center gap-3 py-3.5"
          >
            {labelBlock}
            <div
              className="flex shrink-0 rounded-full border border-[var(--line)] bg-black/40 p-1"
              role="group"
              aria-label={control.label}
            >
              {control.options?.map((option) => {
                const selected = settings[control.id] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    data-setting-id={control.id}
                    onClick={() => updateSetting(control.id, option)}
                    className={`rounded-full px-3 py-1.5 text-[13px] font-bold transition ${
                      selected
                        ? "bg-white text-zinc-950"
                        : "text-[var(--silver)] hover:text-white"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        );
      case "text":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="flex flex-wrap items-center gap-3 py-3.5"
          >
            {labelBlock}
            <input
              value={String(settings[control.id] ?? "")}
              aria-label={control.label}
              data-setting-id={control.id}
              onChange={(event) =>
                updateSetting(control.id, event.target.value, true)
              }
              onBlur={(event) =>
                updateSetting(control.id, event.currentTarget.value)
              }
              className="w-full min-w-0 shrink-0 rounded-full border border-[var(--line-strong)] bg-black/30 px-4 py-2 text-[14px] outline-none focus:border-zinc-400 sm:w-[240px]"
            />
          </div>
        );
      case "locked":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="flex items-center gap-3 py-3.5"
          >
            {labelBlock}
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3 py-1.5 text-[13px] font-bold text-[var(--silver)]">
              <Lock size={13} aria-hidden="true" />{" "}
              {control.id === "passThreshold" ? "80%" : "On"}
            </span>
          </div>
        );
      case "slider":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="flex flex-wrap items-center gap-3 py-3.5"
          >
            {labelBlock}
            <span className="flex shrink-0 items-center gap-2.5">
              <input
                type="range"
                min={90}
                max={115}
                step={5}
                value={Number(settings.textSize ?? 100)}
                aria-label="Text size"
                data-setting-id="textSize"
                onChange={(event) =>
                  updateSetting("textSize", Number(event.target.value), true)
                }
                onPointerUp={(event) =>
                  updateSetting(
                    "textSize",
                    Number(event.currentTarget.value)
                  )
                }
                onKeyUp={(event) =>
                  updateSetting(
                    "textSize",
                    Number(event.currentTarget.value)
                  )
                }
                className="w-[140px] accent-white"
              />
              <span className="w-11 text-[13px] font-bold">
                {Number(settings.textSize ?? 100)}%
              </span>
            </span>
          </div>
        );
      case "chips": {
        const interests: string[] = Array.isArray(settings.interests)
          ? settings.interests
          : [];
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="py-3.5"
          >
            {labelBlock}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {interests.map((interest) => (
                <span
                  key={interest}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white py-1.5 pl-3.5 pr-2 text-[13px] font-bold text-zinc-950"
                >
                  {interest}
                  <button
                    type="button"
                    aria-label={`Remove interest ${interest}`}
                    onClick={() =>
                      updateSetting(
                        "interests",
                        interests.filter((item) => item !== interest)
                      )
                    }
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/10 transition hover:bg-black/20"
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                </span>
              ))}
              {interests.length === 0 ? (
                <span className="text-[13px] text-[var(--muted)]">
                  No interests yet.
                </span>
              ) : null}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={newInterest}
                onChange={(event) => setNewInterest(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addInterest();
                  }
                }}
                placeholder="Add an interest"
                aria-label="Add an interest"
                className="min-w-0 flex-1 rounded-full border border-[var(--line-strong)] bg-black/30 px-4 py-2 text-[14px] outline-none focus:border-zinc-400"
              />
              <button
                type="button"
                onClick={addInterest}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
              >
                <Plus size={14} aria-hidden="true" /> Add
              </button>
            </div>
          </div>
        );
      }
      case "blocked":
      case "muted": {
        const list = control.type === "blocked" ? blockedList : mutedList;
        const setList =
          control.type === "blocked" ? onBlockedChange : onMutedChange;
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="py-3.5"
          >
            {labelBlock}
            {list.length > 0 ? (
              <ul className="mt-2 flex flex-col gap-2">
                {list.map((handle) => (
                  <li
                    key={handle}
                    className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5"
                  >
                    <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                      {handle}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setList(list.filter((item) => item !== handle));
                        showToast(
                          `${handle} ${
                            control.type === "blocked"
                              ? "unblocked"
                              : "unmuted"
                          }`
                        );
                      }}
                      className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
                    >
                      {control.type === "blocked" ? "Unblock" : "Unmute"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-[13px] text-[var(--muted)]">
                No {control.type} accounts.
              </p>
            )}
          </div>
        );
      }
      case "sessions":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="py-3.5"
          >
            {labelBlock}
            <ul className="mt-2 flex flex-col gap-2">
              {sessions.map((session) => (
                <li
                  key={session}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5"
                >
                  <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
                    {session}
                  </span>
                  {!session.startsWith("This device") ? (
                    <button
                      type="button"
                      onClick={() => {
                        onSessionsChange(
                          sessions.filter((item) => item !== session)
                        );
                        showToast("Session signed out");
                      }}
                      className="shrink-0 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3.5 py-1.5 text-[13px] font-bold text-[var(--silver)] transition hover:text-white"
                    >
                      Sign out
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        );
      case "storage":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="py-3.5"
          >
            {labelBlock}
            <div
              className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[var(--surface-3)]"
              role="progressbar"
              aria-valuenow={38}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={control.label}
            >
              <div className="h-full w-[38%] rounded-full bg-gradient-to-r from-zinc-400 to-white" />
            </div>
            <p className="mt-1.5 text-[12px] text-[var(--muted)]">
              38% of your De&apos;System storage used
            </p>
          </div>
        );
      case "button":
        return (
          <div
            key={control.id}
            data-setting-id={control.id}
            className="flex flex-wrap items-center gap-3 py-3.5"
          >
            {labelBlock}
            <button
              type="button"
              data-setting-id={control.id}
              onClick={() => runAction(control)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 py-2 text-[13px] font-bold text-zinc-100 transition hover:bg-zinc-700"
            >
              {control.action === "download" ? (
                <Download size={14} aria-hidden="true" />
              ) : null}{" "}
              {control.label}
            </button>
          </div>
        );
      default:
        return (
          <button
            key={control.id}
            type="button"
            data-setting-id={control.id}
            onClick={() => runAction(control)}
            className="flex w-full items-center gap-3 py-3.5 text-left transition hover:opacity-80"
          >
            {labelBlock}
            <ChevronRight
              size={16}
              className="shrink-0 text-[var(--muted)]"
              aria-hidden="true"
            />
          </button>
        );
    }
  };

  return (
    <main className="mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1080px] flex-1 flex-col pb-4 pt-4 lg:py-5">
      <header className="z-30 shrink-0 bg-black/85 pb-3 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-3 px-1">
          {mobileLogo}
          <span className="spin-hover inline-flex">
            <OctIcon size={42}>
              <GearIcon size={21} aria-hidden="true" />
            </OctIcon>
          </span>
          <div className="min-w-0">
            <h1 className="text-[26px] font-bold leading-tight tracking-tight">
              Settings
            </h1>
            <p className="text-[13px] text-[var(--muted)]">
              {String(settings.displayName ?? "")} · @
              {String(settings.username ?? "").replace(/^@/, "")}
            </p>
          </div>
          <label className="order-3 flex w-full min-w-0 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5 sm:order-none sm:ml-2 sm:w-auto sm:max-w-[380px] sm:flex-1">
            <Search size={16} className="shrink-0 text-[var(--muted)]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search settings"
              aria-label="Search settings"
              className="w-full min-w-0 bg-transparent text-[14px] outline-none"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear settings search"
                onClick={() => setQuery("")}
                className="shrink-0 text-[var(--muted)] hover:text-white"
              >
                <X size={15} aria-hidden="true" />
              </button>
            ) : null}
          </label>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-5">
        <aside
          aria-label="Settings categories"
          className="hidden w-[220px] shrink-0 overflow-y-auto overscroll-contain pr-1 md:block"
        >
          <nav className="flex flex-col gap-1 pb-6">
            {categories.map((category) => {
              const selected = !q && active === category.name;
              return (
                <button
                  key={category.name}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  aria-pressed={selected}
                  onClick={() => {
                    onCategoryChange(category.name);
                    setQuery("");
                  }}
                  className={`rounded-full px-4 py-2.5 text-left text-[14px] font-semibold transition ${
                    selected
                      ? "bg-white text-zinc-950"
                      : "text-zinc-200 hover:bg-[var(--surface-3)]"
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div
            className="no-scrollbar -mx-1 flex shrink-0 gap-1.5 overflow-x-auto px-1 pb-3 md:hidden"
            role="group"
            aria-label="Settings categories"
          >
            {categories.map((category) => {
              const selected = !q && active === category.name;
              return (
                <button
                  key={category.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onCategoryChange(category.name);
                    setQuery("");
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${
                    selected
                      ? "bg-white text-zinc-950"
                      : "border border-[var(--line-strong)] bg-[var(--surface-3)] text-[var(--silver)]"
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>

          <div className="settings-panel-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            {confirmDanger ? (
              <div
                className="card mb-4 border-red-400/40 p-4"
                role="alertdialog"
                aria-label={
                  confirmDanger === "delete"
                    ? "Delete account"
                    : "Deactivate account"
                }
              >
                <p className="text-[15px] font-bold text-red-300">
                  {confirmDanger === "delete"
                    ? "Delete your account?"
                    : "Deactivate your account?"}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--silver)]">
                  {confirmDanger === "delete"
                    ? "This permanently removes your profile, content, and saved files. Groups you lead are handed to their most active member and announced. This cannot be undone."
                    : "Your profile is hidden from the network until you sign back in."}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={dangerBusy}
                    onClick={() => setConfirmDanger(null)}
                    className="rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 py-2 text-[13px] font-bold transition hover:bg-zinc-700 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={dangerBusy}
                    onClick={async () => {
                      const kind = confirmDanger;
                      if (kind === "delete") {
                        setDangerBusy(true);
                        const result = await deleteAccount().catch(() => ({
                          ok: false,
                          error: "Could not delete your account. Try again.",
                        }));
                        if (!result?.ok) {
                          setDangerBusy(false);
                          showToast(result?.error ?? "Could not delete your account.");
                        }
                        return;
                      }
                      setConfirmDanger(null);
                      showToast("Account deactivation is not available yet");
                    }}
                    className="rounded-full bg-red-500 px-4 py-2 text-[13px] font-bold text-white transition hover:bg-red-400 disabled:opacity-50"
                  >
                    {dangerBusy
                      ? "Deleting…"
                      : confirmDanger === "delete"
                        ? "Delete account"
                        : "Deactivate"}
                  </button>
                </div>
              </div>
            ) : null}

            {visible.length > 0 ? (
              <div className="flex flex-col gap-4 pb-6">
                {visible.map((category) => (
                  <section
                    key={category.name}
                    className="card relative overflow-hidden px-5 py-2"
                    aria-label={`${category.name} settings`}
                  >
                    <Honeycomb
                      cell={34}
                      className="settings-corner-tr pointer-events-none -right-4 -top-8 h-[280px] w-[280px] opacity-70"
                    />
                    <Honeycomb
                      cell={34}
                      className="settings-corner-bl pointer-events-none -bottom-8 -left-4 h-[280px] w-[300px] opacity-50"
                    />
                    <div className="relative z-10">
                      <h2 className="border-b border-[var(--line)] py-3.5 text-[17px] font-bold tracking-tight">
                        {category.name}
                      </h2>
                      {isMobile && category.name === "Profile" ? (
                        <div className="border-b border-[var(--line)] py-3.5">
                          <p className="text-[15px] font-semibold leading-snug text-white">
                            Gender
                          </p>
                          <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--muted)]">
                            Shown as an icon next to Network on your profile.
                            Choose Prefer not to say to show a circle instead.
                          </p>
                          <GenderPicker
                            value={parseGenderDisplay(settings.genderDisplay)}
                            onChange={(value) => onGenderChange?.(value)}
                          />
                        </div>
                      ) : null}
                      <div className="divide-y divide-[var(--line)]">
                        {category.controls.map(renderControl)}
                      </div>
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <p className="card px-5 py-8 text-center text-[14px] text-[var(--silver)]">
                No settings match &quot;{query.trim()}&quot;.
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default SettingsView;
