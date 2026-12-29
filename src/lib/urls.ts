import { SITE } from "@/lib/site";

/**
 * One place that builds every public URL. Share buttons, copy-link actions,
 * notifications, canonical tags and the sitemap all come through here, so a
 * preview host can never leak into a shared production link.
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * The public origin comes from validated environment configuration. Anything
 * that is not a plain http(s) origin falls back to the official site URL.
 */
function configuredOrigin(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  if (!raw) return SITE.url;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return SITE.url;
    return url.origin;
  } catch {
    return SITE.url;
  }
}

export const PUBLIC_ORIGIN = configuredOrigin();

/** Absolute public URL for a path. Already-absolute URLs pass through. */
export function publicUrl(path = "/"): string {
  if (!path) return PUBLIC_ORIGIN;
  if (/^https?:\/\//i.test(path)) return path;
  return `${PUBLIC_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Decode a route segment without throwing on malformed input. */
export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Canonical handle, without the leading @, or an empty string. */
export function handleOf(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/^@+/, "").toLowerCase();
}

/** Canonical profile path: /@username. Null when there is no username yet. */
export function postPath(id: string): string {
  return `/posts/${id}`;
}

export function profilePath(username: string | null | undefined): string | null {
  const handle = handleOf(username);
  return handle ? `/@${handle}` : null;
}

export function profileUrl(username: string | null | undefined): string | null {
  const path = profilePath(username);
  return path ? publicUrl(path) : null;
}

/** Old profile links used the internal id. Kept only for redirects and fallback. */
export function legacyProfilePath(id: string | null | undefined): string | null {
  return id ? `/u/${id}` : null;
}

/** Canonical profile path, falling back to the legacy id link when needed. */
export function profileHref(
  username: string | null | undefined,
  id: string | null | undefined
): string | null {
  return profilePath(username) ?? legacyProfilePath(id);
}

export function appPath(app: { slug?: string | null; id: string }): string {
  return `/apps/${app.slug || app.id}`;
}

export function appUrl(app: { slug?: string | null; id: string }): string {
  return publicUrl(appPath(app));
}

export function groupPath(slug: string): string {
  return `/groups/${slug}`;
}

export function ebookPath(id: string): string {
  return `/ebooku/${id}`;
}

export function coursePath(id: string): string {
  return `/decourse/${id}`;
}

export function interestPath(slug: string): string {
  return `/findem/${slug}`;
}

/** Clean link to put on the clipboard. Never a signed or preview URL. */
export function shareUrl(path: string): string {
  return publicUrl(path);
}
