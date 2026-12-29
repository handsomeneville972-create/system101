"use client";

import { useEffect, useRef } from "react";
import { SUGGY_TABS, type SuggyTab } from "@/lib/suggy";

export function SignalsTabs({
  active,
  onChange,
}: {
  active: SuggyTab;
  onChange: (tab: SuggyTab) => void;
}) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    const activeButton = buttonRefs.current[active];
    if (!list || !indicator || !activeButton) return;

    const place = () => {
      const listRect = list.getBoundingClientRect();
      const buttonRect = activeButton.getBoundingClientRect();
      const left = buttonRect.left - listRect.left + list.scrollLeft;
      indicator.style.width = `${buttonRect.width}px`;
      indicator.style.transform = `translate3d(${left}px, 0, 0)`;
      indicator.style.opacity = "1";
    };

    const frame = requestAnimationFrame(place);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(place);
      observer.observe(list);
      observer.observe(activeButton);
    }
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [active]);

  function onKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (
      !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
    ) {
      return;
    }
    event.preventDefault();
    let next = index;
    if (event.key === "ArrowLeft") {
      next = (index - 1 + SUGGY_TABS.length) % SUGGY_TABS.length;
    } else if (event.key === "ArrowRight") {
      next = (index + 1) % SUGGY_TABS.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = SUGGY_TABS.length - 1;
    }
    const item = SUGGY_TABS[next];
    if (!item) return;
    onChange(item.value);
    buttonRefs.current[item.value]?.focus();
  }

  return (
    <div
      ref={listRef}
      className="sgl-tabs"
      role="tablist"
      aria-label="Signal tabs"
    >
      <span
        ref={indicatorRef}
        className="sgl-tab-indicator"
        aria-hidden="true"
      />
      {SUGGY_TABS.map((item, index) => {
        const selected = active === item.value;
        return (
          <button
            key={item.value}
            ref={(node) => {
              buttonRefs.current[item.value] = node;
            }}
            type="button"
            role="tab"
            id={`sgl-tab-${item.value}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={`sgl-tab${selected ? " is-active" : ""}`}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
