"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  House,
  LayoutGrid,
  MessageCircle,
  Plus,
  SquarePen,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { isProfileRoutePath } from "@/components/shell/shell-visibility";
import { OctFrame } from "./octagon";

export type MobileDockSlot = "home" | "create" | "inbox" | "messages";
type SectionSlot = Exclude<MobileDockSlot, "create">;

export type MobileCreateAction = "post" | "signal" | "shelf" | "guild" | "app";

const PILL_W = 52;
const TOP_ALWAYS_EXPANDED = 80;
const MINIMIZE_DELTA = 24;
const EXPAND_DELTA = 8;

const CREATE_OPTIONS: {
  id: MobileCreateAction;
  label: string;
  icon: LucideIcon;
  large?: boolean;
}[] = [
  { id: "post", label: "Post", icon: SquarePen, large: true },
  { id: "signal", label: "Signal", icon: TrendingUp },
  { id: "shelf", label: "Add to Shelf", icon: BookOpen },
  { id: "guild", label: "Create Guild", icon: Users },
  { id: "app", label: "App", icon: LayoutGrid },
];

function deriveActiveSlot(pathname: string | null): MobileDockSlot | null {
  if (!pathname) return null;
  if (pathname === "/home" || pathname.startsWith("/home/")) return "home";
  if (pathname === "/notifications" || pathname.startsWith("/notifications/")) {
    return "inbox";
  }
  if (
    pathname === "/messages" ||
    pathname.startsWith("/messages/") ||
    pathname === "/groups" ||
    pathname.startsWith("/groups/")
  ) {
    return "messages";
  }
  return null;
}

/**
 * Mobile icon-only dock shared by every signed-in route. The capsule is a
 * single element whose edges are two springs; no React state updates per
 * frame. No glow or halo sits on any dock icon.
 */
export function MobileDock({
  activeSlot,
  badges,
  minimized,
  onExpand,
  onSlotPress,
}: {
  /** Override route-derived active state (used by the mobile home shell). */
  activeSlot?: MobileDockSlot | null;
  badges?: { inbox?: number; messages?: number };
  /** Controlled scroll-minimized state; omit to listen to window scroll. */
  minimized?: boolean;
  onExpand?: () => void;
  /** Return true when a slot press was handled by the caller. */
  onSlotPress?: (slot: SectionSlot) => boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [bloom, setBloom] = useState(false);
  const [internalMinimized, setInternalMinimized] = useState(false);

  const controlledMinimize = minimized !== undefined;
  const isMinimized = controlledMinimize ? minimized : internalMinimized;
  const routeActive = activeSlot !== undefined ? activeSlot : deriveActiveSlot(pathname);
  const profileRoute = isProfileRoutePath(pathname);
  const displayBadges = profileRoute ? undefined : badges;

  const barRef = useRef<HTMLDivElement>(null);
  const pillElRef = useRef<HTMLSpanElement>(null);
  const iconRefs = useRef<Partial<Record<MobileDockSlot, HTMLSpanElement | null>>>({});
  const targetRef = useRef<MobileDockSlot | null>(null);
  const pill = useRef({
    left: 0,
    right: PILL_W,
    lv: 0,
    rv: 0,
    targetLeft: 0,
    targetRight: PILL_W,
    leadRight: true,
    settled: true,
    initialized: false,
  });
  const pillRaf = useRef(0);
  const iconAnims = useRef(new Map<MobileDockSlot, number>());
  const lastTop = useRef(0);
  const downAcc = useRef(0);
  const upAcc = useRef(0);

  const applyPill = useCallback(() => {
    const el = pillElRef.current;
    if (!el) return;
    const state = pill.current;
    const width = Math.max(state.right - state.left, 24);
    el.style.opacity = "1";
    el.style.transform = `translateX(${state.left}px) scaleX(${width / PILL_W})`;
  }, []);

  const resetIcons = useCallback(() => {
    iconAnims.current.clear();
    for (const el of Object.values(iconRefs.current)) {
      if (el) el.style.transform = "scale(1)";
    }
  }, []);

  const runPillLoop = useCallback(() => {
    if (pillRaf.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const state = pill.current;
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      if (!state.settled) {
        const lead = { k: 340, c: 33.9 };
        const trail = { k: 150, c: 19.1 };
        const lp = state.leadRight ? trail : lead;
        const rp = state.leadRight ? lead : trail;
        const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
        const h = dt / steps;
        for (let i = 0; i < steps; i += 1) {
          state.lv += (-lp.k * (state.left - state.targetLeft) - lp.c * state.lv) * h;
          state.left += state.lv * h;
          state.rv += (-rp.k * (state.right - state.targetRight) - rp.c * state.rv) * h;
          state.right += state.rv * h;
        }
        if (
          Math.abs(state.left - state.targetLeft) < 0.08 &&
          Math.abs(state.right - state.targetRight) < 0.08 &&
          Math.abs(state.lv) < 2 &&
          Math.abs(state.rv) < 2
        ) {
          state.left = state.targetLeft;
          state.right = state.targetRight;
          state.lv = 0;
          state.rv = 0;
          state.settled = true;
        }
      }
      for (const [id, start] of iconAnims.current) {
        const el = iconRefs.current[id];
        const t = (now - start - 70) / 400;
        if (!el || t >= 1) {
          if (el) el.style.transform = "scale(1)";
          iconAnims.current.delete(id);
        } else if (t > 0) {
          const bump = Math.sin(Math.PI * t);
          el.style.transform = `scale(${1 + 0.08 * bump * bump})`;
        }
      }
      applyPill();
      if (state.settled && iconAnims.current.size === 0) {
        pillRaf.current = 0;
        return;
      }
      pillRaf.current = requestAnimationFrame(step);
    };
    pillRaf.current = requestAnimationFrame(step);
  }, [applyPill]);

  const measureCentre = useCallback((slot: MobileDockSlot) => {
    const bar = barRef.current;
    const icon = iconRefs.current[slot];
    if (!bar || !icon) return null;
    const barRect = bar.getBoundingClientRect();
    const iconRect = icon.getBoundingClientRect();
    if (!barRect.width || !iconRect.width) return null;
    return iconRect.left + iconRect.width / 2 - barRect.left;
  }, []);

  const snapPill = useCallback(
    (centre: number) => {
      const state = pill.current;
      cancelAnimationFrame(pillRaf.current);
      pillRaf.current = 0;
      state.left = state.targetLeft = centre - PILL_W / 2;
      state.right = state.targetRight = centre + PILL_W / 2;
      state.lv = 0;
      state.rv = 0;
      state.settled = true;
      state.initialized = true;
      resetIcons();
      applyPill();
    },
    [applyPill, resetIcons],
  );

  const movePillTo = useCallback(
    (slot: MobileDockSlot | null) => {
      targetRef.current = slot;
      const el = pillElRef.current;
      if (!slot || !el) {
        if (el) el.style.opacity = "0";
        return;
      }
      const centre = measureCentre(slot);
      if (centre === null) {
        el.style.opacity = "0";
        return;
      }
      const state = pill.current;
      if (
        !state.initialized ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        snapPill(centre);
        return;
      }
      const currentCentre = (state.left + state.right) / 2;
      if (Math.abs(centre - currentCentre) > 0.5) {
        state.leadRight = centre > currentCentre;
      }
      state.targetLeft = centre - PILL_W / 2;
      state.targetRight = centre + PILL_W / 2;
      state.settled = false;
      if (slot !== "create") {
        iconAnims.current.set(slot, performance.now());
      }
      runPillLoop();
    },
    [measureCentre, runPillLoop, snapPill],
  );

  const syncPill = useCallback(() => {
    const slot = targetRef.current;
    if (!slot || isMinimized) return;
    const centre = measureCentre(slot);
    if (centre === null) return;
    const state = pill.current;
    if (!state.initialized || state.settled) {
      snapPill(centre);
      return;
    }
    state.targetLeft = centre - PILL_W / 2;
    state.targetRight = centre + PILL_W / 2;
    runPillLoop();
  }, [isMinimized, measureCentre, runPillLoop, snapPill]);

  useLayoutEffect(() => {
    if (isMinimized) {
      if (pillElRef.current) pillElRef.current.style.opacity = "0";
      return;
    }
    movePillTo(bloom ? "create" : routeActive);
  }, [bloom, isMinimized, movePillTo, routeActive]);

  useEffect(() => {
    if (isMinimized) return;
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => syncPill());
    observer.observe(bar);
    return () => observer.disconnect();
  }, [isMinimized, syncPill]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(pillRaf.current);
      pillRaf.current = 0;
    };
  }, []);

  const expand = useCallback(() => {
    downAcc.current = 0;
    upAcc.current = 0;
    if (controlledMinimize) onExpand?.();
    else setInternalMinimized(false);
  }, [controlledMinimize, onExpand]);

  /* Global routes minimize on window scroll; the mobile home controls it. */
  useEffect(() => {
    if (controlledMinimize) return;
    const onScroll = () => {
      const top = window.scrollY;
      const delta = top - lastTop.current;
      lastTop.current = top;
      const atBottom =
        window.innerHeight + top >= document.documentElement.scrollHeight - 4;
      if (top <= TOP_ALWAYS_EXPANDED || (!profileRoute && atBottom)) {
        downAcc.current = 0;
        upAcc.current = 0;
        setInternalMinimized(false);
        return;
      }
      if (delta > 0) {
        downAcc.current += delta;
        upAcc.current = 0;
        if (downAcc.current >= MINIMIZE_DELTA) {
          setInternalMinimized(true);
          setBloom(false);
        }
      } else if (delta < 0) {
        upAcc.current += -delta;
        downAcc.current = 0;
        if (upAcc.current >= EXPAND_DELTA) expand();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [controlledMinimize, expand, profileRoute]);

  const handleSection = (slot: SectionSlot) => {
    setBloom(false);
    expand();
    if (onSlotPress?.(slot)) return;
    if (slot === "home") {
      if ((pathname ?? "") === "/home") {
        window.dispatchEvent(new Event("ds:mobile-home-top"));
      } else {
        router.push("/home");
      }
      return;
    }
    router.push(slot === "inbox" ? "/notifications" : "/messages");
  };

  const handleCreateAction = (action: MobileCreateAction) => {
    setBloom(false);
    if (action === "post") {
      window.dispatchEvent(new Event("ds:open-create-post"));
    } else if (action === "signal") {
      router.push("/suggy");
    } else if (action === "shelf") {
      router.push("/ebooku/upload");
    } else if (action === "guild") {
      router.push("/groups/new");
    } else {
      router.push("/apps/publish");
    }
  };

  const sectionItem = (
    slot: SectionSlot,
    label: string,
    Icon: LucideIcon,
    badge = 0,
  ) => {
    const active = routeActive === slot;
    return (
      <button
        key={slot}
        type="button"
        aria-label={badge > 0 ? `${label}, ${badge} unread` : label}
        aria-current={active ? "page" : undefined}
        onClick={() => handleSection(slot)}
        className="flex h-[50px] min-w-0 items-center justify-center"
      >
        <span
          ref={(el) => {
            iconRefs.current[slot] = el;
          }}
          className="relative flex items-center justify-center will-change-transform"
        >
          <OctFrame size={40} className="dsm-dock-icon text-white">
            <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
          </OctFrame>
          {badge > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 z-10 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#e8b33d] px-1 text-[10px] font-extrabold text-black ring-2 ring-black">
              {badge > 99 ? "99+" : badge}
            </span>
          ) : null}
        </span>
      </button>
    );
  };

  const activeIcon =
    routeActive === "inbox"
      ? Bell
      : routeActive === "messages"
        ? MessageCircle
        : House;

  return (
    <div
      className={`dsm-dock-fixed ${
        profileRoute ? "dsm-dock-profile dsm-dock-quiet" : ""
      }`}
      data-hidden={profileRoute && isMinimized ? "true" : "false"}
    >
      {bloom ? (
        <>
          <button
            type="button"
            aria-label="Close create menu"
            onClick={() => setBloom(false)}
            className="dsm-dock-scrim"
          />
          <div role="menu" aria-label="Create" className="dsm-dock-bloom">
            <div className="no-scrollbar w-full overflow-x-auto px-2">
              <div className="mx-auto flex w-max items-end gap-2">
                {CREATE_OPTIONS.map((option, index) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleCreateAction(option.id)}
                      className="dsm-bloom-in flex shrink-0 flex-col items-center gap-2"
                      style={{ animationDelay: `${index * 40}ms` }}
                    >
                      <OctFrame
                        size={option.large ? 64 : 56}
                        className="dsm-dock-icon text-white"
                      >
                        <Icon
                          size={option.large ? 27 : 24}
                          strokeWidth={2.1}
                          aria-hidden="true"
                        />
                      </OctFrame>
                      <span className="whitespace-nowrap rounded-full bg-black/75 px-2 py-1 text-[11px] font-bold text-white">
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      ) : null}

      {!isMinimized || profileRoute ? (
        <div className="pointer-events-auto w-full">
          <div
            ref={barRef}
            className="relative w-full border-t border-[#2f3336] bg-black"
          >
            <span
              ref={pillElRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-[4px] h-[42px] w-[52px] origin-left rounded-full bg-white/[0.15] opacity-0 will-change-transform"
            />
            <div className="relative z-10 grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
              {sectionItem("home", "Home", House)}
              <button
                type="button"
                aria-label={bloom ? "Close create menu" : "Create"}
                aria-haspopup="menu"
                aria-expanded={bloom}
                onClick={() => {
                  expand();
                  setBloom((open) => !open);
                }}
                className="flex h-[50px] min-w-0 items-center justify-center"
              >
                <span
                  ref={(el) => {
                    iconRefs.current.create = el;
                  }}
                  className="relative flex items-center justify-center will-change-transform"
                >
                  <OctFrame size={40} className="dsm-dock-icon text-white">
                    <Plus
                      size={22}
                      strokeWidth={2.6}
                      aria-hidden="true"
                      style={{
                        transform: bloom ? "rotate(45deg)" : "rotate(0deg)",
                        transition:
                          "transform 240ms cubic-bezier(0.32,0.9,0.35,1)",
                      }}
                    />
                  </OctFrame>
                </span>
              </button>
              {sectionItem("inbox", "Inbox", Bell, displayBadges?.inbox ?? 0)}
              {sectionItem("messages", "Messages", MessageCircle, displayBadges?.messages ?? 0)}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Expand navigation — currently on ${
            routeActive === "inbox"
              ? "Inbox"
              : routeActive === "messages"
                ? "Messages"
                : "Home"
          }`}
          onClick={expand}
          className="pointer-events-auto relative flex h-[calc(50px+env(safe-area-inset-bottom))] w-[152px] items-center justify-center gap-5 rounded-t-[18px] border border-b-0 border-[#2f3336] bg-black pb-[env(safe-area-inset-bottom)]"
        >
          <span className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[42px] w-[52px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.15]"
            />
            <span className="relative">
              <OctFrame size={40} className="dsm-dock-icon text-white">
                {(() => {
                  const Icon = activeIcon;
                  return <Icon size={22} strokeWidth={1.8} aria-hidden="true" />;
                })()}
              </OctFrame>
            </span>
          </span>
          <OctFrame size={40} className="dsm-dock-icon text-white">
            <Plus size={22} strokeWidth={2.6} aria-hidden="true" />
          </OctFrame>
        </button>
      )}
    </div>
  );
}
