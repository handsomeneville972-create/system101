"use client";

import { usePathname } from "next/navigation";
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
  if (pathname === "/home" || pathname?.startsWith("/home/")) return null;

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
