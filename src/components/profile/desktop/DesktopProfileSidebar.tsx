"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send, Settings as GearIcon, Upload, UserRound as UserIcon } from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { Honeycomb } from "@/components/ui/honeycomb";
import {
  AccountActionsInline,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { PRIMARY_NAV } from "@/components/navigation/nav-items";
import { MESSAGES_LOGO } from "@/lib/messages-reference";
import { OctIcon } from "@/components/shell/oct-icon";

const LEGAL_LINKS = [
  ["Terms", "/terms"],
  ["Privacy", "/privacy"],
  ["About", "/about"],
  ["Help", "/how-it-works"],
] as const;

/** Octagon outline icon from the profile reference sidebar. */
function SideOct({
  children,
  size = 34,
}: {
  children: ReactNode;
  size?: number;
}) {
  return (
    <span
      className="dp-side-icon"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="dp-side-icon-ring" focusable="false">
        <polygon
          points="12.5,1.6 27.5,1.6 38.4,12.5 38.4,27.5 27.5,38.4 12.5,38.4 1.6,27.5 1.6,12.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </svg>
      <span className="dp-side-icon-glyph">{children}</span>
    </span>
  );
}

function SettingsGlyph() {
  return <GearIcon size={18} strokeWidth={1.8} />;
}

function AccountGlyph() {
  return <UserIcon size={18} strokeWidth={1.8} />;
}

export type DesktopProfileSidebarProps = {
  user: {
    userId: string;
    name: string;
    handle: string;
    email?: string | null;
    avatarUrl: string | null;
  };
  accounts?: AccountMenuAccount[];
};

export function DesktopProfileSidebar({
  user,
  accounts,
}: DesktopProfileSidebarProps) {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const currentAccount: AccountMenuAccount = {
    userId: user.userId,
    name: user.name,
    handle: user.handle || "@member",
    email: user.email ?? null,
    avatarUrl: user.avatarUrl,
    isCurrent: true,
  };
  const accountOptions =
    accounts && accounts.length > 0 ? accounts : [currentAccount];

  return (
    <aside className="dp-sidebar" aria-label="Primary navigation">
      <div className="dp-side-honey" aria-hidden="true">
        <Honeycomb cell={34} className="h-full w-full" />
      </div>

      <div className="dp-sidebar-inner no-scrollbar">
        <Link href="/home" className="dp-side-brand" aria-label="De'System home">
          <Image
            src={MESSAGES_LOGO}
            alt=""
            width={104}
            height={104}
            priority
            className="dp-side-logo"
          />
          <span>De&apos;System</span>
        </Link>

        <nav className="dp-side-nav" aria-label="Primary">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="dp-side-link"
              >
                <SideOct>
                  <Icon size={17} strokeWidth={1.75} />
                </SideOct>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="dp-upload-wrap">
          <button
            type="button"
            aria-expanded={uploadOpen}
            aria-haspopup="menu"
            onClick={() => setUploadOpen((value) => !value)}
            className="dp-upload"
          >
            <SideOct size={30}>
              <Upload size={15} strokeWidth={1.9} />
            </SideOct>
            <span>Upload</span>
          </button>
          {uploadOpen ? (
            <AnchoredMenu
              label="Create"
              className="top-[calc(100%+8px)] left-0 w-[264px]"
              innerClassName="dp-side-menu"
              onClose={() => setUploadOpen(false)}
            >
              <p className="dp-side-menu-kicker">Create</p>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUploadOpen(false);
                  router.push("/suggy");
                }}
                className="dp-side-menu-item"
              >
                <OctIcon size={36} glow={false}>
                  <Send size={17} aria-hidden="true" />
                </OctIcon>
                <span className="min-w-0">
                  <span className="dp-side-menu-title">Create Signal</span>
                  <span className="dp-side-menu-desc">
                    Push to a group for voting
                  </span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUploadOpen(false);
                  window.dispatchEvent(new Event("ds:open-create-post"));
                }}
                className="dp-side-menu-item"
              >
                <OctIcon size={36} glow={false}>
                  <Upload size={17} aria-hidden="true" />
                </OctIcon>
                <span className="min-w-0">
                  <span className="dp-side-menu-title">Create Post</span>
                  <span className="dp-side-menu-desc">Push to Home feed</span>
                </span>
              </button>
            </AnchoredMenu>
          ) : null}
        </div>

        <div className="dp-side-bottom">
          <Link href="/settings" className="dp-side-link">
            <SideOct size={32}>
              <SettingsGlyph />
            </SideOct>
            <span>Settings</span>
          </Link>
          <div className="dp-side-account-wrap">
            <button
              type="button"
              aria-label="Account"
              aria-haspopup="menu"
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((value) => !value)}
              className="dp-side-link dp-side-account-btn"
            >
              <SideOct size={32}>
                <AccountGlyph />
              </SideOct>
              <span>Account</span>
            </button>
            {accountOpen ? (
              <AnchoredMenu
                label="Account menu"
                className="bottom-[calc(100%+8px)] left-0 w-64"
                innerClassName="dp-side-menu"
                onClose={() => setAccountOpen(false)}
              >
                <AccountActionsInline
                  current={currentAccount}
                  accounts={accountOptions}
                  onDone={() => setAccountOpen(false)}
                />
              </AnchoredMenu>
            ) : null}
          </div>

          <nav className="dp-side-legal" aria-label="Legal links">
            {LEGAL_LINKS.map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <p className="dp-side-copy">© 2026 De&apos;System</p>
        </div>
      </div>
    </aside>
  );
}

export default DesktopProfileSidebar;