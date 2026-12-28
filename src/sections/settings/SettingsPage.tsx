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
import type { AdCampaignRecord } from "@/lib/app-ads";
import type { Earnings, PayoutAccount } from "@/lib/payout-types";
import type {
  PaymentHistoryItem,
  PaymentMethodItem,
  UserPreferences,
} from "@/lib/settings-types";
import { SettingsView, type SettingsViewer } from "./SettingsView";
import { EditProfileSheet, LegalSheet } from "./SettingsSheets";
import { SettingsMobileDrawer } from "./SettingsSidebar";
import {
  SETTINGS_SECTIONS,
  SETTINGS_LOGO,
  createDefaultSettings,
  type LegalKind,
  type Settings,
  type SettingsSectionName,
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
  focusCategory?: string;
  userId?: string;
  accounts?: AccountMenuAccount[];
  viewer?: SettingsViewer;
  preferences: UserPreferences;
  paymentMethods: PaymentMethodItem[];
  payments: PaymentHistoryItem[];
  cardSetupAmountCents: number;
  payoutAccount: PayoutAccount | null;
  earnings: Earnings | null;
  minimumCents: number;
  campaigns: AdCampaignRecord[];
};

const LEGAL_KINDS: LegalKind[] = [
  "terms",
  "privacy",
  "about",
  "help",
  "copyright",
];

const TAB_TO_SECTION: Record<string, SettingsSectionName> = {
  account: "Account",
  profile: "Account",
  payments: "Payments",
  card: "Payments",
  payouts: "Payouts",
  shelf: "Payouts",
  ads: "Ads",
  security: "Security",
  appearance: "Appearance",
  data: "Data & Legal",
  legal: "Data & Legal",
};

function isSectionName(value: string): value is SettingsSectionName {
  return SETTINGS_SECTIONS.some((section) => section.name === value);
}

export default function SettingsPage({
  logoUrl = SETTINGS_LOGO,
  ownAvatar,
  onNavigate,
  badges,
  focusCategory,
  userId,
  accounts,
  viewer,
  preferences,
  paymentMethods,
  payments,
  cardSetupAmountCents,
  payoutAccount,
  earnings,
  minimumCents,
  campaigns,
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
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [activeSection, setActiveSection] = useState<SettingsSectionName>(() =>
    focusCategory && isSectionName(focusCategory) ? focusCategory : "Account"
  );
  const [settings, setSettings] = useState<Settings>(() => {
    const base = createDefaultSettings();
    if (!viewer) return base;
    return {
      ...base,
      displayName: viewer.name,
      username: viewer.username,
      email: viewer.email ?? "",
      accountCategory: viewer.category,
      category: viewer.category,
      bio: viewer.bio,
      developerName: viewer.name,
      genderDisplay: parseGenderDisplay(viewer.genderDisplay),
    };
  });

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

  // Deep links from checkout callbacks and legacy tab query values.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const tab = (params.get("tab") ?? "").toLowerCase();
      if (tab && TAB_TO_SECTION[tab]) {
        setActiveSection(TAB_TO_SECTION[tab]);
      }
      const card = params.get("card");
      if (card === "added") showToast("Card added");
      else if (card === "failed") showToast("Card setup was not completed");
      if (params.get("extended") === "1") showToast("Campaign period extended");
      if (tab || card || params.get("extended")) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [showToast]);

  // Keep local form state in sync after server refreshes.
  useEffect(() => {
    if (!viewer) return;
    setSettings((current) => {
      const next: Settings = {
        ...current,
        displayName: viewer.name,
        username: viewer.username,
        email: viewer.email ?? "",
        accountCategory: viewer.category,
        category: viewer.category,
        bio: viewer.bio,
        developerName: viewer.name,
      };
      if (
        current.displayName === next.displayName &&
        current.username === next.username &&
        current.email === next.email &&
        current.accountCategory === next.accountCategory &&
        current.category === next.category &&
        current.bio === next.bio &&
        current.developerName === next.developerName
      ) {
        return current;
      }
      settingsRef.current = next;
      return next;
    });
  }, [viewer]);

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

  const updateSettings = (
    patch: Record<string, SettingValue>,
    silent = true
  ) => {
    const next: Settings = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    if (!silent) showToast("Saved");
  };

  const saveGender = async (value: GenderDisplay) => {
    const previous = parseGenderDisplay(settingsRef.current.genderDisplay);
    if (previous === value) return;
    updateSettings({ genderDisplay: value }, true);
    const result = await updateGenderDisplay(value);
    if (result.error) {
      updateSettings({ genderDisplay: previous }, true);
      showToast(result.error);
      return;
    }
    showToast("Gender updated");
    router.refresh();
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

  const hasLegalSheet =
    sheet !== null && LEGAL_KINDS.includes(sheet as LegalKind);
  const profileGender = parseGenderDisplay(settings.genderDisplay);
  const viewViewer: SettingsViewer = {
    id: viewer?.id ?? currentAccount.userId,
    email: viewer?.email ?? currentAccount.email,
    name: String(settings.displayName || viewer?.name || currentAccount.name),
    username: String(settings.username || viewer?.username || ""),
    handle: viewer?.handle || currentAccount.handle,
    avatarUrl: displayAvatar,
    bannerUrl: viewer?.bannerUrl ?? null,
    bio: String(settings.bio || ""),
    category: String(settings.category || viewer?.category || "Builder"),
    genderDisplay: profileGender,
  };

  return (
    <div
      data-safe-area-inset-root
      onDragStart={(event) => event.preventDefault()}
      className="settings-shell h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--text)] md:pl-[248px]"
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

      <div className="relative mx-auto flex h-full min-h-0 w-full max-w-[1460px] flex-col px-3 transition-[max-width] duration-300 sm:px-5 md:flex-row md:gap-4 lg:gap-6">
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
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          viewer={viewViewer}
          genderDisplay={profileGender}
          onEditProfile={() => setSheet("editProfile")}
          onChangeAvatar={avatarMedia.openPicker}
          onChangeBanner={bannerMedia.openPicker}
          onRemoveAvatar={() => void avatarMedia.remove()}
          onRemoveBanner={() => void bannerMedia.remove()}
          onOpenAccount={openAccount}
          onGenderChange={(value) => void saveGender(value)}
          paymentMethods={paymentMethods}
          payments={payments}
          cardSetupAmountCents={cardSetupAmountCents}
          payoutAccount={payoutAccount}
          earnings={earnings}
          minimumCents={minimumCents}
          campaigns={campaigns}
          preferences={preferences}
          onLegal={openLegal}
          onToast={showToast}
        />
      </div>

      <SettingsMobileDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        badges={badges}
        logoUrl={logoUrl}
        onNavigate={navigate}
        onSettingsClick={() => setActiveSection("Account")}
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
          onSave={async (patch) => {
            const result = await updateOwnProfile({
              displayName: String(patch.displayName ?? settings.displayName ?? ""),
              username: String(patch.username ?? settings.username ?? "").replace(/^@+/, ""),
              category: String(patch.category ?? settings.category ?? ""),
              bio: String(patch.bio ?? settings.bio ?? ""),
            });
            if (result.error) return result.error;
            updateSettings(patch, true);
            showToast("Profile updated");
            router.refresh();
            setSheet(null);
            return null;
          }}
        />
      ) : null}

      <ProfileMediaInput
        kind="avatar"
        inputRef={avatarMedia.inputRef}
        onChange={avatarMedia.handleInput}
      />
      <ProfileMediaInput
        kind="banner"
        inputRef={bannerMedia.inputRef}
        onChange={bannerMedia.handleInput}
      />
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
