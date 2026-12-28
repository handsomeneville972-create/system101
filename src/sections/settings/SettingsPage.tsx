"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { updateGenderDisplay, updateOwnProfile } from "@/lib/actions/profile";
import { parseGenderDisplay, type GenderDisplay } from "@/lib/gender";
import {
  AccountActionsInline,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { DesktopSidebar } from "@/components/navigation/DesktopSidebar";
import { CreatePostDialog } from "@/components/navigation/CreatePostDialog";
import { ProfileMediaInput, useProfileMedia } from "@/components/profile/profile-media";
import { Sheet } from "@/components/ui/sheet";
import {
  omitSeenSections,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { SettingsView } from "./SettingsView";
import {
  EditProfileSheet,
  LegalSheet,
} from "./SettingsSheets";
import { SettingsMobileDrawer } from "./SettingsSidebar";
import {
  DEFAULT_BLOCKED_ACCOUNTS,
  DEFAULT_MUTED_ACCOUNTS,
  DEFAULT_SESSIONS,
  SETTINGS_LOGO,
  createDefaultSettings,
  type LegalKind,
  type Settings,
  type SettingsViewName,
  type SettingValue,
  type SheetKind,
} from "./settingsData";

export type {
  LegalKind,
  Settings,
  SettingsViewName,
  SettingValue,
  SheetKind,
};

export type SettingsPageProps = {
  logoUrl?: string;
  ownAvatar?: string;
  onNavigate?: (view: SettingsViewName) => void;
  badges?: Partial<Record<SettingsViewName, number>>;
  myAppsCount?: number;
  /** Initial category; defaults to Account. */
  focusCategory?: string;
  /** Optional real backend persistence hook (e.g. records API). */
  onPersistSettings?: (settings: Settings) => Promise<void> | void;
  /** Optional localStorage key override for preview persistence. */
  storageKey?: string;
  /** Signed-in member id for per-user sidebar badge state. */
  userId?: string;
  accounts?: AccountMenuAccount[];
  viewer?: {
    id: string;
    email: string | null;
    name: string;
    username: string;
    handle: string;
    avatarUrl: string | null;
    bannerUrl: string | null;
    bio: string;
    category: string;
    genderDisplay?: GenderDisplay;
  };
};

const LEGAL_KINDS: LegalKind[] = [
  "terms",
  "privacy",
  "about",
  "help",
  "copyright",
];

export default function SettingsPage({
  logoUrl = SETTINGS_LOGO,
  ownAvatar,
  onNavigate,
  badges,
  myAppsCount = 0,
  focusCategory,
  onPersistSettings,
  storageKey = "ds.settings.reference.v1",
  userId,
  accounts,
  viewer,
}: SettingsPageProps) {
  const router = useRouter();
  const displayAvatar = ownAvatar ?? viewer?.avatarUrl ?? null;
  const currentAccount: AccountMenuAccount = {
    userId: userId ?? viewer?.id ?? "",
    name: viewer?.name ?? "Member",
    handle: viewer?.handle || (viewer?.username ? `@${viewer.username}` : ""),
    email: viewer?.email ?? null,
    avatarUrl: displayAvatar,
    isCurrent: true,
  };
  const accountOptions = accounts?.length ? accounts : [currentAccount];
  const seenSections = useSeenSidebarSections(userId);
  const sidebarBadges = omitSeenSections(badges ?? {}, seenSections);
  const [expanded] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [settingsCategory, setSettingsCategory] = useState(
    focusCategory ?? "Account"
  );
  const [settings, setSettings] = useState<Settings>(() => {
    const base = createDefaultSettings();
    if (!viewer) return base;
    return {
      ...base,
      displayName: viewer.name,
      username: viewer.username,
      email: viewer.email ?? "",
      phone: "",
      accountCategory: viewer.category,
      category: viewer.category,
      bio: viewer.bio,
      developerName: viewer.name,
      genderDisplay: parseGenderDisplay(viewer.genderDisplay),
    };
  });
  const [signedOut, setSignedOut] = useState(false);
  const [blockedList, setBlockedList] = useState<string[]>(() => [
    ...DEFAULT_BLOCKED_ACCOUNTS,
  ]);
  const [mutedList, setMutedList] = useState<string[]>(() => [
    ...DEFAULT_MUTED_ACCOUNTS,
  ]);
  const [sessions, setSessions] = useState<string[]>(() => [
    ...DEFAULT_SESSIONS,
  ]);

  const settingsRef = useRef(settings);
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);
  const avatarMedia = useProfileMedia("avatar", showToast);
  const bannerMedia = useProfileMedia("banner", showToast);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Restore persisted preview settings / lists after mount.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            settings?: Record<string, unknown>;
          };
          if (parsed?.settings && typeof parsed.settings === "object") {
            const merged = createDefaultSettings();
            for (const [key, value] of Object.entries(parsed.settings)) {
              if (value !== undefined) {
                (merged as Record<string, unknown>)[key] = value;
              }
            }
            if (!Array.isArray(merged.interests)) {
              merged.interests = [
                ...(createDefaultSettings().interests as string[]),
              ];
            }
            if (viewer) {
              merged.displayName = viewer.name;
              merged.username = viewer.username;
              merged.email = viewer.email ?? "";
              merged.phone = "";
              merged.accountCategory = viewer.category;
              merged.category = viewer.category;
              merged.bio = viewer.bio;
              merged.developerName = viewer.name;
              merged.genderDisplay = parseGenderDisplay(viewer.genderDisplay);
            }
            settingsRef.current = merged;
            setSettings(merged);
            // The desktop sidebar is permanent and never collapses.
          }
        }
        const blocked = window.localStorage.getItem(`${storageKey}.blocked`);
        if (blocked) {
          const parsed: unknown = JSON.parse(blocked);
          if (Array.isArray(parsed)) setBlockedList(parsed.map(String));
        }
        const muted = window.localStorage.getItem(`${storageKey}.muted`);
        if (muted) {
          const parsed: unknown = JSON.parse(muted);
          if (Array.isArray(parsed)) setMutedList(parsed.map(String));
        }
        const storedSessions = window.localStorage.getItem(
          `${storageKey}.sessions`
        );
        if (storedSessions) {
          const parsed: unknown = JSON.parse(storedSessions);
          if (Array.isArray(parsed)) setSessions(parsed.map(String));
        }
      } catch {
        // Storage unavailable: keep defaults.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey, viewer]);

  // Live display settings: reduce motion, hover spin, high contrast, text size.
  useEffect(() => {
    const root = document.documentElement;
    const previousFontSize = root.style.fontSize;
    root.classList.toggle("reduce-motion", Boolean(settings.reduceMotion));
    root.classList.toggle("no-spin", !settings.hoverSpin);
    root.classList.toggle("high-contrast", Boolean(settings.highContrast));
    root.style.fontSize = `${Number(settings.textSize ?? 100)}%`;
    return () => {
      root.classList.remove("reduce-motion", "no-spin", "high-contrast");
      root.style.fontSize = previousFontSize;
    };
  }, [
    settings.reduceMotion,
    settings.hoverSpin,
    settings.highContrast,
    settings.textSize,
  ]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSheet(null);
        setDrawer(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const persistSettings = useCallback(
    async (next: Settings, quiet = false) => {
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ settings: next })
        );
      } catch {
        // Storage unavailable: still attempt the optional backend.
      }
      if (onPersistSettings) {
        try {
          await onPersistSettings(next);
          if (!quiet) showToast("Saved");
          return;
        } catch {
          if (!quiet) {
            showToast("Saved here — saving is unavailable in this preview");
          }
          return;
        }
      }
      if (!quiet) {
        showToast("Saved here — saving is unavailable in this preview");
      }
    },
    [onPersistSettings, showToast, storageKey]
  );

  const updateSettings = (
    patch: Record<string, SettingValue>,
    silent = false,
    quiet = false
  ) => {
    const next: Settings = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    if (patch.sidebarDefault !== undefined) {
      // The desktop sidebar is permanent and never collapses.
    }
    if (!silent) void persistSettings(next, quiet);
  };

  const updateSetting = (id: string, value: SettingValue, silent = false) => {
    updateSettings({ [id]: value }, silent);
  };

  const saveGender = async (value: GenderDisplay) => {
    const previous = parseGenderDisplay(settingsRef.current.genderDisplay);
    if (previous === value) return;
    updateSettings({ genderDisplay: value }, true, true);
    const result = await updateGenderDisplay(value);
    if (result.error) {
      updateSettings({ genderDisplay: previous }, true, true);
      showToast(result.error);
      return;
    }
    showToast("Gender updated");
    router.refresh();
  };

  const setBlocked = (next: string[]) => {
    setBlockedList(next);
    try {
      window.localStorage.setItem(
        `${storageKey}.blocked`,
        JSON.stringify(next)
      );
    } catch {
      // ignore
    }
  };
  const setMuted = (next: string[]) => {
    setMutedList(next);
    try {
      window.localStorage.setItem(`${storageKey}.muted`, JSON.stringify(next));
    } catch {
      // ignore
    }
  };
  const setSessionList = (next: string[]) => {
    setSessions(next);
    try {
      window.localStorage.setItem(
        `${storageKey}.sessions`,
        JSON.stringify(next)
      );
    } catch {
      // ignore
    }
  };

  const navigate = (view: SettingsViewName) => {
    setDrawer(false);
    onNavigate?.(view);
  };

  const openLegal = (kind: LegalKind) => {
    setDrawer(false);
    setSheet(kind);
  };

  const openAccount = () => {
    setDrawer(false);
    setSheet("account");
  };

  const toastNode = toast ? (
    <div
      role="status"
      aria-live="polite"
      className="toast-in fixed bottom-6 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-[var(--line-strong)] bg-[#1d1d21] px-5 py-2.5 text-center text-[14px] font-semibold text-white shadow-2xl"
    >
      {toast}
    </div>
  ) : null;

  if (signedOut) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[var(--bg)] px-6 text-center text-[var(--text)]">
        {/* Local reference logo asset; not a fit for next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt="De'System"
          draggable={false}
          className="h-28 w-28 object-cover mix-blend-screen"
        />
        <h1 className="mt-6 text-[28px] font-bold tracking-tight">
          You are signed out
        </h1>
        <p className="mt-2 max-w-[340px] text-[14px] leading-relaxed text-[var(--silver)]">
          Your signals stay in the web. Sign back in to pick up where you left
          off.
        </p>
        <button
          type="button"
          onClick={() => {
            setSignedOut(false);
            onNavigate?.("home");
          }}
          className="mt-6 rounded-full bg-white px-7 py-3 text-[15px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          Sign back in
        </button>
        {toastNode}
      </div>
    );
  }

  const mobileLogo = (
    <button
      type="button"
      onClick={() => setDrawer(true)}
      aria-label="Open menu"
      className="shrink-0 md:hidden"
    >
      {/* Local reference logo asset; not a fit for next/image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoUrl}
        alt="De'System"
        draggable={false}
        className="h-10 w-10 rounded-lg object-cover mix-blend-screen"
      />
    </button>
  );

  const hasLegalSheet = sheet !== null && LEGAL_KINDS.includes(sheet as LegalKind);

  return (
    <div
      data-safe-area-inset-root
      onDragStart={(event) => event.preventDefault()}
      className={`settings-shell h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--text)] md:pl-[248px] ${
        settings.reduceMotion ? "reduce-motion" : ""
      } ${settings.hoverSpin ? "" : "no-spin"} ${
        settings.highContrast ? "high-contrast" : ""
      }`}
      style={{
        boxSizing: "border-box",
        paddingTop: "env(safe-area-inset-top, 0px)",
      }}
    >
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(720px 420px at 55% -10%, rgba(255,255,255,.07), transparent 65%), radial-gradient(560px 380px at 0% 110%, rgba(255,255,255,.04), transparent 60%)",
        }}
      />

      <div
        className={`relative mx-auto flex h-full min-h-0 w-full flex-col px-3 transition-[max-width] duration-300 sm:px-5 md:flex-row md:gap-4 lg:gap-6 ${
          expanded ? "max-w-[1460px]" : "max-w-[1580px]"
        }`}
      >
        <DesktopSidebar
          user={{
            name: currentAccount.name,
            handle:
              currentAccount.handle ||
              `@${(currentAccount.email?.split("@")[0] ?? "member").toLowerCase()}`,
            avatarUrl: displayAvatar,
          }}
          userId={currentAccount.userId}
          email={currentAccount.email}
          accounts={accountOptions}
          unreadMessages={badges?.messages ?? 0}
          unreadNotifications={badges?.notifications ?? 0}
        />

        <SettingsView
          mobileLogo={mobileLogo}
          settings={settings}
          updateSetting={updateSetting}
          showToast={showToast}
          onLegal={openLegal}
          onGoApps={() => navigate("apps")}
          onEditProfile={() => setSheet("editProfile")}
          onChangeAvatar={avatarMedia.openPicker}
          onChangeBanner={bannerMedia.openPicker}
          onGenderChange={(value) => void saveGender(value)}
          myAppsCount={myAppsCount}
          activeCategory={settingsCategory}
          onCategoryChange={setSettingsCategory}
          blockedList={blockedList}
          mutedList={mutedList}
          sessions={sessions}
          onBlockedChange={setBlocked}
          onMutedChange={setMuted}
          onSessionsChange={setSessionList}
        />
      </div>

      <SettingsMobileDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        badges={sidebarBadges}
        logoUrl={logoUrl}
        ownAvatar={displayAvatar}
        ownName={viewer?.name}
        onNavigate={navigate}
        onSettingsClick={() => setSettingsCategory("Account")}
        onAccount={openAccount}
        onLegal={openLegal}
      />

      {hasLegalSheet ? (
        <LegalSheet
          kind={sheet as LegalKind}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {sheet === "account" ? (
        <Sheet title="Account" onClose={() => setSheet(null)}>
          <AccountActionsInline
            current={currentAccount}
            accounts={accountOptions}
            onDone={() => setSheet(null)}
          />
        </Sheet>
      ) : null}

      {sheet === "editProfile" ? (
        <EditProfileSheet
          settings={settings}
          onClose={() => setSheet(null)}
          onChangeAvatar={avatarMedia.openPicker}
          onChangeBanner={bannerMedia.openPicker}
          genderDisplay={parseGenderDisplay(settings.genderDisplay)}
          onGenderChange={(value) => void saveGender(value)}
          onSave={async (patch) => {
            const result = await updateOwnProfile({
              displayName: String(patch.displayName ?? settings.displayName ?? ""),
              username: String(patch.username ?? settings.username ?? "").replace(/^@+/, ""),
              category: String(patch.category ?? settings.category ?? ""),
              bio: String(patch.bio ?? settings.bio ?? ""),
            });
            if (result.error) return result.error;
            updateSettings(patch, true, true);
            showToast("Profile updated");
            router.refresh();
            setSheet(null);
            return null;
          }}
        />
      ) : null}

      <ProfileMediaInput kind="avatar" inputRef={avatarMedia.inputRef} onChange={avatarMedia.handleInput} />
      <ProfileMediaInput kind="banner" inputRef={bannerMedia.inputRef} onChange={bannerMedia.handleInput} />
      <CreatePostDialog
        viewer={{
          id: currentAccount.userId,
          name: currentAccount.name,
          handle:
            currentAccount.handle ||
            `@${(currentAccount.email?.split("@")[0] ?? "member").toLowerCase()}`,
          avatarUrl: displayAvatar,
        }}
      />
      {toastNode}
    </div>
  );
}

export { SettingsPage };
