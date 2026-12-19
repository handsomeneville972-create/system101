/**
 * One place that builds the authentication callback URL. Every OAuth, magic
 * link and recovery redirect goes through here, so the allowlisted callback
 * path and its parameters stay consistent.
 */
export type AuthCallbackOptions = {
  next?: string | null;
  from?: string | null;
};

export function authCallbackUrl(origin: string, options: AuthCallbackOptions = {}): string {
  const url = new URL("/auth/callback", origin);
  if (options.next) url.searchParams.set("next", options.next);
  if (options.from) url.searchParams.set("from", options.from);
  return url.toString();
}

/** Email links (confirm, recovery, magic) always return to the callback route. */
export function authEmailRedirectUrl(origin: string, next?: string | null): string {
  return authCallbackUrl(origin, { next });
}
