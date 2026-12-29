"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { faqDocument, type FaqItem } from "@/content/legal/faq";
import { easeOutCubic, prefersReducedMotion } from "@/lib/legal/animation";

const FAQ_ITEMS = faqDocument.items;
const DEFAULT_OPEN_ID = FAQ_ITEMS[0]?.id ?? null;

function FaqAccordionItem({
  item,
  index,
  open,
  onToggle,
  reduced,
}: {
  item: FaqItem;
  index: number;
  open: boolean;
  onToggle: (id: string) => void;
  reduced: boolean;
}) {
  const answerRef = useRef<HTMLDivElement | null>(null);
  const [answerHeight, setAnswerHeight] = useState(0);

  useEffect(() => {
    const node = answerRef.current;
    if (!node || !open) return;
    const measure = () => {
      setAnswerHeight(node.scrollHeight);
    };
    const frame = window.requestAnimationFrame(measure);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(node);
    }
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [open]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggle(item.id);
      return;
    }
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(
      document.querySelectorAll<HTMLButtonElement>("[data-faq-button]"),
    );
    if (buttons.length === 0) return;
    let nextIndex = buttons.indexOf(event.currentTarget);
    if (event.key === "ArrowDown") nextIndex = (nextIndex + 1) % buttons.length;
    if (event.key === "ArrowUp") {
      nextIndex = (nextIndex - 1 + buttons.length) % buttons.length;
    }
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = buttons.length - 1;
    buttons[nextIndex]?.focus();
  };

  return (
    <div
      id={item.id}
      className="faq-item"
      data-faq-id={item.id}
      style={{
        transitionDelay: `${Math.min(index * 50, 250)}ms`,
      }}
    >
      <h3 className="faq-question-heading">
        <button
          type="button"
          id={`${item.id}-button`}
          className="faq-question"
          aria-expanded={open}
          aria-controls={`${item.id}-answer`}
          onClick={() => onToggle(item.id)}
          onKeyDown={handleKeyDown}
          data-faq-button={item.id}
          data-faq-index={index}
        >
          <span>{item.question}</span>
          <motion.span
            className="faq-plus"
            aria-hidden="true"
            initial={false}
            animate={{ rotate: open ? 45 : 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 0.24, ease: easeOutCubic }
            }
          >
            <Plus size={24} strokeWidth={1.7} />
          </motion.span>
        </button>
      </h3>
      <motion.div
        id={`${item.id}-answer`}
        role="region"
        aria-labelledby={`${item.id}-button`}
        aria-hidden={!open}
        className="faq-answer-wrap"
        initial={false}
        animate={{ height: open ? answerHeight : 0 }}
        transition={
          reduced
            ? { duration: 0 }
            : { duration: 0.24, ease: easeOutCubic }
        }
      >
        <div ref={answerRef} className="faq-answer-inner">
          <p className="faq-answer">{item.answer}</p>
        </div>
      </motion.div>
    </div>
  );
}

export function FaqExperience() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const [openId, setOpenId] = useState<string | null>(DEFAULT_OPEN_ID);

  const applyRate = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    video.defaultPlaybackRate = 0.7;
    video.playbackRate = 0.7;
  }, []);

  const setVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      if (!node) return;
      applyRate(node);
      node.muted = true;
      node.defaultMuted = true;
    },
    [applyRate],
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncReduced = () => {
      setReduced(
        media.matches ||
          document.documentElement.classList.contains("reduce-motion") ||
          prefersReducedMotion(),
      );
    };

    const frame = window.requestAnimationFrame(() => {
      syncReduced();
      setMounted(true);
      setTabHidden(document.hidden);
      setReady(true);
    });

    media.addEventListener("change", syncReduced);
    const classObserver = new MutationObserver(syncReduced);
    classObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.cancelAnimationFrame(frame);
      media.removeEventListener("change", syncReduced);
      classObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const main = mainRef.current;
    if (!main) return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.01 },
    );
    observer.observe(main);
    return () => observer.disconnect();
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    const video = videoRef.current;
    if (!video) return;

    const syncRate = () => {
      applyRate(video);
      video.muted = true;
    };
    const events = ["loadedmetadata", "canplay", "playing"];
    events.forEach((eventName) =>
      video.addEventListener(eventName, syncRate),
    );
    syncRate();

    return () => {
      events.forEach((eventName) =>
        video.removeEventListener(eventName, syncRate),
      );
    };
  }, [applyRate, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const video = videoRef.current;
    if (!video) return;
    applyRate(video);
    video.muted = true;

    if (reduced || !inView || tabHidden) {
      video.pause();
      if (reduced) {
        try {
          video.currentTime = 0;
        } catch {
          // Metadata may not be available yet; the black background remains.
        }
      }
      return;
    }

    void video.play().catch(() => {
      // Autoplay can be blocked; the video remains paused and the FAQ stays usable.
    });
  }, [applyRate, inView, mounted, reduced, tabHidden]);

  const openQuestionFromHash = useCallback(() => {
    const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    if (!hash || !FAQ_ITEMS.some((item) => item.id === hash)) return;
    setOpenId(hash);
    window.setTimeout(() => {
      const target = document.getElementById(hash);
      if (!target) return;
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center",
      });
    }, 90);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => openQuestionFromHash());
    window.addEventListener("hashchange", openQuestionFromHash);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openQuestionFromHash);
    };
  }, [openQuestionFromHash]);

  const toggleQuestion = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      ref={mainRef}
      className="faq-main"
      aria-labelledby="faq-title"
    >
      <video
        ref={setVideoRef}
        className="faq-video"
        src="/faq/desystem-beach.mp4"
        autoPlay={mounted && !reduced}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        data-faq-video="true"
      />

      <div className={`faq-content${ready ? " is-ready" : ""}`}>
        <div className="faq-layout">
          <div className="faq-headline-reveal">
            <p className="faq-eyebrow">{faqDocument.eyebrow}</p>
            <h1 id="faq-title" className="faq-headline">
              <span>Questions.</span> <span>Answered.</span>
            </h1>
          </div>

          <div className="faq-accordion" role="presentation">
            {FAQ_ITEMS.map((item, index) => (
              <FaqAccordionItem
                key={item.id}
                item={item}
                index={index}
                open={openId === item.id}
                onToggle={toggleQuestion}
                reduced={reduced}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
