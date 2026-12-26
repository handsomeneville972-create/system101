"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

function isMessagesRoute(pathname: string | null): boolean {
  return Boolean(pathname && (pathname === "/messages" || pathname.startsWith("/messages/")));
}

export function MainColumn({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const wide = isMessagesRoute(pathname);

  return (
    <div
      className={cn(
        "flex min-h-screen w-full max-w-[600px] min-w-0 flex-col border-r border-neutral-800 pb-20 md:pb-0",
        wide && "lg:max-w-[1000px]",
      )}
    >
      {children}
    </div>
  );
}

export function RightRailSlot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isMessagesRoute(pathname)) return null;
  return <>{children}</>;
}
