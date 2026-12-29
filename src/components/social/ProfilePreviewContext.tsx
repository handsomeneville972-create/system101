"use client";

import { createContext, useContext } from "react";

export type ProfilePreviewMode = "hover" | "sheet";

export type ProfilePreviewContextValue = {
  queueHoverOpen: (profileId: string, trigger: HTMLElement) => void;
  cancelHoverOpen: () => void;
  scheduleClose: () => void;
  cancelClose: () => void;
  openSheet: (profileId: string, trigger: HTMLElement) => void;
  openNow: (profileId: string, trigger: HTMLElement, focusCard?: boolean) => void;
  focusCard: () => void;
  close: (immediate?: boolean) => void;
  canOpenOnFocus: () => boolean;
};

export const ProfilePreviewContext =
  createContext<ProfilePreviewContextValue | null>(null);

export function useProfilePreview(): ProfilePreviewContextValue {
  const value = useContext(ProfilePreviewContext);
  if (!value) {
    throw new Error("useProfilePreview must be used inside ProfilePreviewProvider");
  }
  return value;
}
