/** True for a conversation route: `/messages/[slug]` or `/messages/dm/[username]`. */
export function isGroupChatPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/messages\/(?!dm\/)[^/]+\/?$/.test(pathname) || /^\/messages\/dm\/[^/]+\/?$/.test(pathname);
}

/** True for own or public member profiles (mobile profile chrome). */
export function isProfileRoutePath(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/profile" || pathname.startsWith("/profile/")) return true;
  return /^\/(?:@|%40)[^/]+\/?$/i.test(pathname);
}

/** Routes that draw their own full-screen shell. */
export function isStandaloneShellPath(pathname: string | null): boolean {
  return isGroupChatPath(pathname);
}
