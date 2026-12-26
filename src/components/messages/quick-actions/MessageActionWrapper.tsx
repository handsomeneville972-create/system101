"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { cn } from "@/lib/cn";
import type { ChatReaction } from "@/lib/data/messages";
import {
  MessageQuickActions,
  type MessageQuickActionsProps,
} from "./MessageQuickActions";

const LONG_PRESS_MS = 450;

type MessageActionWrapperProps = Omit<
  MessageQuickActionsProps,
  "active" | "setActive" | "placeBelow" | "reactions"
> & {
  active: boolean;
  setActive: (open: boolean) => void;
  reactions?: ChatReaction[];
  disabled?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * Wraps an individual message bubble, reveals the floating quick-action
 * toolbar on hover/keyboard focus on desktop and on a 450ms touch long-press on
 * mobile, and positions the toolbar above/below based on available space.
 */
export function MessageActionWrapper({
  active,
  setActive,
  disabled = false,
  className,
  children,
  ...actionProps
}: MessageActionWrapperProps) {
  const [placeBelow, setPlaceBelow] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const updatePlacement = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    let clipTop = 0;
    let parent: HTMLElement | null = root.parentElement;
    while (parent) {
      const style = window.getComputedStyle(parent);
      if (/(auto|scroll|hidden)/.test(style.overflowY)) {
        clipTop = Math.max(clipTop, parent.getBoundingClientRect().top);
        break;
      }
      parent = parent.parentElement;
    }
    setPlaceBelow(rect.top - clipTop < 54);
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.pointerType === "mouse" || event.button !== 0) return;
    // Do not interfere with normal scrolling, links, media controls or text
    // selection: start a timer and cancel as soon as the pointer moves.
    suppressClickRef.current = false;
    clearTimer();
    startRef.current = { x: event.clientX, y: event.clientY };
    timerRef.current = window.setTimeout(() => {
      suppressClickRef.current = true;
      updatePlacement();
      setActive(true);
      timerRef.current = null;
      startRef.current = null;
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate?.(8);
        } catch {
          // Vibration is best-effort.
        }
      }
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start) return;
    if (
      Math.abs(event.clientX - start.x) > 10 ||
      Math.abs(event.clientY - start.y) > 10
    ) {
      clearTimer();
    }
  };

  const onPointerEnd = () => {
    clearTimer();
  };

  const onClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const onContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      event.preventDefault();
    }
  };

  const onFocusCapture = () => {
    updatePlacement();
  };

  return (
    <div
      ref={rootRef}
      data-message-id={actionProps.messageId}
      data-actions-open={active ? "true" : "false"}
      className={cn("message-row relative w-fit max-w-full", className)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={onPointerEnd}
      onClickCapture={onClickCapture}
      onContextMenu={onContextMenu}
      onMouseEnter={updatePlacement}
      onFocusCapture={onFocusCapture}
    >
      {children}
      {!disabled ? (
        <MessageQuickActions
          {...actionProps}
          active={active}
          setActive={setActive}
          placeBelow={placeBelow}
        />
      ) : null}
    </div>
  );
}

export default MessageActionWrapper;
