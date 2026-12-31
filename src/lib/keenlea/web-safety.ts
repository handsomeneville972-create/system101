/**
 * [VERIFIED] Pure URL/host safety checks used by the explicit Keenlea web page
 * reader server action. They keep the reader away from loopback, private,
 * link-local and non-global addresses and from non-HTTPS redirects. They are
 * defence in depth only; the server action still applies DNS resolution checks
 * and a bounded redirect loop before fetching a user-supplied public page.
 */
export function isBlockedKeenleaHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host === "localhost" || host === "local" || host === "internal") {
    return true;
  }
  if (
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    return true;
  }
  if (host.startsWith("[") || host.includes(":")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  if (!host.includes(".")) return true;
  return false;
}

export function isBlockedKeenleaAddress(address: string): boolean {
  const addr = address.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!addr) return true;
  if (addr.startsWith("::ffff:")) return isBlockedKeenleaAddress(addr.slice(7));
  if (addr.includes(".")) {
    const parts = addr.split(".");
    if (parts.length !== 4) return true;
    const nums = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : NaN));
    if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b, c] = nums;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true;
    return false;
  }
  if (!addr.includes(":")) return true;
  if (addr === "::" || addr === "::1") return true;
  if (addr.startsWith("fc") || addr.startsWith("fd")) return true;
  if (addr.startsWith("fe")) return true;
  if (addr.startsWith("ff")) return true;
  if (addr.startsWith("2001:db8:")) return true;
  return false;
}

export function resolveKeenleaRedirect(
  current: URL,
  location: string | null,
): { url: URL } | { error: string } {
  if (!location) {
    return { error: "The page redirected without a destination." };
  }
  let next: URL;
  try {
    next = new URL(location, current);
  } catch {
    return { error: "The page redirected to an invalid link." };
  }
  if (next.protocol !== "https:") {
    return { error: "Only https:// links can be read." };
  }
  if (isBlockedKeenleaHost(next.hostname)) {
    return { error: "The page redirected to a host that is not allowed." };
  }
  return { url: next };
}
