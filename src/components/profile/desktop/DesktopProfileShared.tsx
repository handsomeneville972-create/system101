"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Settings as GearIcon,
  SquareArrowOutUpRight,
  X,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { Honeycomb } from "@/components/ui/honeycomb";
import { GenderIcon } from "@/components/profile/GenderIcon";
import {
  networkPillAriaLabel,
  type GenderDisplay,
} from "@/lib/gender";
import type { NetworkPerson } from "@/lib/data/network";
import { profilePath, shareUrl } from "@/lib/urls";

/* --------------------------------- helpers --------------------------------- */

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export async function shareThreadLink(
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
  return (await writeClipboard(url)) ? "copied" : "error";
}

export async function copyThreadLink(path: string): Promise<boolean> {
  return writeClipboard(shareUrl(path));
}

export async function copyThreadText(text: string): Promise<boolean> {
  return writeClipboard(text);
}

/* ---------------------------------- avatar --------------------------------- */

export function DPAvatar({
  src,
  name,
  size = 56,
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
      className={`dp-avatar ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={name}
    >
      <span className="dp-avatar-ring">
        <span className="dp-avatar-inner">
          {showImage ? (
            // Signed Supabase URLs and local assets are not a fit for next/image.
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
              className="dp-avatar-initials"
              style={{ fontSize: Math.max(11, Math.round(size * 0.3)) }}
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

export function DPOctButton({
  label,
  onClick,
  children,
  className = "",
  expanded,
  hasPopup,
  disabled,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  expanded?: boolean;
  hasPopup?: "menu" | "dialog" | boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-haspopup={hasPopup}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onClick}
      className={`dp-oct-btn ${className}`}
    >
      <span className="dp-oct-btn-ring" aria-hidden="true" />
      <span className="dp-oct-btn-face">{children}</span>
    </button>
  );
}

/* ---------------------------------- header --------------------------------- */

export function DesktopProfileHeader({
  isOwn,
  name,
  username,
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
  settingsHref = "/settings",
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
  avatarUrl: string | null;
  bannerUrl: string | null;
  interestLabel: string;
  networkCount: number;
  networkingCount: number;
  genderDisplay: GenderDisplay;
  bio: string;
  actions: ReactNode;
  onBack?: () => void;
  onShare: () => void;
  settingsHref?: string;
  menuOpen?: boolean;
  onToggleMenu?: () => void;
  onCloseMenu?: () => void;
  menu?: ReactNode;
  onOpenNetwork: () => void;
  onOpenNetworking: () => void;
}) {
  const networkPeopleLabel = `${
    networkCount === 1 ? "person" : "people"
  }`;
  return (
    <>
      <div className="dp-topbar">
        <div className="dp-topbar-left">
          {isOwn ? (
            <span className="dp-topbar-slot" aria-hidden="true" />
          ) : (
            <DPOctButton label="Back" onClick={onBack}>
              <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
            </DPOctButton>
          )}
          <span className="dp-topbar-title">
            {isOwn ? "Profile" : name}
          </span>
        </div>
        <div className="dp-topbar-right">
          <DPOctButton label="Share profile" onClick={onShare}>
            <SquareArrowOutUpRight
              size={17}
              strokeWidth={1.9}
              aria-hidden="true"
            />
          </DPOctButton>
          {isOwn ? (
            <Link
              href={settingsHref}
              aria-label="Profile settings"
              className="dp-oct-btn"
            >
              <span className="dp-oct-btn-ring" aria-hidden="true" />
              <span className="dp-oct-btn-face">
                <GearIcon size={18} strokeWidth={1.8} aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <span className="dp-more-wrap">
              <DPOctButton
                label="More options"
                onClick={onToggleMenu}
                expanded={menuOpen}
                hasPopup="menu"
              >
                <span className="dp-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </DPOctButton>
              {menuOpen && menu ? (
                <AnchoredMenu
                  label="Profile options"
                  className="right-0 top-[calc(100%+8px)] w-56"
                  innerClassName="dp-popover"
                  onClose={onCloseMenu}
                >
                  {menu}
                </AnchoredMenu>
              ) : null}
            </span>
          )}
        </div>
      </div>

      <div className="dp-banner">
        {bannerUrl ? (
          // Banner URLs are signed or served through the media CDN.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bannerUrl}
            alt=""
            draggable={false}
            className="dp-banner-img"
          />
        ) : (
          <div className="dp-banner-fallback" aria-hidden="true" />
        )}
        <span
          className="dp-banner-honey dp-banner-honey--left"
          aria-hidden="true"
        >
          <Honeycomb cell={34} className="h-full w-full" />
        </span>
        <span
          className="dp-banner-honey dp-banner-honey--right"
          aria-hidden="true"
        >
          <Honeycomb cell={34} className="h-full w-full" />
        </span>
        <span className="dp-banner-fade" aria-hidden="true" />

        <div className="dp-banner-overlay">
          <DPAvatar
            src={avatarUrl}
            name={name}
            size={140}
            eager
            className="dp-hero-avatar"
          />
          <div className="dp-hero-actions">{actions}</div>
        </div>
      </div>

      <div className="dp-head">
        <h1 className="dp-name">{name}</h1>
        <p className="dp-handle">@{username}</p>

        <div className="dp-pills-row">
          <span className="dp-pill dp-pill--interest">
            <span className="dp-pill-body">{interestLabel}</span>
          </span>
          <button
            type="button"
            className="dp-pill dp-pill--network"
            aria-label={
              isOwn
                ? `My network, ${networkCount} ${networkPeopleLabel}`
                : networkPillAriaLabel(genderDisplay, networkCount)
            }
            onClick={onOpenNetwork}
          >
            <span className="dp-pill-body">
              {!isOwn ? (
                <GenderIcon
                  value={genderDisplay}
                  size={17}
                  className="dp-pill-gender"
                />
              ) : null}
              <span>
                {isOwn
                  ? `My Network ${networkCount}`
                  : `Network ${networkCount}`}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="dp-pill dp-pill--network"
            aria-label={`Networking, ${networkingCount} ${
              networkingCount === 1 ? "person" : "people"
            }`}
            onClick={onOpenNetworking}
          >
            <span className="dp-pill-body">Networking {networkingCount}</span>
          </button>
        </div>

        {bio.trim() ? <p className="dp-bio">{bio}</p> : null}
      </div>
    </>
  );
}

/* ----------------------------------- tabs ---------------------------------- */

export type DesktopProfileTabItem = {
  id: string;
  label: string;
  count: number;
};

export function DesktopProfileTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: DesktopProfileTabItem[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="dp-tabs" role="tablist" aria-label="Profile sections">
      {tabs.map((tab) => {
        const selected = tab.id === active;
        const label = tab.count > 0 ? `${tab.label} ${tab.count}` : tab.label;
        return (
          <button
            key={tab.id}
            id={`dp-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`dp-panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className="dp-tab"
            data-active={selected ? "true" : "false"}
          >
            <span className="dp-tab-label">{label}</span>
            {selected ? (
              <span className="dp-tab-indicator" aria-hidden="true" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------- toast ---------------------------------- */

export function DesktopProfileToast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" className="dp-toast">
      {message}
    </div>
  );
}

/* ------------------------------ network dialog ----------------------------- */

export function DesktopNetworkDialog({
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
      className="dp-modal-root"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="dp-modal-backdrop"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="dp-modal">
        <div className="dp-modal-head">
          <div className="min-w-0 flex-1">
            <h2 className="dp-modal-title">{title}</h2>
            <p className="dp-modal-sub">
              {totalCount} {totalCount === 1 ? "person" : "people"}
            </p>
          </div>
          <DPOctButton
            label={`Close ${title}`}
            onClick={onClose}
            className="dp-oct-btn--sm"
          >
            <X size={17} strokeWidth={2} aria-hidden="true" />
          </DPOctButton>
        </div>
        <div className="dp-modal-scroll no-scrollbar">
          {people.length === 0 ? (
            <p className="dp-modal-empty">No one here yet.</p>
          ) : (
            <ul className="dp-people-list">
              {people.map((person) => {
                const href = profilePath(person.username) ?? "/network";
                return (
                  <li key={person.id}>
                    <Link
                      href={href}
                      onClick={onClose}
                      className="dp-person-row"
                    >
                      <DPAvatar
                        src={person.avatarUrl}
                        name={person.name}
                        size={42}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="dp-person-name">{person.name}</span>
                        <span className="dp-person-meta">
                          @{person.username}
                        </span>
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