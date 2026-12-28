"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Send, Settings as GearIcon, Upload, UserRound } from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import {
  AccountActionsInline,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { PRIMARY_NAV } from "@/components/navigation/nav-items";
import { MESSAGES_LOGO } from "@/lib/messages-reference";
import { isNavActive } from "@/components/navigation/nav-items";
import { isProfileRoutePath } from "@/components/shell/shell-visibility";

const LEGAL_LINKS = [
  ["Terms", "/terms"],
  ["Privacy", "/privacy"],
  ["About", "/about"],
  ["Help", "/how-it-works"],
] as const;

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
  const pathname = usePathname();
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

  const activeFor = (href: string) =>
    isNavActive(pathname, href) ||
    (href === "/profile" && isProfileRoutePath(pathname));
  const settingsActive = isNavActive(pathname, "/settings");

  return (
    <aside className="dp-sidebar" aria-label="Primary navigation">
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
            const active = activeFor(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="dp-side-link"
                data-active={active ? "true" : "false"}
              >
                <Icon
                  size={26}
                  strokeWidth={1.75}
                  fill={active ? "currentColor" : "none"}
                  className="dp-side-glyph"
                  aria-hidden="true"
                />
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
            <Upload
              size={26}
              strokeWidth={1.75}
              className="shrink-0"
              aria-hidden="true"
            />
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
                <Send size={22} strokeWidth={1.75} aria-hidden="true" />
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
                <Upload size={22} strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="dp-side-menu-title">Create Post</span>
                  <span className="dp-side-menu-desc">Push to Home feed</span>
                </span>
              </button>
            </AnchoredMenu>
          ) : null}
        </div>

        <div className="dp-side-bottom">
          <Link
            href="/settings"
            aria-current={settingsActive ? "page" : undefined}
            className="dp-side-link"
            data-active={settingsActive ? "true" : "false"}
          >
            <GearIcon
              size={26}
              strokeWidth={1.75}
              fill={settingsActive ? "currentColor" : "none"}
              className="dp-side-glyph"
              aria-hidden="true"
            />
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
              <UserRound
                size={26}
                strokeWidth={1.75}
                className="dp-side-glyph"
                aria-hidden="true"
              />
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