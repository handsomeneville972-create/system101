"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowLeft, Settings as GearIcon, SquareArrowOutUpRight } from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { GenderIcon } from "@/components/profile/GenderIcon";
import { PremiumBadge, VerifiedBadge } from "@/components/social/UserBadges";
import {
  networkPillAriaLabel,
  type GenderDisplay,
} from "@/lib/gender";
import type { NetworkPerson } from "@/lib/data/network";
import { profilePath, shareUrl } from "@/lib/urls";

/* ---------------------------------- avatar --------------------------------- */

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function MobileProfileAvatar({
  src,
  name,
  size = 104,
  className = "",
  eager = false,
}: {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
  eager?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && src !== failedSrc;
  return (
    <span
      className={`mp-avatar ${className}`}
      style={{ width: size, height: size }}
      aria-label={name}
    >
      <span className="mp-avatar-ring">
        <span className="mp-avatar-inner">
          {showImage ? (
            // Signed Supabase URLs and local /mobile assets are not a fit for next/image.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src ?? undefined}
              alt=""
              draggable={false}
              loading={eager ? "eager" : "lazy"}
              onError={() => setFailedSrc(src ?? null)}
            />
          ) : (
            <span
              className="mp-avatar-initials"
              style={{ fontSize: Math.max(11, Math.round(size * 0.32)) }}
            >
              {initials(name)}
            </span>
          )}
        </span>
      </span>
    </span>
  );
}

/* ------------------------------ octagon buttons ---------------------------- */

export function MobileProfileOctButton({
  label,
  onClick,
  children,
  className = "",
  expanded,
  hasPopup,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  expanded?: boolean;
  hasPopup?: "menu" | "dialog" | boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-haspopup={hasPopup}
      aria-expanded={expanded}
      onClick={onClick}
      className={`mp-oct-btn ${className}`}
    >
      <span className="mp-oct-btn-bg" aria-hidden="true" />
      <span className="mp-oct-btn-inner">{children}</span>
    </button>
  );
}

/* ---------------------------------- header --------------------------------- */

export function MobileProfileHeader({
  isOwn,
  name,
  username,
  verified = false,
  premiumBadge = false,
  avatarUrl,
  bannerUrl,
  interestLabel,
  networkCount,
  networkingCount,
  genderDisplay,
  bio,
  actions,
  onBack,
  onShare,
  onSettings,
  menuOpen = false,
  onToggleMenu,
  onCloseMenu,
  menu,
  onOpenNetwork,
  onOpenNetworking,
}: {
  isOwn: boolean;
  name: string;
  username: string;
  verified?: boolean;
  premiumBadge?: boolean;
  avatarUrl: string | null;
  bannerUrl: string | null;
  interestLabel: string;
  networkCount: number;
  networkingCount: number;
  genderDisplay: GenderDisplay;
  bio: string;
  actions: ReactNode;
  onBack: () => void;
  onShare: () => void;
  onSettings?: () => void;
  menuOpen?: boolean;
  onToggleMenu?: () => void;
  onCloseMenu?: () => void;
  menu?: ReactNode;
  onOpenNetwork: () => void;
  onOpenNetworking: () => void;
}) {
  return (
    <>
      <div className="mp-banner">
        {bannerUrl ? (
          // Banner URLs are signed or served through the media CDN.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bannerUrl}
            alt=""
            draggable={false}
            className="mp-banner-img"
          />
        ) : (
          <div className="mp-banner-fallback" aria-hidden="true" />
        )}
        <span className="mp-banner-fade" aria-hidden="true" />

        <div className="mp-topbar">
          <MobileProfileOctButton label="Back" onClick={onBack}>
            <ArrowLeft size={22} strokeWidth={2} aria-hidden="true" />
          </MobileProfileOctButton>
          <div className="mp-topbar-right">
            <MobileProfileOctButton label="Share profile" onClick={onShare}>
              <SquareArrowOutUpRight size={19} strokeWidth={1.9} aria-hidden="true" />
            </MobileProfileOctButton>
            {isOwn ? (
              <MobileProfileOctButton
                label="Profile settings"
                onClick={onSettings}
              >
                <GearIcon size={19} strokeWidth={1.9} aria-hidden="true" />
              </MobileProfileOctButton>
            ) : (
              <span className="mp-more-wrap">
                <MobileProfileOctButton
                  label="More options"
                  onClick={onToggleMenu}
                  expanded={menuOpen}
                  hasPopup="menu"
                >
                  <span className="mp-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </MobileProfileOctButton>
                {menuOpen && menu ? (
                  <AnchoredMenu
                    label="Profile options"
                    className="right-0 top-[calc(100%+8px)] w-56"
                    innerClassName="mp-popover"
                    onClose={onCloseMenu}
                  >
                    {menu}
                  </AnchoredMenu>
                ) : null}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mp-head">
        <div className="mp-avatar-row">
          <MobileProfileAvatar
            src={avatarUrl}
            name={name}
            size={104}
            eager
            className="mp-head-avatar"
          />
          <div className="mp-head-actions">{actions}</div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <h1 className="mp-name">{name}</h1>
          {verified ? <VerifiedBadge size={17} /> : null}
          {premiumBadge ? <PremiumBadge compact /> : null}
        </div>
        <p className="mp-handle">@{username}</p>

        <div className="mp-pills-wrap">
          <div className="mp-pills-scroll no-scrollbar">
            <span className="mp-pill mp-pill--interest">
              <span className="mp-pill-body">{interestLabel}</span>
            </span>
            <button
              type="button"
              className="mp-pill mp-pill--network"
              aria-label={
                isOwn
                  ? `My network, ${networkCount} ${
                      networkCount === 1 ? "person" : "people"
                    }`
                  : networkPillAriaLabel(genderDisplay, networkCount)
              }
              onClick={onOpenNetwork}
            >
              <span className="mp-pill-body">
                {!isOwn ? (
                  <GenderIcon
                    value={genderDisplay}
                    size={16}
                    className="mp-pill-gender"
                  />
                ) : null}
                <span>{isOwn ? `My Network ${networkCount}` : `Network ${networkCount}`}</span>
              </span>
            </button>
            <button
              type="button"
              className="mp-pill mp-pill--network"
              aria-label={`Networking, ${networkingCount} ${
                networkingCount === 1 ? "person" : "people"
              }`}
              onClick={onOpenNetworking}
            >
              <span className="mp-pill-body">Networking {networkingCount}</span>
            </button>
          </div>
        </div>

        {bio.trim() ? <p className="mp-bio">{bio}</p> : null}
      </div>
    </>
  );
}

/* ----------------------------------- tabs ---------------------------------- */

export type MobileProfileTabItem = {
  id: string;
  label: string;
  count: number;
};

export function MobileProfileTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: MobileProfileTabItem[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="mp-tabs" role="tablist" aria-label="Profile sections">
      {tabs.map((tab) => {
        const selected = tab.id === active;
        const label = tab.count > 0 ? `${tab.label} ${tab.count}` : tab.label;
        return (
          <button
            key={tab.id}
            id={`mp-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`mp-panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className="mp-tab"
            data-active={selected ? "true" : "false"}
          >
            <span>{label}</span>
            {selected ? <span className="mp-tab-indicator" aria-hidden="true" /> : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------- toast ---------------------------------- */

export function MobileProfileToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" className="mp-toast">
      {message}
    </div>
  );
}

/* ------------------------------ network sheet ------------------------------ */

export function MobileNetworkSheet({
  title,
  people,
  totalCount,
  onClose,
}: {
  title: string;
  people: NetworkPerson[];
  totalCount: number;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div
      className="mp-sheet-root"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="mp-sheet-backdrop"
        aria-label="Close"
        onClick={onClose}
      />
      <div ref={panelRef} className="mp-sheet">
        <span className="mp-sheet-handle" aria-hidden="true" />
        <div className="mp-sheet-head">
          <div className="min-w-0 flex-1">
            <h2 className="mp-sheet-title">{title}</h2>
            <p className="mp-sheet-sub">
              {totalCount} {totalCount === 1 ? "person" : "people"}
            </p>
          </div>
          <MobileProfileOctButton label={`Close ${title}`} onClick={onClose}>
            <span className="mp-close-x" aria-hidden="true">×</span>
          </MobileProfileOctButton>
        </div>
        <div className="mp-sheet-scroll no-scrollbar">
          {people.length === 0 ? (
            <p className="mp-sheet-empty">No one here yet.</p>
          ) : (
            <ul className="mp-people-list">
              {people.map((person) => {
                const href = profilePath(person.username) ?? "/network";
                return (
                  <li key={person.id}>
                    <Link
                      href={href}
                      onClick={onClose}
                      className="mp-person-row"
                    >
                      <MobileProfileAvatar
                        src={person.avatarUrl}
                        name={person.name}
                        size={42}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="mp-person-name">{person.name}</span>
                        <span className="mp-person-meta">@{person.username}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- helpers --------------------------------- */

export async function shareProfileLink(
  path: string,
  title: string,
): Promise<"shared" | "copied" | "error"> {
  const url = shareUrl(path);
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return "shared";
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "error";
  }
}
