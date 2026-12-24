"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/**
 * Viewport-aware anchored popover rendered in a fixed-position portal on
 * document.body, so no card, column, or scroll container can clip it.
 *
 * The anchor is the expanded trigger button beside where this component is
 * rendered (or an element marked data-menu-anchor). It flips above the trigger
 * near the bottom edge, flips leftward near the right edge, and is clamped at
 * least 8px inside every viewport edge.
 */
export function AnchoredMenu({
  label,
  className = "",
  innerClassName,
  role = "menu",
  matchAnchorWidth = false,
  onClose,
  children,
}: {
  label: string;
  className?: string;
  innerClassName?: string;
  role?: string;
  matchAnchorWidth?: boolean;
  onClose?: () => void;
  children: ReactNode;
}) {
  const markerRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<Element | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width?: number } | null>(
    null
  );
  const preferAbove = /(^|\s)bottom-/.test(className);
  const alignLeft =
    /(^|\s)left-0(\s|$)/.test(className) && !/(^|\s)right-0(\s|$)/.test(className);
  const widthCls = className
    .split(/\s+/)
    .filter(
      (token) =>
        token &&
        !/^(absolute|fixed|relative|z-|top-|bottom-|left-|right-|inset-|max-w-|menu-in)/.test(
          token
        )
    )
    .join(" ");

  useLayoutEffect(() => {
    const marker = markerRef.current;
    const parent = marker?.parentElement ?? null;
    anchorRef.current =
      parent?.querySelector("[data-menu-anchor]") ??
      parent?.querySelector('button[aria-expanded="true"]') ??
      parent?.querySelector("button") ??
      parent;
    let raf = 0;
    const place = () => {
      const menu = menuRef.current;
      const anchor = anchorRef.current;
      if (!menu || !anchor) return;
      const vv = window.visualViewport;
      const vw = vv?.width ?? window.innerWidth;
      const vh = vv?.height ?? window.innerHeight;
      const ox = vv?.offsetLeft ?? 0;
      const oy = vv?.offsetTop ?? 0;
      const safeTop =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--safe-area-inset-top"
          )
        ) || 0;
      const margin = 8;
      const topBound = oy + Math.max(margin, safeTop + margin);
      const bottomBound = oy + vh - margin;
      const leftBound = ox + margin;
      const rightBound = ox + vw - margin;
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(menu.offsetWidth, vw - margin * 2);
      const height = Math.min(menu.offsetHeight, vh - margin * 2);
      let left = alignLeft ? rect.left : rect.right - width;
      left = Math.min(Math.max(left, leftBound), Math.max(leftBound, rightBound - width));
      const below = rect.bottom + 6;
      const above = rect.top - 6 - height;
      let top: number;
      if (preferAbove) {
        top = above >= topBound || below + height > bottomBound ? above : below;
      } else {
        top = below + height <= bottomBound || above < topBound ? below : above;
      }
      top = Math.min(Math.max(top, topBound), Math.max(topBound, bottomBound - height));
      setPos((previous) =>
        previous &&
        Math.abs(previous.left - left) < 0.5 &&
        Math.abs(previous.top - top) < 0.5 &&
        previous.width === (matchAnchorWidth ? rect.width : undefined)
          ? previous
          : { left, top, width: matchAnchorWidth ? rect.width : undefined }
      );
    };
    place();
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(place);
    };
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);
    window.addEventListener("scroll", schedule, true);
    window.visualViewport?.addEventListener("resize", schedule);
    const observer =
      typeof ResizeObserver !== "undefined" && menuRef.current
        ? new ResizeObserver(schedule)
        : null;
    if (observer && menuRef.current) observer.observe(menuRef.current);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      window.removeEventListener("scroll", schedule, true);
      window.visualViewport?.removeEventListener("resize", schedule);
      observer?.disconnect();
    };
  }, [alignLeft, preferAbove, matchAnchorWidth]);

  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!onClose) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      closeRef.current?.();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeRef.current?.();
        const anchor = anchorRef.current;
        if (anchor instanceof HTMLElement) anchor.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <>
      <span ref={markerRef} aria-hidden="true" style={{ display: "none" }} />
      {createPortal(
        <div
          ref={menuRef}
          role={role}
          aria-label={label}
          onKeyDown={(event) => {
            if (!onClose || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
            event.preventDefault();
            const items = Array.from(
              menuRef.current?.querySelectorAll<HTMLElement>(
                'button:not([disabled]), [role="menuitem"]:not([disabled])'
              ) ?? []
            );
            if (items.length === 0) return;
            const current = items.indexOf(document.activeElement as HTMLElement);
            const next = event.key === "ArrowDown" ? current + 1 : current - 1;
            const wrapped = (next + items.length) % items.length;
            items[wrapped]?.focus();
          }}
          className={`menu-in no-scrollbar fixed z-[90] overflow-y-auto overflow-x-clip ${
            innerClassName ??
            "rounded-[18px] border border-[var(--line-strong)] bg-[#1a1a1e] p-1.5 shadow-2xl"
          } ${widthCls || "w-56"}`}
          style={{
            left: pos?.left ?? 8,
            top: pos?.top ?? 8,
            width: pos?.width,
            maxWidth: matchAnchorWidth ? "calc(100vw - 24px)" : "min(320px, calc(100vw - 24px))",
            maxHeight: "calc(100dvh - 24px)",
            visibility: pos ? "visible" : "hidden",
          }}
        >
          {children}
        </div>,
        document.body
      )}
    </>
  );
}
