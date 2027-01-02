"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Loader2,
  MessageCircle,
  RotateCw,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { GenderIcon } from "@/components/profile/GenderIcon";
import { ProfileRichText } from "@/components/social/ProfileRichText";
import { PremiumBadge } from "@/components/social/UserBadges";
import {
  ProfilePreviewContext,
  type ProfilePreviewContextValue,
  type ProfilePreviewMode,
} from "@/components/social/ProfilePreviewContext";
import {
  getProfilePreviewAction,
  toggleNetworkAction,
} from "@/lib/actions/social";
import { startDirectConversation } from "@/lib/actions/direct-messages";
import {
  PROFILE_PREVIEW_CACHE_TTL_MS,
  type ProfilePreviewData,
} from "@/lib/social";
import { profilePath } from "@/lib/urls";

type PreviewRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

type ActivePreview = {
  profileId: string;
  trigger: HTMLElement | null;
  rect: PreviewRect;
  mode: ProfilePreviewMode;
  phase: "open" | "closing";
  focusOnReady: boolean;
};

type PreviewState =
  | { status: "loading" }
  | { status: "ready"; data: ProfilePreviewData }
  | { status: "error"; error: string };

const OPEN_DELAY_MS = 500;
const CLOSE_DELAY_MS = 170;
const REMOVE_DELAY_MS = 160;
const CARD_WIDTH = 380;
const VIEWPORT_PAD = 10;

function readRect(element: HTMLElement): PreviewRect {
  const rect = element.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  };
}

function computePlacement(
  rect: PreviewRect,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
): { left: number; top: number; placement: "below" | "above" } {
  const width = Math.min(CARD_WIDTH, viewportWidth - VIEWPORT_PAD * 2);
  let left = rect.left;
  if (left + width > viewportWidth - VIEWPORT_PAD) {
    left = viewportWidth - width - VIEWPORT_PAD;
  }
  if (left < VIEWPORT_PAD) left = VIEWPORT_PAD;

  const belowTop = rect.bottom + 10;
  const aboveTop = rect.top - height - 10;
  let top = belowTop;
  let placement: "below" | "above" = "below";
  if (belowTop + height > viewportHeight - VIEWPORT_PAD) {
    if (aboveTop >= VIEWPORT_PAD) {
      top = aboveTop;
      placement = "above";
    } else {
      top = Math.max(
        VIEWPORT_PAD,
        Math.min(belowTop, viewportHeight - height - VIEWPORT_PAD),
      );
    }
  }
  if (top < VIEWPORT_PAD) top = VIEWPORT_PAD;
  return { left, top, placement };
}

function PreviewContent({
  state,
  data,
  networkBusy,
  messageBusy,
  actionError,
  onRetry,
  onFollow,
  onMessage,
  onViewProfile,
}: {
  state: PreviewState;
  data: ProfilePreviewData | null;
  networkBusy: boolean;
  messageBusy: boolean;
  actionError: string | null;
  onRetry: () => void;
  onFollow: () => void;
  onMessage: () => void;
  onViewProfile: () => void;
}) {
  if (state.status === "loading") {
    return (
      <div className="sp-preview-skeleton" aria-label="Loading profile preview" role="status">
        <div className="sp-skeleton sp-skeleton-banner" />
        <div className="sp-skeleton-avatar" />
        <div className="sp-skeleton-lines">
          <span className="sp-skeleton sp-skeleton-line is-name" />
          <span className="sp-skeleton sp-skeleton-line is-handle" />
          <span className="sp-skeleton sp-skeleton-line" />
          <span className="sp-skeleton sp-skeleton-line is-short" />
        </div>
        <div className="sp-skeleton-actions">
          <span className="sp-skeleton sp-skeleton-pill" />
          <span className="sp-skeleton sp-skeleton-pill" />
        </div>
      </div>
    );
  }

  if (state.status === "error" || !data) {
    return (
      <div className="sp-preview-error" role="alert">
        <p className="sp-preview-error-title">Profile unavailable</p>
        <p className="sp-preview-error-copy">
          {state.status === "error" ? state.error : "Could not load that profile."}
        </p>
        <button type="button" className="sp-btn sp-btn--secondary" onClick={onRetry}>
          <RotateCw size={15} aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }

  const href = data.isSelf
    ? "/profile"
    : profilePath(data.username) ?? `/@${data.id}`;
  const mutualText =
    data.mutualCount > 0
      ? data.mutualNames.length > 0
        ? `Networked by ${data.mutualNames.join(", ")}${
            data.mutualCount > data.mutualNames.length
              ? ` and ${data.mutualCount - data.mutualNames.length} other${
                  data.mutualCount - data.mutualNames.length === 1 ? "" : "s"
                }`
              : ""
          }`
        : `Networked by ${data.mutualCount} ${
            data.mutualCount === 1 ? "person" : "people"
          }`
      : null;

  return (
    <div className="sp-preview-body">
      <div className="sp-preview-banner">
        {data.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.bannerUrl} alt="" draggable={false} />
        ) : (
          <div className="sp-preview-banner-fallback" aria-hidden="true" />
        )}
      </div>

      <div className="sp-preview-head">
        <div className="sp-preview-avatar">
          <Avatar src={data.avatarUrl} name={data.name} size={72} outline />
        </div>
        <div className="sp-preview-head-actions">
          {data.interestLabel ? (
            <span className="sp-preview-badge">{data.interestLabel}</span>
          ) : null}
        </div>
      </div>

      <div className="sp-preview-identity">
        <div className="sp-preview-name-row">
          <span className="sp-preview-name">{data.name}</span>
          {data.verified ? (
            <BadgeCheck
              size={17}
              className="sp-preview-verified"
              aria-label="Verified account"
            />
          ) : null}
          {data.premiumBadge ? <PremiumBadge compact /> : null}
        </div>
        {data.username ? (
          <p className="sp-preview-handle">@{data.username}</p>
        ) : null}
      </div>

      {mutualText ? <p className="sp-preview-mutual">{mutualText}</p> : null}

      {data.bio ? (
        <p className="sp-preview-bio" title={data.bio}>
          <ProfileRichText
            text={data.bio}
            linkClassName="sp-preview-inline-link"
          />
        </p>
      ) : (
        <p className="sp-preview-bio sp-preview-bio--empty">No bio yet.</p>
      )}

      <div className="sp-preview-stats">
        <span>
          <strong>{data.networkCount.toLocaleString()}</strong>{" "}
          {data.networkCount === 1 ? "network" : "Network"}
        </span>
        <span>
          <strong>{data.networkingCount.toLocaleString()}</strong>{" "}
          {data.networkingCount === 1 ? "person" : "people"}
          Networking
        </span>
      </div>

      {data.isNetworked && !data.isSelf ? (
        <p className="sp-preview-network-indicator" aria-hidden="true">
          <GenderIcon
            value={data.genderDisplay}
            size={14}
            className="sp-network-gender-icon"
          />
          <span className="sp-network-label">Network</span>
        </p>
      ) : null}

      <div className="sp-preview-actions">
        {!data.isSelf ? (
          <button
            type="button"
            className={`sp-btn ${
              data.isNetworked ? "sp-btn--secondary" : "sp-btn--primary"
            }`}
            aria-pressed={data.isNetworked}
            aria-label={
              data.isNetworked
                ? `Remove network with ${data.name}`
                : `Network with ${data.name}`
            }
            disabled={networkBusy}
            onClick={onFollow}
          >
            {networkBusy ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : data.isNetworked ? (
              <span className="sp-network-remove-icon">—</span>
            ) : null}
            {data.isNetworked ? "Remove network" : "Network"}
          </button>
        ) : null}

        {!data.isSelf && data.canMessage ? (
          <button
            type="button"
            className="sp-btn sp-btn--secondary"
            aria-label={`Message ${data.name}`}
            disabled={messageBusy}
            onClick={onMessage}
          >
            {messageBusy ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <MessageCircle size={15} aria-hidden="true" />
            )}
            Message
          </button>
        ) : null}

        <Link
          href={href}
          className="sp-btn sp-btn--ghost"
          onClick={onViewProfile}
        >
          View profile
        </Link>
      </div>

      {data.messageBlocked && !data.isSelf ? (
        <p className="sp-preview-note">Messaging is unavailable for this account.</p>
      ) : null}
      {actionError ? (
        <p className="sp-preview-note sp-preview-note--error" role="alert">
          {actionError}
        </p>
      ) : null}
    </div>
  );
}

export function ProfilePreviewProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [active, setActive] = useState<ActivePreview | null>(null);
  const [state, setState] = useState<PreviewState | null>(null);
  const [networkBusy, setNetworkBusy] = useState(false);
  const [messageBusy, setMessageBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeRef = useRef<ActivePreview | null>(null);
  const stateRef = useRef<PreviewState | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const cacheRef = useRef<
    Map<string, { data: ProfilePreviewData; expiresAt: number }>
  >(new Map());
  const pendingRef = useRef<Map<string, Promise<PreviewState>>>(new Map());
  const networkBusyRef = useRef(false);
  const messageBusyRef = useRef(false);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const removeTimerRef = useRef<number | null>(null);
  const suppressFocusUntilRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);
  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);
  const clearRemoveTimer = useCallback(() => {
    if (removeTimerRef.current !== null) {
      window.clearTimeout(removeTimerRef.current);
      removeTimerRef.current = null;
    }
  }, []);

  const fetchPreview = useCallback((profileId: string): Promise<PreviewState> => {
    const cached = cacheRef.current.get(profileId);
    if (cached && cached.expiresAt > Date.now()) {
      const next: PreviewState = { status: "ready", data: cached.data };
      if (activeRef.current?.profileId === profileId) setState(next);
      return Promise.resolve(next);
    }
    const existing = pendingRef.current.get(profileId);
    if (existing) return existing;
    const request = getProfilePreviewAction(profileId)
      .then((result): PreviewState => {
        if (result.ok) {
          cacheRef.current.set(profileId, {
            data: result.preview,
            expiresAt: Date.now() + PROFILE_PREVIEW_CACHE_TTL_MS,
          });
          return { status: "ready", data: result.preview };
        }
        return { status: "error", error: result.error };
      })
      .catch(
        (): PreviewState => ({
          status: "error",
          error: "Could not load that profile.",
        }),
      )
      .then((next) => {
        pendingRef.current.delete(profileId);
        if (activeRef.current?.profileId === profileId) setState(next);
        return next;
      });
    pendingRef.current.set(profileId, request);
    return request;
  }, []);

  const openPreview = useCallback(
    (
      profileId: string,
      trigger: HTMLElement,
      mode: ProfilePreviewMode,
      focusOnReady = false,
    ) => {
      clearOpenTimer();
      clearCloseTimer();
      clearRemoveTimer();
      const rect = readRect(trigger);
      setActionError(null);
      setNetworkBusy(false);
      setMessageBusy(false);
      networkBusyRef.current = false;
      messageBusyRef.current = false;
      setActive({
        profileId,
        trigger,
        rect,
        mode,
        phase: "open",
        focusOnReady,
      });
      const cached = cacheRef.current.get(profileId);
      if (cached && cached.expiresAt > Date.now()) {
        setState({ status: "ready", data: cached.data });
      } else {
        setState({ status: "loading" });
        void fetchPreview(profileId);
      }
    },
    [clearCloseTimer, clearOpenTimer, clearRemoveTimer, fetchPreview],
  );

  const queueHoverOpen = useCallback(
    (profileId: string, trigger: HTMLElement) => {
      clearOpenTimer();
      clearCloseTimer();
      const current = activeRef.current;
      if (current && current.profileId === profileId && current.mode === "hover") {
        clearRemoveTimer();
        if (current.phase === "closing") {
          setActive((prev) =>
            prev && prev.profileId === profileId
              ? { ...prev, phase: "open", rect: readRect(trigger) }
              : prev,
          );
        }
        return;
      }
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        const latest = activeRef.current;
        if (latest?.profileId === profileId && latest.mode === "sheet") return;
        openPreview(profileId, trigger, "hover");
      }, OPEN_DELAY_MS);
    },
    [clearCloseTimer, clearOpenTimer, clearRemoveTimer, openPreview],
  );

  const cancelHoverOpen = useCallback(() => {
    clearOpenTimer();
  }, [clearOpenTimer]);

  const beginClose = useCallback(() => {
    clearCloseTimer();
    clearRemoveTimer();
    setActive((prev) => (prev ? { ...prev, phase: "closing" } : prev));
    removeTimerRef.current = window.setTimeout(() => {
      removeTimerRef.current = null;
      setActive(null);
      setState(null);
      setActionError(null);
    }, REMOVE_DELAY_MS);
  }, [clearCloseTimer, clearRemoveTimer]);

  const scheduleClose = useCallback(() => {
    const current = activeRef.current;
    if (!current || current.mode !== "hover" || current.phase === "closing") return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      beginClose();
    }, CLOSE_DELAY_MS);
  }, [beginClose, clearCloseTimer]);

  const cancelClose = useCallback(() => {
    clearCloseTimer();
    clearRemoveTimer();
    const current = activeRef.current;
    if (!current) return;
    if (current.phase === "closing") {
      setActive((prev) => (prev ? { ...prev, phase: "open" } : prev));
    }
  }, [clearCloseTimer, clearRemoveTimer]);

  const close = useCallback(
    (immediate = false) => {
      suppressFocusUntilRef.current = Date.now() + 450;
      clearOpenTimer();
      clearCloseTimer();
      clearRemoveTimer();
      const trigger = activeRef.current?.trigger;
      if (immediate) {
        setActive(null);
        setState(null);
        setActionError(null);
      } else {
        setActive((prev) => (prev ? { ...prev, phase: "closing" } : prev));
        removeTimerRef.current = window.setTimeout(() => {
          removeTimerRef.current = null;
          setActive(null);
          setState(null);
          setActionError(null);
        }, REMOVE_DELAY_MS);
      }
      if (trigger && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    },
    [clearCloseTimer, clearOpenTimer, clearRemoveTimer],
  );

  const openSheet = useCallback(
    (profileId: string, trigger: HTMLElement) => {
      openPreview(profileId, trigger, "sheet");
    },
    [openPreview],
  );

  const openNow = useCallback(
    (profileId: string, trigger: HTMLElement, focusCard = false) => {
      openPreview(profileId, trigger, "hover", focusCard);
    },
    [openPreview],
  );

  const focusCard = useCallback(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, []);

  const canOpenOnFocus = useCallback(
    () => Date.now() > suppressFocusUntilRef.current,
    [],
  );

  const retry = useCallback(() => {
    const current = activeRef.current;
    if (!current) return;
    cacheRef.current.delete(current.profileId);
    setState({ status: "loading" });
    void fetchPreview(current.profileId).then((next) => {
      if (activeRef.current?.profileId === current.profileId) setState(next);
    });
  }, [fetchPreview]);

  const mutatePreview = useCallback(
    (profileId: string, updater: (current: ProfilePreviewData) => ProfilePreviewData) => {
      const cached = cacheRef.current.get(profileId);
      if (cached) {
        cacheRef.current.set(profileId, {
          data: updater(cached.data),
          expiresAt: cached.expiresAt,
        });
      }
      const currentState = stateRef.current;
      if (
        activeRef.current?.profileId === profileId &&
        currentState?.status === "ready"
      ) {
        setState({ status: "ready", data: updater(currentState.data) });
      }
    },
    [],
  );

  const handleFollow = useCallback(() => {
    const current = activeRef.current;
    const currentState = stateRef.current;
    if (!current || networkBusyRef.current) return;
    const preview =
      currentState?.status === "ready" && activeRef.current?.profileId === current.profileId
        ? currentState.data
        : cacheRef.current.get(current.profileId)?.data;
    if (!preview || preview.isSelf) return;
    networkBusyRef.current = true;
    setNetworkBusy(true);
    setActionError(null);
    const next = !preview.isNetworked;
    const previous = {
      isNetworked: preview.isNetworked,
      networkCount: preview.networkCount,
    };
    mutatePreview(current.profileId, (data) => ({
      ...data,
      isNetworked: next,
      networkCount: Math.max(0, data.networkCount + (next ? 1 : -1)),
    }));
    void toggleNetworkAction(current.profileId, next)
      .then((result) => {
        if (!result.ok) {
          mutatePreview(current.profileId, (data) => ({
            ...data,
            isNetworked: previous.isNetworked,
            networkCount: previous.networkCount,
          }));
          if (activeRef.current?.profileId === current.profileId) {
            setActionError(result.error);
          }
          return;
        }
        mutatePreview(current.profileId, (data) => ({
          ...data,
          isNetworked: result.networked,
          networkCount: result.networkCount,
        }));
      })
      .catch(() => {
        mutatePreview(current.profileId, (data) => ({
          ...data,
          isNetworked: previous.isNetworked,
          networkCount: previous.networkCount,
        }));
        if (activeRef.current?.profileId === current.profileId) {
          setActionError("Could not update network.");
        }
      })
      .finally(() => {
        networkBusyRef.current = false;
        setNetworkBusy(false);
      });
  }, [mutatePreview]);

  const handleMessage = useCallback(() => {
    const current = activeRef.current;
    const currentState = stateRef.current;
    if (!current || messageBusyRef.current) return;
    const preview =
      currentState?.status === "ready" && activeRef.current?.profileId === current.profileId
        ? currentState.data
        : cacheRef.current.get(current.profileId)?.data;
    if (!preview || !preview.canMessage) return;
    messageBusyRef.current = true;
    setMessageBusy(true);
    setActionError(null);
    void startDirectConversation(preview.id)
      .then((result) => {
        if (!result.ok) {
          if (activeRef.current?.profileId === current.profileId) {
            setActionError(result.error ?? "Could not start this conversation.");
          }
          return;
        }
        const username = result.username ?? preview.username;
        if (!username) {
          if (activeRef.current?.profileId === current.profileId) {
            setActionError("This member has no username yet.");
          }
          return;
        }
        close(true);
        router.push(`/messages/dm/${encodeURIComponent(username)}`);
      })
      .catch(() => {
        if (activeRef.current?.profileId === current.profileId) {
          setActionError("Could not start this conversation.");
        }
      })
      .finally(() => {
        messageBusyRef.current = false;
        setMessageBusy(false);
      });
  }, [close, router]);

  const handleViewProfile = useCallback(() => {
    close(true);
  }, [close]);

  const contextValue = useMemo<ProfilePreviewContextValue>(
    () => ({
      queueHoverOpen,
      cancelHoverOpen,
      scheduleClose,
      cancelClose,
      openSheet,
      openNow,
      focusCard,
      close,
      canOpenOnFocus,
    }),
    [
      canOpenOnFocus,
      cancelClose,
      cancelHoverOpen,
      close,
      focusCard,
      openNow,
      openSheet,
      queueHoverOpen,
      scheduleClose,
    ],
  );

  // Escape + outside pointer dismissal.
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      if (active.trigger?.contains(target)) return;
      if ((target as HTMLElement).closest?.("[data-profile-trigger]")) return;
      close(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [active, close]);

  // Reposition the hover card as the page or viewport changes.
  useEffect(() => {
    if (!active || active.mode !== "hover") return;
    const trigger = active.trigger;
    if (!trigger) return;
    let frame: number | null = null;
    const update = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        const current = activeRef.current;
        if (!current || current.mode !== "hover") return;
        if (!trigger.isConnected) {
          close(true);
          return;
        }
        const rect = readRect(trigger);
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          close(true);
          return;
        }
        setActive((prev) =>
          prev && prev.profileId === current.profileId
            ? { ...prev, rect }
            : prev,
        );
      });
    };
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [active, close]);

  // Lock background scroll while the mobile sheet is open.
  useEffect(() => {
    if (!active || active.mode !== "sheet") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [active]);

  // Keep hover card inside the viewport and flip when needed. Position is
  // written imperatively so measurement never triggers a cascading render.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card || !active || active.mode !== "hover") return;
    const height = card.offsetHeight || 360;
    const placed = computePlacement(
      active.rect,
      height,
      window.innerWidth,
      window.innerHeight,
    );
    card.style.left = `${placed.left}px`;
    card.style.top = `${placed.top}px`;
    card.style.visibility = "visible";
    card.dataset.placement = placed.placement;
  }, [active, state, networkBusy, messageBusy, actionError]);

  useEffect(() => {
    if (!active || active.mode !== "hover" || !active.focusOnReady) return;
    const frame = window.requestAnimationFrame(() => {
      cardRef.current?.focus({ preventScroll: true });
      setActive((prev) => (prev ? { ...prev, focusOnReady: false } : prev));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active]);

  useEffect(() => {
    return () => {
      clearOpenTimer();
      clearCloseTimer();
      clearRemoveTimer();
    };
  }, [clearCloseTimer, clearOpenTimer, clearRemoveTimer]);

  const data = state?.status === "ready" ? state.data : null;
  const label = data ? `Profile preview for ${data.name}` : "Profile preview";

  const portal =
    typeof document !== "undefined" && active ? (
      active.mode === "sheet" ? (
        <div className="sp-sheet-layer">
          <div
            className={`sp-sheet-backdrop${
              active.phase === "closing" ? " is-closing" : ""
            }`}
            onClick={() => close(false)}
            aria-hidden="true"
          />
          <div
            className={`sp-sheet${active.phase === "closing" ? " is-closing" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onPointerEnter={cancelClose}
            onPointerLeave={scheduleClose}
          >
            <div className="sp-sheet-handle" aria-hidden="true" />
            <button
              type="button"
              className="sp-sheet-close"
              aria-label="Close profile preview"
              onClick={() => close(false)}
            >
              <X size={17} aria-hidden="true" />
            </button>
            {state ? (
              <PreviewContent
                state={state}
                data={data}
                networkBusy={networkBusy}
                messageBusy={messageBusy}
                actionError={actionError}
                onRetry={retry}
                onFollow={handleFollow}
                onMessage={handleMessage}
                onViewProfile={handleViewProfile}
              />
            ) : null}
          </div>
        </div>
      ) : (
        <div
          ref={cardRef}
          className={`sp-preview${active.phase === "closing" ? " is-closing" : ""}`}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          data-placement="below"
          style={{
            position: "fixed",
            left: visibleFallbackLeft(active.rect),
            top: active.rect.bottom + 10,
            width: Math.min(
              CARD_WIDTH,
              (typeof window !== "undefined" ? window.innerWidth : 1200) -
                VIEWPORT_PAD * 2,
            ),
            visibility: "hidden",
          }}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
          onFocus={cancelClose}
          onBlur={(event) => {
            const related = event.relatedTarget as Node | null;
            if (
              related &&
              (cardRef.current?.contains(related) ||
                active.trigger?.contains(related))
            ) {
              return;
            }
            scheduleClose();
          }}
        >
          {state ? (
            <PreviewContent
              state={state}
              data={data}
              networkBusy={networkBusy}
              messageBusy={messageBusy}
              actionError={actionError}
              onRetry={retry}
              onFollow={handleFollow}
              onMessage={handleMessage}
              onViewProfile={handleViewProfile}
            />
          ) : null}
        </div>
      )
    ) : null;

  return (
    <ProfilePreviewContext.Provider value={contextValue}>
      {children}
      {portal && typeof document !== "undefined"
        ? createPortal(portal, document.body)
        : null}
    </ProfilePreviewContext.Provider>
  );
}

function visibleFallbackLeft(rect: PreviewRect): number {
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1200;
  const width = Math.min(CARD_WIDTH, viewportWidth - VIEWPORT_PAD * 2);
  return Math.max(VIEWPORT_PAD, Math.min(rect.left, viewportWidth - width - VIEWPORT_PAD));
}

export default ProfilePreviewProvider;
