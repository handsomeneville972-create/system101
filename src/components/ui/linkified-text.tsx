"use client";

import type { ReactNode } from "react";

const LINK_CLASS = "linkified-link";

// http(s) URLs, www. links, and common bare domains (with optional path).
// Trailing punctuation is peeled back so sentence punctuation stays outside.
const URL_PATTERN =
  /(?:https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:co\.ke|co\.uk|com\.au|co\.za|org\.uk|ac\.ke|net\.ke|or\.ke|go\.ke|co\.tz|co\.ug|network|com|net|org|io|co|ke|dev|app|ai|me|info|xyz|tech|design|store|online|site|link|gg|tv|edu|gov|uk|us|africa|blog|shop)(?![a-zA-Z0-9-])(?:\/[^\s<>"']*)?)/gi;

function trimTrailingPunctuation(value: string): { url: string; trailing: string } {
  let end = value.length;
  while (end > 0 && /[.,;:!?)\]}'"]/.test(value[end - 1] ?? "")) {
    // Keep a closing paren when the URL itself contains the matching opener.
    if (value[end - 1] === ")") {
      const slice = value.slice(0, end);
      const opens = (slice.match(/\(/g) ?? []).length;
      const closes = (slice.match(/\)/g) ?? []).length;
      if (closes <= opens) break;
    }
    end -= 1;
  }
  return { url: value.slice(0, end), trailing: value.slice(end) };
}

function hrefFor(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

/**
 * Renders plain text with any links highlighted in blue. Used for post
 * descriptions, bios and other descriptive copy.
 */
export function LinkifiedText({
  text,
  linkClassName = LINK_CLASS,
}: {
  text: string;
  linkClassName?: string;
}) {
  if (!text) return null;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const pattern = new RegExp(URL_PATTERN.source, URL_PATTERN.flags);
  while ((match = pattern.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const { url, trailing } = trimTrailingPunctuation(raw);
    if (!url) continue;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }
    nodes.push(
      <a
        key={`${start}-${url}`}
        href={hrefFor(url)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        className={linkClassName}
      >
        {url}
      </a>
    );
    if (trailing) nodes.push(trailing);
    lastIndex = start + raw.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return <>{nodes}</>;
}

export default LinkifiedText;
