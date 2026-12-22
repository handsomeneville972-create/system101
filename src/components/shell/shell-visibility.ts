/** True for a single group chat route (`/messages/[slug]`), not the inbox. */
export function isGroupChatPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/messages\/[^/]+\/?$/.test(pathname);
}

/** True for the messages workspace, which draws its own full-page chrome. */
export function isMessagesWorkspacePath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/messages\/?$/.test(pathname);
}

/** True for the network workspace, which draws its own full-page chrome. */
export function isNetworkWorkspacePath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/network\/?$/.test(pathname);
}

/** Routes that draw their own full-screen shell. */
export function isStandaloneShellPath(pathname: string | null): boolean {
  return (
    isGroupChatPath(pathname) ||
    isMessagesWorkspacePath(pathname) ||
    isNetworkWorkspacePath(pathname)
  );
}
