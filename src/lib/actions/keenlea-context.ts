"use server";

import { actionRateLimit } from "@/lib/action-limit";
import { getUser } from "@/lib/auth";
import { getPostConversation } from "@/lib/data/home-posts";
import { getSuggySignalById } from "@/lib/data/suggy";
import {
  isBlockedKeenleaAddress,
  isBlockedKeenleaHost,
  resolveKeenleaRedirect,
} from "@/lib/keenlea/web-safety";
import { isUuid } from "@/lib/urls";
import { lookup } from "node:dns/promises";

export type KeenleaWebPageResult =
  | { ok: true; url: string; title: string; text: string; fetchedAt: string }
  | { ok: false; error: string };

const WEB_MAX_BYTES = 400 * 1024;
const WEB_MAX_CHARS = 8000;
const WEB_MAX_REDIRECTS = 3;

async function checkPublicHttpsUrl(url: URL): Promise<string | null> {
  if (url.protocol !== "https:") return "Only https:// links can be read.";
  if (isBlockedKeenleaHost(url.hostname)) return "That host is not allowed.";
  try {
    const addresses = await lookup(url.hostname, { all: true, verbatim: true });
    if (!addresses.length) return "That host could not be found.";
    if (addresses.some((entry) => isBlockedKeenleaAddress(entry.address))) {
      return "That host is not allowed.";
    }
  } catch {
    return "That page could not be reached.";
  }
  return null;
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * [VERIFIED] Fetches one public web page that the signed-in member pasted,
 * strips it to text and returns it. [VERIFIED] This is web data only: no share
 * of the page is sent to an AI service, the text goes to the local model.
 * [VERIFIED] Blocks loopback, private and single-label hosts to avoid SSRF.
 */
export async function fetchKeenleaWebPage(
  input: { url?: string },
): Promise<KeenleaWebPageResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("keenlea.web_page", user.id, {
    limit: 20,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const raw = typeof input.url === "string" ? input.url.trim() : "";
  if (!raw || raw.length > 500) {
    return { ok: false, error: "Paste a full https:// page link." };
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: "That link is not valid." };
  }
  const timeoutSignal = AbortSignal.timeout(9000);
  let current = url;
  let response: Response | null = null;
  for (let hop = 0; hop <= WEB_MAX_REDIRECTS; hop += 1) {
    const hostError = await checkPublicHttpsUrl(current);
    if (hostError) return { ok: false, error: hostError };
    let nextResponse: Response;
    try {
      nextResponse = await fetch(current.toString(), {
        redirect: "manual",
        signal: timeoutSignal,
        headers: {
          accept: "text/html,text/plain;q=0.9",
          "user-agent": "KeenleaWebReader/1.0 (+local assistant page reader)",
        },
        cache: "no-store",
      });
    } catch {
      return { ok: false, error: "That page could not be reached." };
    }
    if ([301, 302, 303, 307, 308].includes(nextResponse.status)) {
      if (hop === WEB_MAX_REDIRECTS) {
        return { ok: false, error: "That page redirected too many times." };
      }
      const resolved = resolveKeenleaRedirect(current, nextResponse.headers.get("location"));
      if ("error" in resolved) return { ok: false, error: resolved.error };
      current = resolved.url;
      continue;
    }
    response = nextResponse;
    break;
  }
  if (!response) return { ok: false, error: "That page could not be reached." };
  if (!response.ok) {
    return { ok: false, error: `The page returned HTTP ${response.status}.` };
  }
  const finalUrl = current;
  const type = response.headers.get("content-type") ?? "";
  if (!/text\/(html|plain)/i.test(type)) {
    return { ok: false, error: "That link is not a text or HTML page." };
  }
  const declaredLength = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(declaredLength) && declaredLength > WEB_MAX_BYTES) {
    return { ok: false, error: "That page is too large to read (over 400 KB)." };
  }
  let buffer: Uint8Array;
  try {
    const reader = response.body?.getReader();
    if (!reader) {
      buffer = new Uint8Array(await response.arrayBuffer());
    } else {
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > WEB_MAX_BYTES) {
          await reader.cancel().catch(() => undefined);
          return { ok: false, error: "That page is too large to read (over 400 KB)." };
        }
        chunks.push(value);
      }
      buffer = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        buffer.set(chunk, offset);
        offset += chunk.byteLength;
      }
    }
  } catch {
    return { ok: false, error: "That page could not be read." };
  }
  if (buffer.byteLength > WEB_MAX_BYTES) {
    return { ok: false, error: "That page is too large to read (over 400 KB)." };
  }
  try {
    const body = new TextDecoder().decode(buffer);
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(body);
    const title = titleMatch
      ? htmlToText(titleMatch[1]).slice(0, 200) || finalUrl.hostname
      : finalUrl.hostname;
    const text = (/text\/plain/i.test(type) ? body : htmlToText(body)).slice(0, WEB_MAX_CHARS);
    if (!text.trim()) {
      return { ok: false, error: "That page had no readable text." };
    }
    return {
      ok: true,
      url: finalUrl.toString(),
      title,
      text,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return { ok: false, error: "That page could not be read." };
  }
}

export type KeenleaSocialContextResult =
  | {
      ok: true;
      kind: "post" | "signal";
      title: string;
      text: string;
      sourcePath: string;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * [VERIFIED] Fetches one social-platform item that the signed-in user
 * explicitly supplied by URL, using the existing permission-controlled data
 * layer. [VERIFIED] No AI processing happens on the server; the returned text
 * is sent only from the client to the local model.
 */
export async function getKeenleaSocialContext(
  input: { url?: string } | { kind?: "post" | "signal"; id?: string },
): Promise<KeenleaSocialContextResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("keenlea.social_context", user.id, {
    limit: 60,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  let kind: "post" | "signal" | null = null;
  let id = "";
  if ("url" in input && typeof input.url === "string") {
    const raw = input.url.trim();
    if (!raw || raw.length > 300) {
      return { ok: false, error: "Paste a De'System post or Signal link." };
    }
    let pathname = raw;
    if (/^https?:\/\//i.test(raw)) {
      try {
        const url = new URL(raw);
        pathname = url.pathname;
      } catch {
        return { ok: false, error: "That link is not valid." };
      }
    }
    const postMatch = /^\/posts\/([0-9a-f-]{36})\/?$/i.exec(pathname);
    const signalMatch = /^\/suggy\/([0-9a-f-]{36})\/?$/i.exec(pathname);
    if (postMatch) {
      kind = "post";
      id = postMatch[1];
    } else if (signalMatch) {
      kind = "signal";
      id = signalMatch[1];
    } else {
      return {
        ok: false,
        error: "Only /posts/<id> and /suggy/<id> links are supported.",
      };
    }
  } else if ("id" in input && typeof input.id === "string") {
    kind = input.kind === "signal" ? "signal" : input.kind === "post" ? "post" : null;
    id = input.id;
  }
  if (!kind || !isUuid(id)) {
    return { ok: false, error: "That content could not be found." };
  }

  if (kind === "post") {
    const conversation = await getPostConversation(id);
    if (!conversation) {
      return {
        ok: false,
        error: "That post is not available or you do not have access to it.",
      };
    }
    const post = conversation.rootPost;
    const body = post.body.trim();
    if (!body) {
      return { ok: false, error: "That post has no text to use as context." };
    }
    return {
      ok: true,
      kind,
      title: `Post by ${post.author.name}`,
      text: body.slice(0, 16000),
      sourcePath: `/posts/${id}`,
    };
  }

  const signal = await getSuggySignalById(id);
  if (!signal) {
    return {
      ok: false,
      error: "That Signal is not public or could not be found.",
    };
  }
  const text = [
    `Title: ${signal.title}`,
    `Group: ${signal.group.name}`,
    `Suggested by: ${signal.author.name}`,
    "",
    signal.body.trim(),
  ]
    .join("\n")
    .slice(0, 16000);
  return {
    ok: true,
    kind,
    title: signal.title,
    text,
    sourcePath: `/suggy/${id}`,
  };
}
