import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <link
        rel="preload"
        as="image"
        href="/wide_dark_monochrome_doodle_wallpaper_background.png"
        fetchPriority="high"
      />
      <div className="auth-backdrop" aria-hidden="true" />
      <div className="auth-scrim" aria-hidden="true" />

      <header className="auth-topbar">
        <Link
          href="/"
          className="auth-brand"
          aria-label={`${SITE.name} home`}
        >
          <Image
            src={SITE.logo}
            alt={SITE.name}
            width={406}
            height={396}
            className="auth-logo"
            priority
          />
          <span aria-hidden="true" className="auth-wordmark">
            {SITE.name}
          </span>
        </Link>
      </header>

      <main className="auth-main">{children}</main>

      <footer className="auth-footer">
        <span>
          {SITE.name} · From {SITE.legalName}
        </span>
        <span className="auth-footer-links">
          <a href={`mailto:${SITE.email}`}>Support</a>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </span>
      </footer>
    </div>
  );
}
