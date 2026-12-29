"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { LinkifiedText } from "@/components/ui/linkified-text";
import type { SuggySignal } from "@/lib/suggy";
import { SignalMediaGallery } from "./SignalMediaGallery";
import { SignalTags } from "./SignalTags";

function SignalListRows({ items }: { items: SuggySignal["listItems"] }) {
  if (items.length === 0) return null;
  return (
    <ul className="sgl-list">
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} className="sgl-list-row">
          <span className="sgl-list-label">{item.label}</span>
          {item.meta ? (
            <span className="sgl-list-meta">
              {/star/i.test(item.meta) ? (
                <Star size={11} fill="currentColor" aria-hidden="true" />
              ) : null}
              {item.meta}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function SignalPostContent({
  signal,
  detail = false,
  onTag,
}: {
  signal: SuggySignal;
  detail?: boolean;
  onTag: (tag: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const bodyRef = useRef<HTMLParagraphElement | null>(null);
  const canExpand = !detail && (overflows || expanded);

  useEffect(() => {
    if (detail || expanded) return;
    const element = bodyRef.current;
    if (!element) return;
    const measure = () => {
      setOverflows(element.scrollHeight > element.clientHeight + 1);
    };
    const frame = requestAnimationFrame(measure);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(element);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [detail, expanded, signal.body, signal.id]);

  const headingClass = `sgl-post-title${detail ? " is-detail" : ""}`;

  return (
    <div className="sgl-post-content">
      {detail ? (
        <h1 className={headingClass}>{signal.title}</h1>
      ) : (
        <h2 className={headingClass}>
          <Link
            href={`/suggy/${signal.id}`}
            className="sgl-post-title-link"
            onClick={(event) => event.stopPropagation()}
          >
            {signal.title}
          </Link>
        </h2>
      )}

      {signal.body ? (
        <p
          ref={bodyRef}
          className={`sgl-post-body${!detail && !expanded ? " is-clamped" : ""}`}
        >
          <LinkifiedText text={signal.body} />
        </p>
      ) : null}

      {canExpand ? (
        <button
          type="button"
          className="sgl-readmore"
          aria-expanded={expanded}
          onClick={(event) => {
            event.stopPropagation();
            setExpanded((value) => !value);
          }}
        >
          {expanded ? "Read less" : "Read more"}
        </button>
      ) : null}

      <SignalListRows items={signal.listItems} />
      <SignalMediaGallery media={signal.media} title={signal.title} />
      <SignalTags hashtags={signal.hashtags} onTag={onTag} />
    </div>
  );
}
