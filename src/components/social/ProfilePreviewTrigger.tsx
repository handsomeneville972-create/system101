"use client";

import {
  useContext,
  useEffect,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ProfilePreviewContext } from "@/components/social/ProfilePreviewContext";
import { profilePath } from "@/lib/urls";

/**
 * Shared trigger for profile hover cards (mouse), keyboard focus previews and
 * the mobile bottom-sheet preview (touch). Every avatar, display name and
 * @handle uses this one component so interaction stays consistent.
 */
export function ProfilePreviewTrigger({
  profileId,
  username,
  name,
  href,
  className,
  ariaLabel,
  children,
  onNavigate,
  stopPropagation = true,
}: {
  profileId?: string | null;
  username?: string | null;
  name: string;
  href?: string | null;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
  onNavigate?: () => void;
  stopPropagation?: boolean;
}) {
  const preview = useContext(ProfilePreviewContext);
  const linkRef = useRef<HTMLAnchorElement | null>(null);
  const pointerTypeRef = useRef<string>("");
  const touchTapRef = useRef(false);
  const focusTimerRef = useRef<number | null>(null);
  const resolvedHref =
    href ??
    (profileId
      ? profilePath(username) ?? `/@${profileId}`
      : profilePath(username) ?? "/profile");
  const canPreview = Boolean(profileId && preview);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const handlePointerEnter = (event: PointerEvent<HTMLAnchorElement>) => {
    pointerTypeRef.current = event.pointerType;
    if (!canPreview || !profileId || event.pointerType === "touch") return;
    preview?.cancelClose();
    preview?.queueHoverOpen(profileId, event.currentTarget);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLAnchorElement>) => {
    pointerTypeRef.current = event.pointerType;
    if (!canPreview || event.pointerType === "touch") return;
    preview?.cancelHoverOpen();
    preview?.scheduleClose();
  };

  const handlePointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
    pointerTypeRef.current = event.pointerType;
    touchTapRef.current = event.pointerType === "touch";
    if (event.pointerType === "touch") {
      preview?.cancelHoverOpen();
    }
  };

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const touchLike = touchTapRef.current || pointerTypeRef.current === "touch";
    touchTapRef.current = false;
    if (stopPropagation) event.stopPropagation();
    if (touchLike && canPreview && profileId) {
      event.preventDefault();
      preview?.cancelHoverOpen();
      preview?.openSheet(profileId, event.currentTarget);
      return;
    }
    if (canPreview) {
      preview?.cancelHoverOpen();
      preview?.close(true);
    }
    onNavigate?.();
  };

  const handleFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    if (!canPreview || !profileId) return;
    if (pointerTypeRef.current === "touch" || touchTapRef.current) return;
    if (!preview?.canOpenOnFocus()) return;
    if (!event.currentTarget.matches(":focus-visible")) return;
    if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    const element = event.currentTarget;
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      if (document.activeElement === element) {
        preview?.openNow(profileId, element, false);
      }
    }, 160);
  };

  const handleBlur = () => {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    if (canPreview) preview?.scheduleClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLAnchorElement>) => {
    if (!canPreview || !profileId) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
      preview?.openNow(profileId, event.currentTarget, true);
    } else if (event.key === "Escape") {
      preview?.close(false);
    }
  };

  return (
    <Link
      ref={linkRef}
      href={resolvedHref}
      className={className}
      aria-label={ariaLabel ?? `${name} profile`}
      aria-haspopup={canPreview ? "dialog" : undefined}
      data-profile-trigger={canPreview ? "true" : undefined}
      data-profile-id={profileId ?? undefined}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      {children}
    </Link>
  );
}

export default ProfilePreviewTrigger;
