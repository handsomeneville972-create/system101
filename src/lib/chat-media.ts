/** True when a chat attachment path is a provider URL, not a Storage path. */
export function isExternalChatMedia(path: string | null | undefined): boolean {
  return typeof path === "string" && /^https:\/\//i.test(path);
}

const GIPHY_HOSTS = ["media.giphy.com", "media0.giphy.com", "media1.giphy.com", "media2.giphy.com", "media3.giphy.com", "media4.giphy.com", "i.giphy.com"];

/** True when the URL is served by GIPHY. Only these URLs may be stored. */
export function isGiphyMediaUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    return GIPHY_HOSTS.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}
