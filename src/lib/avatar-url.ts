/**
 * Google (and other OAuth providers) store a public https picture URL in
 * `profiles.avatar_url`, while uploaded avatars store a private storage path.
 * Only pass through well-formed https URLs; everything else is treated as a
 * storage object key.
 */
export function isExternalAvatarUrl(
  value: string | null | undefined
): value is string {
  return (
    !!value &&
    value.startsWith("https://") &&
    value.length <= 2048 &&
    !/\s/.test(value)
  );
}
