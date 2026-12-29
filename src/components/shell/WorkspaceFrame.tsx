"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Centers the signed-in workspace. Chat routes get a wider desktop canvas so
 * the sidebar, list, shared Rooms panel and chat box all fit without squeezing.
 */
export function WorkspaceFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const chatWorkspace = Boolean(
    pathname &&
      (pathname === "/messages" ||
        pathname.startsWith("/messages/") ||
        pathname === "/groups" ||
        pathname.startsWith("/groups/") ||
        pathname === "/keenlea" ||
        pathname.startsWith("/keenlea/")),
  );
  return (
    <div
      className={`mx-auto flex min-h-screen w-full justify-center ${
        chatWorkspace ? "max-w-[1265px] xl:max-w-[1760px]" : "max-w-[1265px]"
      }`}
    >
      {children}
    </div>
  );
}
