"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { MenuButton } from "@/components/shell/MenuButton";
import {
  isGroupChatPath,
  isProfileRoutePath,
} from "@/components/shell/shell-visibility";
import { SITE } from "@/lib/site";

export function AppHeader() {
  const pathname = usePathname();

  // The inbox draws its own header row, including the menu button.
  if (pathname === "/notifications") return null;
  // Messages is a full-height surface that draws its own mobile header row.
  if (pathname === "/messages") return null;
  // Group Chat is a full-height two-pane surface with its own mobile header.
  if (pathname === "/groups") return null;
  // Suggy draws its own app bar (avatar, title, search).
  if (pathname === "/suggy") return null;
  // Chat is a full-screen surface with its own header and back chevron.
  if (isGroupChatPath(pathname)) return null;
  // Profiles draw their own banner top bar (own and visitor).
  if (isProfileRoutePath(pathname)) return null;
  // Conversations render their own sticky back header.
  if (pathname.startsWith("/posts/")) return null;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b hairline bg-[var(--bg,#050505)]/85 px-2.5 backdrop-blur-xl md:hidden">
      <MenuButton />
      <Link
        href="/home"
        aria-label={`${SITE.name} home`}
        className="inline-flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 text-sm font-semibold tracking-tight text-white"
      >
        <Image
          src={SITE.logo}
          alt=""
          width={406}
          height={396}
          className="h-7 w-7 shrink-0"
        />
        <span className="truncate">{SITE.name}</span>
      </Link>
    </header>
  );
}
