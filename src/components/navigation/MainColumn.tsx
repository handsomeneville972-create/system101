"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import {
  getMobileConversationSnapshot,
  subscribeMobileConversation,
} from "@/components/messages/mobile/MobileChatUi";

function isWideRoute(pathname: string | null): boolean {
  return Boolean(
    pathname &&
      (pathname === "/messages" ||
        pathname.startsWith("/messages/") ||
        pathname === "/groups" ||
        pathname.startsWith("/groups/") ||
        pathname === "/keenlea" ||
        pathname.startsWith("/keenlea/")),
  );
}

function isEbookuRoute(pathname: string | null): boolean {
  return Boolean(pathname && (pathname === "/ebooku" || pathname.startsWith("/ebooku/")));
}

function isFullHeightWorkspace(pathname: string | null): boolean {
  return Boolean(
    pathname &&
      (pathname === "/groups" ||
        pathname.startsWith("/groups/") ||
        pathname.startsWith("/messages/dm/") ||
        pathname === "/keenlea" ||
        pathname.startsWith("/keenlea/")),
  );
}

export function MainColumn({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inlineConversation = useSyncExternalStore(
    subscribeMobileConversation,
    getMobileConversationSnapshot,
    () => false,
  );
  const wide = isWideRoute(pathname);
  const workspace = isFullHeightWorkspace(pathname);
  const hideDockPadding =
    workspace ||
    pathname === "/profile" ||
    pathname.startsWith("/posts/") ||
    (pathname === "/messages" && inlineConversation);

  return (
    <div
      className={cn(
        "flex min-h-screen w-full max-w-[680px] min-w-0 flex-col border-r border-neutral-800 pb-20 md:pb-0",
        wide && "lg:max-w-[1000px] xl:max-w-[1512px]",
        hideDockPadding && "pb-0 md:pb-0",
      )}
    >
      {children}
    </div>
  );
}

export function RightRailSlot({
  children,
  ebooku,
}: {
  children: React.ReactNode;
  ebooku?: React.ReactNode;
}) {
  const pathname = usePathname();
  if (isWideRoute(pathname)) return null;
  if (isEbookuRoute(pathname)) return <>{ebooku ?? children}</>;
  return <>{children}</>;
}
