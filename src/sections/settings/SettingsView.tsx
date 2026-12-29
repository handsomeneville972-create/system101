"use client";

import { useState, type ReactNode } from "react";
import { Search, Settings as GearIcon, X } from "lucide-react";
import type { GenderDisplay } from "@/lib/gender";
import type { AdCampaignRecord } from "@/lib/app-ads";
import type { Earnings, PayoutAccount } from "@/lib/payout-types";
import type {
  PaymentHistoryItem,
  PaymentMethodItem,
  UserPreferences,
} from "@/lib/settings-types";
import {
  SETTINGS_SECTIONS,
  type LegalKind,
  type SettingsSectionName,
} from "./settingsData";
import { SettingsAccountSection } from "./SettingsAccountSection";
import { SettingsPaymentsSection } from "./SettingsPaymentsSection";
import { SettingsPayoutsSection } from "./SettingsPayoutsSection";
import { SettingsAdsSection } from "./SettingsAdsSection";
import { SettingsSecuritySection } from "./SettingsSecuritySection";
import { SettingsAppearanceSection } from "./SettingsAppearanceSection";
import { SettingsDataLegalSection } from "./SettingsDataLegalSection";

const SECTION_COPY: Record<SettingsSectionName, string> = {
  Account: "Your profile, photos, identity and account actions.",
  Payments: "Saved cards, card verification and Paystack payment history.",
  Payouts: "Shelf earnings and the bank account paid through Paystack.",
  Ads: "Prepaid sponsored placements, pause/resume and period extensions.",
  Security: "Password recovery and signing out of every device.",
  Appearance: "Text size, motion and contrast saved to your account.",
  "Data & Legal": "Export your data, clear local cache and read policies.",
};

export type SettingsViewer = {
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

export function SettingsView({
  mobileLogo,
  activeSection,
  onSectionChange,
  viewer,
  genderDisplay,
  onEditProfile,
  onChangeAvatar,
  onChangeBanner,
  onRemoveAvatar,
  onRemoveBanner,
  onOpenAccount,
  onGenderChange,
  paymentMethods,
  payments,
  cardSetupAmountCents,
  payoutAccount,
  earnings,
  minimumCents,
  campaigns,
  preferences,
  profileTheme = "default",
  canUseProfileThemes = false,
  onLegal,
  onToast,
}: {
  mobileLogo: ReactNode;
  activeSection: SettingsSectionName;
  onSectionChange: (section: SettingsSectionName) => void;
  viewer: SettingsViewer;
  genderDisplay: GenderDisplay;
  onEditProfile: () => void;
  onChangeAvatar: () => void;
  onChangeBanner: () => void;
  onRemoveAvatar: () => void;
  onRemoveBanner: () => void;
  onOpenAccount: () => void;
  onGenderChange: (value: GenderDisplay) => void;
  paymentMethods: PaymentMethodItem[];
  payments: PaymentHistoryItem[];
  cardSetupAmountCents: number;
  payoutAccount: PayoutAccount | null;
  earnings: Earnings | null;
  minimumCents: number;
  campaigns: AdCampaignRecord[];
  preferences: UserPreferences;
  profileTheme?: string;
  canUseProfileThemes?: boolean;
  onLegal: (kind: LegalKind) => void;
  onToast: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matchingSections = q
    ? SETTINGS_SECTIONS.filter(
        (section) =>
          section.name.toLowerCase().includes(q) ||
          section.keywords.some((keyword) => keyword.includes(q))
      )
    : SETTINGS_SECTIONS.filter((section) => section.name === activeSection);

  const renderSection = (section: SettingsSectionName) => {
    switch (section) {
      case "Account":
        return (
          <SettingsAccountSection
            viewer={viewer}
            genderDisplay={genderDisplay}
            onEditProfile={onEditProfile}
            onChangeAvatar={onChangeAvatar}
            onChangeBanner={onChangeBanner}
            onRemoveAvatar={onRemoveAvatar}
            onRemoveBanner={onRemoveBanner}
            onOpenAccount={onOpenAccount}
            onGenderChange={onGenderChange}
          />
        );
      case "Payments":
        return (
          <SettingsPaymentsSection
            methods={paymentMethods}
            payments={payments}
            cardSetupAmountCents={cardSetupAmountCents}
            onToast={onToast}
          />
        );
      case "Payouts":
        return (
          <SettingsPayoutsSection
            account={payoutAccount}
            earnings={earnings}
            minimumCents={minimumCents}
          />
        );
      case "Ads":
        return <SettingsAdsSection campaigns={campaigns} onToast={onToast} />;
      case "Security":
        return (
          <SettingsSecuritySection email={viewer.email} onToast={onToast} />
        );
      case "Appearance":
        return (
          <SettingsAppearanceSection
            initial={preferences}
            profileTheme={profileTheme}
            canUseProfileThemes={canUseProfileThemes}
            onToast={onToast}
          />
        );
      case "Data & Legal":
        return (
          <SettingsDataLegalSection onLegal={onLegal} onToast={onToast} />
        );
    }
  };

  return (
    <main className="mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1080px] flex-1 flex-col pb-4 pt-4 lg:py-5">
      <header className="z-30 shrink-0 bg-black/85 pb-3 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-3 px-1">
          {mobileLogo}
          <span className="spin-hover inline-flex text-white">
            <GearIcon size={22} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[26px] font-bold leading-tight tracking-tight">
              Settings
            </h1>
            <p className="truncate text-[13px] text-[var(--muted)]">
              {viewer.name}
              {viewer.username ? ` · @${viewer.username.replace(/^@/, "")}` : ""}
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
          className="hidden w-[210px] shrink-0 overflow-y-auto overscroll-contain pr-1 md:block"
        >
          <nav className="flex flex-col gap-0.5 pb-6">
            {SETTINGS_SECTIONS.map((section) => {
              const selected = !q && activeSection === section.name;
              return (
                <button
                  key={section.name}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  aria-pressed={selected}
                  onClick={() => {
                    onSectionChange(section.name);
                    setQuery("");
                  }}
                  className={`rounded-full px-4 py-2.5 text-left text-[14px] transition ${
                    selected
                      ? "font-bold text-white"
                      : "font-medium text-zinc-400 hover:text-white"
                  }`}
                >
                  {section.name}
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
            {SETTINGS_SECTIONS.map((section) => {
              const selected = !q && activeSection === section.name;
              return (
                <button
                  key={section.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onSectionChange(section.name);
                    setQuery("");
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${
                    selected
                      ? "bg-white text-zinc-950"
                      : "border border-[var(--line-strong)] bg-[var(--surface-3)] text-[var(--silver)]"
                  }`}
                >
                  {section.name}
                </button>
              );
            })}
          </div>

          <div className="settings-panel-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
            {matchingSections.length > 0 ? (
              <div className="flex flex-col gap-6 pb-6">
                {matchingSections.map((section) => (
                  <div key={section.name} className="flex flex-col gap-3">
                    <div className="px-1">
                      <h2 className="text-[22px] font-bold tracking-tight">
                        {section.name}
                      </h2>
                      <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                        {SECTION_COPY[section.name]}
                      </p>
                    </div>
                    {renderSection(section.name)}
                  </div>
                ))}
              </div>
            ) : (
              <p className="card rounded-[20px] px-5 py-8 text-center text-[14px] text-[var(--silver)]">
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
