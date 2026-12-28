"use client";

import type { ReactNode } from "react";
import { useIsMobile } from "@/components/calls/use-is-mobile";

/**
 * Chooses the mobile profile content or the desktop middle+right-rail shell.
 * The persistent left sidebar lives in (app)/layout.
 */
export function ProfileChrome({
  desktop,
  mobile,
}: {
  desktop: ReactNode;
  mobile: ReactNode;
}) {
  const isMobile = useIsMobile();
  return <>{isMobile ? mobile : desktop}</>;
}

export default ProfileChrome;
