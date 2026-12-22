"use client";

import { usePathname } from "next/navigation";
import { MenuButton } from "@/components/shell/MenuButton";
import { isGroupChatPath, isNetworkWorkspacePath } from "@/components/shell/shell-visibility";

export function AppHeader() {
  const pathname = usePathname();

  // The inbox draws its own header row, including the menu button.
  if (pathname === "/notifications") return null;
  // Suggy draws its own app bar (avatar, title, search).
  if (pathname === "/suggy") return null;
  // The messages workspace draws its own full-page chrome.
  if (pathname === "/messages") return null;
  // The network workspace draws its own full-page chrome.
  if (isNetworkWorkspacePath(pathname)) return null;
  // Group chat is a full-screen surface with its own header and back chevron.
  if (isGroupChatPath(pathname)) return null;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center border-b hairline bg-black/80 px-3 backdrop-blur md:hidden">
      <MenuButton />
    </header>
  );
}
