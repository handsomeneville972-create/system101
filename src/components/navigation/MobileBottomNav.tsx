"use client";

import { useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isGroupChatPath } from "@/components/shell/shell-visibility";
import {
  getMobileConversationSnapshot,
  subscribeMobileConversation,
} from "@/components/messages/mobile/MobileChatUi";
import { MobileDock } from "@/components/mobile/MobileDock";
import { MobileGlobalDrawer } from "@/components/mobile/MobileGlobalDrawer";
import type { AccountMenuAccount } from "@/components/account/AccountMenu";

export type MobileBottomNavProps = {
  userId?: string;
  email?: string | null;
  accounts?: AccountMenuAccount[];
  unreadMessages?: number;
  unreadNotifications?: number;
  user?: {
    name: string;
    handle?: string;
    avatarUrl: string | null;
  };
};

/**
 * Mobile-only global dock and navigation drawer. `/home` renders its own dock
 * and drawer inside the full mobile home shell; every other signed-in route
 * keeps this route-driven bar.
 */
export function MobileBottomNav({
  userId,
  email,
  accounts,
  unreadMessages = 0,
  unreadNotifications = 0,
  user,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const groupParam = pathname === "/groups" ? searchParams?.get("group") ?? null : null;
  const inlineConversationOpen = useSyncExternalStore(
    subscribeMobileConversation,
    getMobileConversationSnapshot,
    () => false,
  );

  if (pathname === "/home" || pathname?.startsWith("/home/")) return null;
  // Settings uses its own header sheet/drawer on phones.
  if (pathname === "/settings") return null;
  // Opened conversation pages do not render the bottom dock or drawer at all.
  if (isGroupChatPath(pathname)) return null;
  // Post conversations keep a focused continuous reading surface.
  if (pathname?.startsWith("/posts/")) return null;
  // Keenlea is a full-screen local workspace with its own history drawer.
  if (pathname === "/keenlea" || pathname?.startsWith("/keenlea/")) return null;
  if (groupParam) return null;
  if (inlineConversationOpen) return null;

  return (
    <>
      <MobileDock
        badges={{ messages: unreadMessages, inbox: unreadNotifications }}
      />
      <MobileGlobalDrawer
        user={user}
        accounts={accounts}
        userId={userId}
        email={email}
      />
    </>
  );
}
