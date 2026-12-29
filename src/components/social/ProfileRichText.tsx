"use client";

import Link from "next/link";

const URL_RE =
  /(?:https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:co\.ke|co\.uk|com\.au|co\.za|org\.uk|ac\.ke|net\.ke|or\.ke|go\.ke|co\.tz|co\.ug|network|com|net|org|io|co|ke|dev|app|ai|me|info|xyz|tech|design|store|online|site|link|gg|tv|edu|gov|uk|us|africa|blog|shop)(?![a-zA-Z0-9-])(?:\/[^\s<>"']*)?)/i;
const MENTION_RE = /^@([A-Za-z0-9_]{1,32})/;
const HASHTAG_RE = /^#([\p{L}\p{N}_-]{1,40})/u;
const TOKEN_RE =
  /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:co\.ke|co\.uk|com\.au|co\.za|org\.uk|ac\.ke|net\.ke|or\.ke|go\.ke|co\.tz|co\.ug|network|com|net|org|io|co|ke|dev|app|ai|me|info|xyz|tech|design|store|online|site|link|gg|tv|edu|gov|uk|us|africa|blog|shop)(?![a-zA-Z0-9-])(?:\/[^\s<>"']*)?|@[A-Za-z0-9_]{1,32}|#[\p{L}\p{N}_-]{1,40})/giu;

function trimUrl(raw: string): { url: string; trailing: string } {
  let end = raw.length;
  while (end > 0 && /[.,;:!?)\]}'"]/.test(raw[end - 1] ?? "")) {
    if (raw[end - 1] === ")") {
      const slice = raw.slice(0, end);
      if ((slice.match(/\)/g) ?? []).length <= (slice.match(/\(/g) ?? []).length) break;
    }
    end -= 1;
  }
  return { url: raw.slice(0, end), trailing: raw.slice(end) };
}

/** Linkified biography copy supporting URLs, @mentions and #hashtags. */
export function ProfileRichText({
  text,
  className,
  linkClassName = "text-zinc-200 underline decoration-white/25 underline-offset-2 hover:decoration-white",
}: {
  text: string;
  className?: string;
  linkClassName?: string;
}) {
  if (!text) return null;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const pattern = new RegExp(TOKEN_RE.source, TOKEN_RE.flags);
  while ((match = pattern.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    if (!raw) continue;
    if (start > lastIndex) nodes.push(text.slice(lastIndex, start));
    if (URL_RE.test(raw) && /^(https?:\/\/|www\.|[\w-]+\.[a-z]{2,})/i.test(raw) && !raw.startsWith("@") && !raw.startsWith("#")) {
      const { url, trailing } = trimUrl(raw);
      const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      nodes.push(
        <a
          key={`${start}-${url}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => event.stopPropagation()}
          className={linkClassName}
        >
          {url}
        </a>,
      );
      if (trailing) nodes.push(trailing);
    } else {
      const mention = raw.match(MENTION_RE);
      const hashtag = raw.match(HASHTAG_RE);
      if (mention) {
        nodes.push(
          <Link
            key={`${start}-${raw}`}
            href={`/@${mention[1].toLowerCase()}`}
            onClick={(event) => event.stopPropagation()}
            className={linkClassName}
          >
            {raw}
          </Link>,
        );
      } else if (hashtag) {
        nodes.push(
          <span key={`${start}-${raw}`} className="font-medium text-zinc-200">
            {raw}
          </span>,
        );
      } else {
        nodes.push(raw);
      }
    }
    lastIndex = start + raw.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return <span className={className}>{nodes}</span>;
}

export default ProfileRichText;
