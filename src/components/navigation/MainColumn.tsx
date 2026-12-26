"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

function isWideRoute(pathname: string | null): boolean {
  return Boolean(
    pathname &&
      (pathname === "/messages" ||
        pathname.startsWith("/messages/") ||
        pathname === "/groups" ||
        pathname.startsWith("/groups/")),
  );
}

function isFullHeightWorkspace(pathname: string | null): boolean {
  return Boolean(pathname && (pathname === "/groups" || pathname.startsWith("/groups/")));
}

export function MainColumn({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const wide = isWideRoute(pathname);
  const workspace = isFullHeightWorkspace(pathname);

  return (
    <div
      className={cn(
        "flex min-h-screen w-full max-w-[600px] min-w-0 flex-col border-r border-neutral-800 pb-20 md:pb-0",
        wide && "lg:max-w-[1000px]",
        workspace && "pb-0 md:pb-0",
      )}
    >
      {children}
    </div>
  );
}

export function RightRailSlot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isWideRoute(pathname)) return null;
  return <>{children}</>;
}
