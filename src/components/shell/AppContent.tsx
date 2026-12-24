"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { useSidebar } from "@/components/shell/sidebar-context";
import { isStandaloneShellPath } from "@/components/shell/shell-visibility";

export function AppContent({ children }: { children: React.ReactNode }) {
  const { collapsed, mounted } = useSidebar();
  const pathname = usePathname();
  const fullScreen = isStandaloneShellPath(pathname);

  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col",
        fullScreen
          ? "bg-black"
          : cn(
              mounted
                ? "md:transition-[padding-left] md:duration-300 md:ease-out"
                : "md:transition-none",
              collapsed
                ? "md:pl-[64px] lg:pl-[76px]"
                : "md:pl-[248px]",
            ),
      )}
    >
      {children}
    </div>
  );
}
