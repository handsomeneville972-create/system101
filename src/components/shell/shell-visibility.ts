/** True for a conversation route: `/messages/[slug]` or `/messages/dm/[username]`. */
export function isGroupChatPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/messages\/(?!dm\/)[^/]+\/?$/.test(pathname) || /^\/messages\/dm\/[^/]+\/?$/.test(pathname);
}

/** True for the network workspace, which draws its own full-page chrome. */
export function isNetworkWorkspacePath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/network\/?$/.test(pathname);
}

/** Routes that draw their own full-screen shell. */
export function isStandaloneShellPath(pathname: string | null): boolean {
  return isGroupChatPath(pathname) || isNetworkWorkspacePath(pathname);
}
