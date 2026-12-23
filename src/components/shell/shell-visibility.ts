/** True for a conversation route: `/messages/[slug]` or `/messages/dm/[username]`. */
export function isGroupChatPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/messages\/(?!dm\/)[^/]+\/?$/.test(pathname) || /^\/messages\/dm\/[^/]+\/?$/.test(pathname);
}

/** Routes that draw their own full-screen shell. */
export function isStandaloneShellPath(pathname: string | null): boolean {
  return isGroupChatPath(pathname);
}
