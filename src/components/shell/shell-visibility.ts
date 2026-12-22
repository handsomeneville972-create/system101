/** True for a single group chat route (`/messages/[slug]`), not the inbox. */
export function isGroupChatPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/messages\/[^/]+\/?$/.test(pathname);
}
